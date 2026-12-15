-- Track Pro · Grupos abiertos y sugerencias de amistad (misma moto/carro, grupos y amigos en común)
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.

-- ===== Grupos =====
create table if not exists public.groups (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 3 and 40),
  description text check (char_length(description) <= 200),
  photo_url text check (photo_url is null or photo_url ~ '^https://'),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create unique index if not exists groups_name_uq on public.groups (lower(btrim(name)));

create table if not exists public.group_members (
  group_id bigint not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

drop policy if exists "groups readable" on public.groups;
create policy "groups readable" on public.groups for select to authenticated using (true);
drop policy if exists "create group" on public.groups;
create policy "create group" on public.groups for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "edit own group" on public.groups;
create policy "edit own group" on public.groups for update to authenticated
  using (created_by = (select auth.uid()) or (select auth.uid()) = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid)
  with check (created_by = (select auth.uid()) or (select auth.uid()) = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid);
drop policy if exists "delete own group" on public.groups;
create policy "delete own group" on public.groups for delete to authenticated
  using (created_by = (select auth.uid()) or (select auth.uid()) = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid);

drop policy if exists "members readable" on public.group_members;
create policy "members readable" on public.group_members for select to authenticated using (true);
drop policy if exists "join group" on public.group_members;
create policy "join group" on public.group_members for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "leave group" on public.group_members;
create policy "leave group" on public.group_members for delete to authenticated
  using (user_id = (select auth.uid())
     or exists (select 1 from public.groups g where g.id = group_id and g.created_by = (select auth.uid()))
     or (select auth.uid()) = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid);

grant select, insert, update, delete on public.groups, public.group_members to authenticated;

-- Quien crea el grupo entra automáticamente
create or replace function private.on_new_group() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.created_by is not null then
    insert into public.group_members(group_id, user_id) values (new.id, new.created_by) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_new_group on public.groups;
create trigger trg_new_group after insert on public.groups for each row execute function private.on_new_group();

-- Lista de grupos (buscar, más grandes primero) con miembros, si soy miembro y cuántos amigos míos hay
create or replace function public.groups_list(q text default null, lim int default 30)
returns table (id bigint, name text, description text, photo_url text, created_by uuid, created_at timestamptz,
               members int, friends_in int, is_member boolean)
language sql stable security definer set search_path='' as $$
  with me as (select auth.uid() uid),
  fr as (select case when f.requester = me.uid then f.addressee else f.requester end fid
         from public.friendships f, me where f.status='accepted' and me.uid in (f.requester, f.addressee))
  select g.id, g.name, g.description, g.photo_url, g.created_by, g.created_at,
    (select count(*)::int from public.group_members m where m.group_id=g.id),
    (select count(*)::int from public.group_members m where m.group_id=g.id and m.user_id in (select fid from fr)
        and m.user_id <> '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid),
    exists(select 1 from public.group_members m, me where m.group_id=g.id and m.user_id=me.uid)
  from public.groups g
  where (select uid from me) is not null
    and (q is null or btrim(q)='' or g.name ilike '%'||btrim(q)||'%' or g.description ilike '%'||btrim(q)||'%')
  order by 9 desc, 7 desc, g.created_at desc
  limit least(greatest(lim,1),100)
$$;

-- Miembros de un grupo con mi relación con cada uno (amigo / enviada / recibida / nada)
create or replace function public.group_people(gid bigint)
returns table (id uuid, username text, name text, avatar_url text, moto_url text, moto_brand text, moto_model text,
               vehicle_type text, joined_at timestamptz, rel text)
language sql stable security definer set search_path='' as $$
  select p.id, p.username, p.name, p.avatar_url, p.moto_url, p.moto_brand, p.moto_model, p.vehicle_type, m.joined_at,
    case when p.id = auth.uid() then 'yo'
      else coalesce((select case when f.status='accepted' then 'amigo'
                                 when f.requester = auth.uid() then 'enviada' else 'recibida' end
                     from public.friendships f
                     where (f.requester=auth.uid() and f.addressee=p.id) or (f.addressee=auth.uid() and f.requester=p.id)
                     limit 1), 'nada') end
  from public.group_members m join public.profiles p on p.id = m.user_id
  where m.group_id = gid and auth.uid() is not null
  order by (p.id = auth.uid()) desc, m.joined_at
$$;

-- ===== Sugerencias de amistad =====
-- Puntaje: misma marca y referencia = 10, misma marca = 3, cada grupo en común = 4, cada amigo en común = 2.
-- No sugiere a quien ya es amigo o tiene solicitud (en cualquier sentido), ni al administrador (ya es amigo de todos).
create or replace function public.friend_suggestions(lim int default 20)
returns table (id uuid, username text, name text, avatar_url text, moto_url text, moto_brand text, moto_model text,
               vehicle_type text, same_model boolean, same_brand boolean, common_groups int, common_friends int,
               group_name text, score int)
language sql stable security definer set search_path='' as $$
  with me as (select p.* from public.profiles p where p.id = auth.uid()),
  adm as (select '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid a),
  myf as (select case when f.requester = me.id then f.addressee else f.requester end fid
          from public.friendships f, me where f.status='accepted' and me.id in (f.requester, f.addressee)),
  myg as (select group_id from public.group_members, me where user_id = me.id),
  c as (
    select p.*,
      (me.moto_brand is not null and lower(btrim(p.moto_brand)) = lower(btrim(me.moto_brand))
        and coalesce(p.vehicle_type,'moto') = coalesce(me.vehicle_type,'moto')) sb,
      (me.moto_brand is not null and lower(btrim(p.moto_brand)) = lower(btrim(me.moto_brand))
        and coalesce(p.vehicle_type,'moto') = coalesce(me.vehicle_type,'moto')
        and me.moto_model is not null and lower(btrim(p.moto_model)) = lower(btrim(me.moto_model))) sm,
      (select count(*)::int from public.group_members m where m.user_id = p.id and m.group_id in (select group_id from myg)) cg,
      (select count(*)::int from public.friendships f
         where f.status='accepted' and p.id in (f.requester, f.addressee)
           and (case when f.requester = p.id then f.addressee else f.requester end) in (select fid from myf)
           and (case when f.requester = p.id then f.addressee else f.requester end) <> (select a from adm)) cf,
      (select g.name from public.group_members m join public.groups g on g.id = m.group_id
         where m.user_id = p.id and m.group_id in (select group_id from myg) order by g.created_at limit 1) gn
    from public.profiles p, me
    where p.id <> me.id and p.id <> (select a from adm) and p.username is not null
      and not exists (select 1 from public.friendships f
                      where (f.requester = me.id and f.addressee = p.id) or (f.addressee = me.id and f.requester = p.id))
  )
  select c.id, c.username, c.name, c.avatar_url, c.moto_url, c.moto_brand, c.moto_model, c.vehicle_type,
         c.sm, c.sb, c.cg, c.cf, c.gn,
         (case when c.sm then 10 when c.sb then 3 else 0 end + c.cg*4 + c.cf*2)::int s
  from c
  where c.sb or c.cg > 0 or c.cf > 0
  order by s desc, c.created_at desc
  limit least(greatest(lim,1),50)
$$;

revoke all on function public.groups_list(text,int), public.group_people(bigint), public.friend_suggestions(int) from public, anon;
grant execute on function public.groups_list(text,int), public.group_people(bigint), public.friend_suggestions(int) to authenticated;

notify pgrst, 'reload schema';
