-- Track Pro · Papeles del vehículo y vencimientos (SOAT, técnico-mecánica, impuesto, licencia, otros)
-- Pegar completo en Supabase › SQL Editor (proyecto track-pro) y tocar Run. No borra datos existentes.
-- Privacidad: cada piloto solo ve y cambia SUS papeles (RLS). Las fotos van a un bucket PRIVADO.
create table if not exists public.vehicle_docs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  service text not null default 'particular' check (service in ('particular','publico')),
  cc int check (cc between 0 and 10000),
  matricula date,
  soat_until date,
  rtm_until date,
  license_until date,
  tax_dept text check (char_length(tax_dept) <= 40),
  tax_due date,
  tax_paid_year int check (tax_paid_year between 2000 and 2100),
  extras jsonb not null default '[]'::jsonb check (jsonb_typeof(extras) = 'array' and jsonb_array_length(extras) <= 10 and pg_column_size(extras) < 4000),
  photos text[] not null default '{}' check (cardinality(photos) <= 10),
  updated_at timestamptz not null default now()
);
alter table public.vehicle_docs enable row level security;
drop policy if exists "papeles propios" on public.vehicle_docs;
create policy "papeles propios" on public.vehicle_docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.vehicle_docs to authenticated;
revoke all on public.vehicle_docs from anon;

-- Fotos de los papeles: bucket PRIVADO, carpeta = id del piloto
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papeles','papeles',false,3145728,array['image/jpeg'])
on conflict (id) do update set public=false, file_size_limit=3145728, allowed_mime_types=array['image/jpeg'];
drop policy if exists "papeles ver" on storage.objects;
drop policy if exists "papeles subir" on storage.objects;
drop policy if exists "papeles cambiar" on storage.objects;
drop policy if exists "papeles borrar" on storage.objects;
create policy "papeles ver" on storage.objects for select to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "papeles subir" on storage.objects for insert to authenticated with check (bucket_id='papeles' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "papeles cambiar" on storage.objects for update to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "papeles borrar" on storage.objects for delete to authenticated using (bucket_id='papeles' and (storage.foldername(name))[1] = (select auth.uid())::text);
notify pgrst, 'reload schema';
