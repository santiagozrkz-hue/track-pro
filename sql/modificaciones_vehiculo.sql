-- Track Pro · Preparación del vehículo: stage (original, 1, 2, 3) y modificaciones
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.
alter table public.profiles
  add column if not exists vehicle_stage text check (vehicle_stage in ('stock','stage1','stage2','stage3')),
  add column if not exists vehicle_mods text[] not null default '{}' check (cardinality(vehicle_mods) <= 25),
  add column if not exists vehicle_mods_note text check (char_length(vehicle_mods_note) <= 300);
notify pgrst, 'reload schema';
