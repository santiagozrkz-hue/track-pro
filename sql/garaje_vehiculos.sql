-- Track Pro · Mi garaje: varios vehículos por piloto (carro y moto, o varias motos)
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos:
-- copia el vehículo actual de cada perfil al garaje y le pasa sus papeles.
create table if not exists public.vehicles (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vehicle_type text not null default 'moto' check (vehicle_type in ('moto','carro')),
  brand text check (char_length(brand) <= 40),
  model text check (char_length(model) <= 60),
  stage text check (stage in ('stock','stage1','stage2','stage3')),
  mods text[] not null default '{}' check (cardinality(mods) <= 25),
  mods_note text check (char_length(mods_note) <= 300),
  photo_url text check (char_length(photo_url) <= 400),
  created_at timestamptz not null default now()
);
create index if not exists vehicles_user_idx on public.vehicles(user_id);
alter table public.vehicles enable row level security;
drop policy if exists "ver vehiculos" on public.vehicles;
drop policy if exists "mis vehiculos" on public.vehicles;
create policy "ver vehiculos" on public.vehicles for select to authenticated using (true);
create policy "mis vehiculos" on public.vehicles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.vehicles to authenticated;
revoke all on public.vehicles from anon;

-- Máximo 10 vehículos por piloto
create or replace function private.max_vehicles() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if (select count(*) from public.vehicles where user_id = new.user_id) >= 10 then raise exception 'MAX_VEHICULOS'; end if;
  return new;
end $$;
drop trigger if exists trg_max_vehicles on public.vehicles;
create trigger trg_max_vehicles before insert on public.vehicles for each row execute function private.max_vehicles();

-- Vehículo en uso (el perfil sigue guardando su marca/referencia para el ranking y el feed)
alter table public.profiles add column if not exists vehicle_id bigint references public.vehicles(id) on delete set null;

-- Papeles por vehículo
alter table public.vehicle_docs add column if not exists vehicle_id bigint references public.vehicles(id) on delete cascade;
alter table public.vehicle_docs add column if not exists id bigint generated always as identity;
alter table public.vehicle_docs drop constraint if exists vehicle_docs_pkey;
alter table public.vehicle_docs add constraint vehicle_docs_pkey primary key (id);
create unique index if not exists vehicle_docs_vehicle_uq on public.vehicle_docs(vehicle_id);
create index if not exists vehicle_docs_user_idx on public.vehicle_docs(user_id);

-- Migrar: el vehículo actual de cada perfil entra al garaje y se queda "en uso"
insert into public.vehicles (user_id, vehicle_type, brand, model, stage, mods, mods_note, photo_url)
select p.id, coalesce(p.vehicle_type,'moto'), p.moto_brand, p.moto_model, p.vehicle_stage, coalesce(p.vehicle_mods,'{}'), p.vehicle_mods_note, p.moto_url
from public.profiles p
where p.vehicle_id is null and (p.moto_brand is not null or exists (select 1 from public.vehicle_docs d where d.user_id = p.id))
  and not exists (select 1 from public.vehicles v where v.user_id = p.id);
update public.profiles p set vehicle_id = v.id
from public.vehicles v where v.user_id = p.id and p.vehicle_id is null;
update public.vehicle_docs d set vehicle_id = p.vehicle_id
from public.profiles p where p.id = d.user_id and d.vehicle_id is null;
notify pgrst, 'reload schema';
