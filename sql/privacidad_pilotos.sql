-- Track Pro · Privacidad (Ley 1581): consentimiento, visibilidad de recorridos, recorte de 300 m y borrado de cuenta
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.
alter table public.profiles
  add column if not exists track_visibility text not null default 'all' check (track_visibility in ('all','friends')),
  add column if not exists privacy_version text,
  add column if not exists privacy_accepted_at timestamptz;

alter table public.runs
  add column if not exists visibility text check (visibility in ('all','friends')),
  add column if not exists has_track boolean generated always as
    (case when jsonb_typeof(track)='array' then jsonb_array_length(track) > 1 else false end) stored;

-- El recorrido (track) ya no se puede leer directo de la tabla: solo por public_run
revoke select on public.runs from anon, authenticated;
grant select (id,user_id,segment,sec,km,moto,created_at,max_kmh,avg_kmh,elev_gain_m,elev_loss_m,alt_max_m,alt_min_m,
  points,sample_hz,video_url,finish_mode,visibility,has_track) on public.runs to authenticated;

create schema if not exists private;
create or replace function private.trim_track(tr jsonb, m double precision default 300)
returns jsonb language sql immutable set search_path='' as $$
  with p as (
    select ord, e, (e->>1)::float8 lat, (e->>2)::float8 lon
    from jsonb_array_elements(tr) with ordinality x(e, ord)),
  d as (
    select ord, e, coalesce(2*6371000*asin(sqrt(
      power(sin(radians(lat - lag(lat) over w)/2),2) +
      cos(radians(lat))*cos(radians(lag(lat) over w))*power(sin(radians(lon - lag(lon) over w)/2),2))), 0) seg
    from p window w as (order by ord)),
  c as (select ord, e, sum(seg) over (order by ord) cum, sum(seg) over () tot from d)
  select jsonb_build_object(
    'track', coalesce(jsonb_agg(e order by ord) filter (where cum >= m and cum <= tot - m), '[]'::jsonb),
    'start_m', min(cum) filter (where cum >= m and cum <= tot - m))
  from c;
$$;
revoke all on function private.trim_track(jsonb, double precision) from public;

create or replace function public.track_visible(owner uuid, run_vis text)
returns boolean language sql stable security definer set search_path='' as $$
  select (select auth.uid()) is not null and (
    owner = (select auth.uid())
    or coalesce(run_vis, (select p.track_visibility from public.profiles p where p.id = owner), 'all') = 'all'
    or public.is_friend(owner));
$$;

create or replace function public.public_run(rid bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.runs; p public.profiles; me uuid := (select auth.uid()); t jsonb; o jsonb;
begin
  if me is null then return null; end if;
  select * into r from public.runs where id = rid;
  if not found then return null; end if;
  select * into p from public.profiles where id = r.user_id;
  o := to_jsonb(r) - 'track';
  if r.user_id = me then
    o := o || jsonb_build_object('track', r.track, 'trim_start_m', 0, 'track_scope', 'full');
  elsif public.track_visible(r.user_id, r.visibility) and jsonb_typeof(r.track) = 'array' then
    t := private.trim_track(r.track, 300);
    o := o || jsonb_build_object('track', t->'track', 'trim_start_m', coalesce((t->>'start_m')::numeric, 0), 'track_scope', 'trimmed');
  else
    o := o || jsonb_build_object('track', null, 'track_scope', 'hidden');
  end if;
  return o || jsonb_build_object('profiles', jsonb_build_object(
    'username', p.username, 'name', p.name, 'avatar_url', p.avatar_url, 'moto_url', p.moto_url));
end $$;

create or replace function public.public_runs_of(uid uuid, lim integer default 50)
returns setof jsonb language sql stable security definer set search_path='' as $$
  select to_jsonb(r) - 'track' || jsonb_build_object('has_track', r.has_track and public.track_visible(r.user_id, r.visibility))
  from public.runs r
  where r.user_id = uid and (select auth.uid()) is not null
  order by r.created_at desc limit least(greatest(lim,1),100);
$$;

create or replace function public.set_run_visibility(rid bigint, vis text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if vis is not null and vis not in ('all','friends') then raise exception 'VISIBILIDAD'; end if;
  update public.runs set visibility = vis where id = rid and user_id = (select auth.uid());
  if not found then raise exception 'NO_ES_TUYA'; end if;
end $$;

create or replace function public.accept_privacy(ver text)
returns void language sql security definer set search_path='' as $$
  update public.profiles set privacy_version = left(ver, 20), privacy_accepted_at = now()
  where id = (select auth.uid());
$$;

-- Borra SOLO la cuenta de quien la llama (botón "Borrar mi cuenta")
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path='' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'SIN_SESION'; end if;
  delete from public.runs where user_id = me;
  delete from public.segments s where s.created_by = me
    and not exists (select 1 from public.runs r where r.segment = s.id);
  delete from public.profiles where id = me;
  delete from auth.users where id = me;
end $$;

revoke execute on function public.track_visible(uuid,text), public.set_run_visibility(bigint,text),
  public.accept_privacy(text), public.delete_my_account() from public, anon;
grant execute on function public.track_visible(uuid,text), public.set_run_visibility(bigint,text),
  public.accept_privacy(text), public.delete_my_account() to authenticated;
