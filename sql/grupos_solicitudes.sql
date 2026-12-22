-- Track Pro · Solicitudes para unirse a un grupo (dic 2026)
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.
-- Tres modos de grupo:
--   Público        is_private = false                      cualquiera lo encuentra y entra
--   Con solicitud  is_private = true,  ask_to_join = true  cualquiera lo encuentra; entra si lo aceptan
--   Oculto         is_private = true,  ask_to_join = false solo lo ven sus miembros (como los privados de antes)
alter table public.groups add column if not exists ask_to_join boolean not null default false;
-- Cuándo aceptaron la solicitud (para avisarle al piloto); null si entró de otra forma
alter table public.group_members add column if not exists approved_at timestamptz;

create table if not exists public.group_requests (
  group_id bigint not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_requests_user_idx on public.group_requests (user_id);
alter table public.group_requests enable row level security;

create or replace function private.group_takes_requests(gid bigint) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.groups g where g.id = gid and g.is_private and g.ask_to_join)
$$;
grant execute on function private.group_takes_requests(bigint) to authenticated;

-- La solicitud la ven quien la mandó y quien administra el grupo; cualquiera de los dos la puede quitar
drop policy if exists "requests readable" on public.group_requests;
create policy "requests readable" on public.group_requests for select to authenticated
  using (user_id = (select auth.uid()) or private.can_manage_group(group_id));
drop policy if exists "ask to join" on public.group_requests;
create policy "ask to join" on public.group_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and private.group_takes_requests(group_id)
              and not private.is_group_member(group_id));
drop policy if exists "remove request" on public.group_requests;
create policy "remove request" on public.group_requests for delete to authenticated
  using (user_id = (select auth.uid()) or private.can_manage_group(group_id));
revoke all on public.group_requests from anon, authenticated;
grant select, delete on public.group_requests to authenticated;
grant insert (group_id) on public.group_requests to authenticated;

-- Al entrar al grupo por cualquier vía, su solicitud pendiente se borra
create or replace function private.on_group_join() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  delete from public.group_requests r where r.group_id = new.group_id and r.user_id = new.user_id;
  return new;
end $$;
drop trigger if exists trg_group_join on public.group_members;
create trigger trg_group_join after insert on public.group_members for each row execute function private.on_group_join();

-- Aceptar: solo quien administra, y solo si la solicitud sigue en pie (false = ya la canceló)
create or replace function public.group_accept(gid bigint, uid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.can_manage_group(gid) then
    raise exception 'NO_AUTORIZADO' using errcode = '42501';
  end if;
  perform 1 from public.group_requests r where r.group_id = gid and r.user_id = uid for update;
  if not found then return false; end if;
  insert into public.group_members(group_id, user_id, approved_at) values (gid, uid, now()) on conflict do nothing;
  delete from public.group_requests r where r.group_id = gid and r.user_id = uid;
  return true;
end $$;

-- Lista de grupos con el modo y mi solicitud. groups_list se conserva para las versiones anteriores de la app.
create or replace function public.groups_browse(q text default null, lim int default 40)
returns table (id bigint, name text, description text, photo_url text, created_by uuid, created_at timestamptz,
               members int, friends_in int, is_member boolean, is_private boolean,
               ask_to_join boolean, requested boolean, pending int)
language sql stable security definer set search_path='' as $$
  with me as (select auth.uid() uid),
  fr as (select case when f.requester = me.uid then f.addressee else f.requester end fid
         from public.friendships f, me where f.status='accepted' and me.uid in (f.requester, f.addressee)),
  g as (select g.*, private.can_manage_group(g.id) mng,
          exists(select 1 from public.group_members m, me where m.group_id=g.id and m.user_id=me.uid) mem
        from public.groups g)
  select g.id, g.name, g.description, g.photo_url, g.created_by, g.created_at,
    (select count(*)::int from public.group_members m where m.group_id=g.id),
    -- en un grupo cerrado no se dice cuántos amigos tienes adentro: sus miembros no son públicos
    case when g.is_private and not g.mem and not g.mng then 0 else
      (select count(*)::int from public.group_members m where m.group_id=g.id and m.user_id in (select fid from fr)
        and m.user_id <> '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid) end,
    g.mem, g.is_private, g.is_private and g.ask_to_join,
    exists(select 1 from public.group_requests r, me where r.group_id=g.id and r.user_id=me.uid),
    case when g.mng then (select count(*)::int from public.group_requests r where r.group_id=g.id) else 0 end
  from g
  where (select uid from me) is not null
    and (not g.is_private or g.ask_to_join or g.mem or g.created_by = (select uid from me))
    and (q is null or btrim(q)='' or g.name ilike '%'||btrim(q)||'%' or g.description ilike '%'||btrim(q)||'%')
  order by (g.created_by is not distinct from (select uid from me)) desc, g.mem desc, 7 desc, g.created_at desc
  limit least(greatest(lim,1),100)
$$;

-- Avisos: solicitudes a mis grupos ('ask') y solicitudes mías que aceptaron en los últimos 30 días ('ok').
-- Si el creador borró su cuenta, los avisos le llegan al administrador.
create or replace function public.group_notifs()
returns table (kind text, at timestamptz, group_id bigint, group_name text, user_id uuid, username text, name text, avatar_url text)
language sql stable security definer set search_path='' as $$
  select 'ask', r.created_at, g.id, g.name, p.id, p.username, p.name, p.avatar_url
  from public.group_requests r join public.groups g on g.id=r.group_id join public.profiles p on p.id=r.user_id
  where auth.uid() = coalesce(g.created_by, '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid)
  union all
  select 'ok', m.approved_at, g.id, g.name, null, null, null, g.photo_url
  from public.group_members m join public.groups g on g.id=m.group_id
  where m.user_id = auth.uid() and m.approved_at > now() - interval '30 days'
  order by 2 desc limit 100
$$;

revoke all on function public.group_accept(bigint,uuid), public.groups_browse(text,int), public.group_notifs() from public, anon;
grant execute on function public.group_accept(bigint,uuid), public.groups_browse(text,int), public.group_notifs() to authenticated;

notify pgrst, 'reload schema';
