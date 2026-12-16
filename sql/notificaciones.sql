-- Track Pro · Bandeja de notificaciones en Perfil (dic 2026)
-- Guarda qué notificaciones borró cada piloto, para que no le vuelvan a salir
-- en ningún teléfono. Pegar una vez en el editor SQL de Supabase.
create table if not exists public.notif_dismissed (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notif_dismissed enable row level security;
drop policy if exists notif_sel on public.notif_dismissed;
drop policy if exists notif_ins on public.notif_dismissed;
drop policy if exists notif_del on public.notif_dismissed;
create policy notif_sel on public.notif_dismissed for select to authenticated using (user_id = (select auth.uid()));
create policy notif_ins on public.notif_dismissed for insert to authenticated with check (user_id = (select auth.uid()));
create policy notif_del on public.notif_dismissed for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.notif_dismissed to authenticated;
