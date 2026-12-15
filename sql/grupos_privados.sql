-- Track Pro · Grupos públicos o privados, y el creador puede agregar personas
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.
alter table public.groups add column if not exists is_private boolean not null default false;

-- ¿Soy miembro? (security definer para que las políticas no se llamen en círculo)
create or replace function private.is_group_member(gid bigint) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.group_members m where m.group_id = gid and m.user_id = auth.uid())
$$;
create or replace function private.can_manage_group(gid bigint) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.groups g where g.id = gid
    and (g.created_by = auth.uid() or auth.uid() = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid))
$$;
create or replace function private.group_is_public(gid bigint) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.groups g where g.id = gid and not g.is_private)
$$;
grant usage on schema private to authenticated;
grant execute on function private.is_group_member(bigint), private.can_manage_group(bigint), private.group_is_public(bigint) to authenticated;

-- Grupos privados: solo los ven sus miembros, el creador y el administrador
drop policy if exists "groups readable" on public.groups;
create policy "groups readable" on public.groups for select to authenticated
  using (not is_private or created_by = (select auth.uid()) or private.is_group_member(id)
         or (select auth.uid()) = '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid);

-- Miembros: de grupos públicos los ve cualquiera; de privados, solo los miembros
drop policy if exists "members readable" on public.group_members;
create policy "members readable" on public.group_members for select to authenticated
  using (private.group_is_public(group_id) or private.is_group_member(group_id) or private.can_manage_group(group_id));

-- Entrar: tú mismo a un grupo público, o el creador (o el admin) agrega a cualquiera
drop policy if exists "join group" on public.group_members;
create policy "join group" on public.group_members for insert to authenticated
  with check ((user_id = (select auth.uid()) and private.group_is_public(group_id))
              or private.can_manage_group(group_id));

-- La lista cambia de columnas: hay que borrarla y crearla de nuevo
drop function if exists public.groups_list(text,int);
create function public.groups_list(q text default null, lim int default 30)
returns table (id bigint, name text, description text, photo_url text, created_by uuid, created_at timestamptz,
               members int, friends_in int, is_member boolean, is_private boolean)
language sql stable security definer set search_path='' as $$
  with me as (select auth.uid() uid),
  fr as (select case when f.requester = me.uid then f.addressee else f.requester end fid
         from public.friendships f, me where f.status='accepted' and me.uid in (f.requester, f.addressee))
  select g.id, g.name, g.description, g.photo_url, g.created_by, g.created_at,
    (select count(*)::int from public.group_members m where m.group_id=g.id),
    (select count(*)::int from public.group_members m where m.group_id=g.id and m.user_id in (select fid from fr)
        and m.user_id <> '37ebaf66-8645-4bec-be3c-d104e7d18dcf'::uuid),
    exists(select 1 from public.group_members m, me where m.group_id=g.id and m.user_id=me.uid),
    g.is_private
  from public.groups g
  where (select uid from me) is not null
    and (not g.is_private or g.created_by = (select uid from me)
         or exists(select 1 from public.group_members m, me where m.group_id=g.id and m.user_id=me.uid))
    and (q is null or btrim(q)='' or g.name ilike '%'||btrim(q)||'%' or g.description ilike '%'||btrim(q)||'%')
  order by 9 desc, 7 desc, g.created_at desc
  limit least(greatest(lim,1),100)
$$;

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
    and (private.group_is_public(gid) or private.is_group_member(gid) or private.can_manage_group(gid))
  order by (p.id = auth.uid()) desc, m.joined_at
$$;

revoke all on function public.groups_list(text,int) from public, anon;
grant execute on function public.groups_list(text,int) to authenticated;

notify pgrst, 'reload schema';
