-- Fotos y links de videos de los tramos (dic 2026). Ya aplicado en Supabase. La app no guarda videos, solo el link (pedido de Santiago). Solo quien creó el tramo los agrega; cualquier piloto con cuenta los ve.
-- Se puede correr más de una vez.
create table if not exists public.segment_media (
  id bigint generated always as identity primary key,
  segment_id text not null references public.segments(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('photo','video')),
  url text not null check (length(url) <= 400),
  thumb_url text check (length(thumb_url) <= 400),
  created_at timestamptz not null default now()
);
create index if not exists segment_media_segment_idx on public.segment_media (segment_id, created_at);
create index if not exists segment_media_user_idx on public.segment_media (user_id);

alter table public.segment_media enable row level security;
revoke all on public.segment_media from anon, authenticated;
grant select, insert, delete on public.segment_media to authenticated;

drop policy if exists "ver fotos y videos de tramos" on public.segment_media;
create policy "ver fotos y videos de tramos" on public.segment_media for select to authenticated using (true);

drop policy if exists "el creador del tramo sube" on public.segment_media;
create policy "el creador del tramo sube" on public.segment_media for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.segments s where s.id = segment_id and s.created_by = (select auth.uid()))
  and thumb_url is null
  and case kind
    when 'photo' then url like 'https://ffkvzloccwwdgrnigrad.supabase.co/storage/v1/object/public/fotos/' || (select auth.uid())::text || '/%'
    else url ~ '^https://[^[:space:]"''<>]+$' and url not like 'https://ffkvzloccwwdgrnigrad.supabase.co/%' end
);

drop policy if exists "el creador del tramo borra" on public.segment_media;
create policy "el creador del tramo borra" on public.segment_media for delete to authenticated using (user_id = (select auth.uid()));

-- Máximo 10 fotos y 3 videos por tramo.
create or replace function private.segment_media_limit() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  perform 1 from public.segments where id = new.segment_id for update;
  if (select count(*) from public.segment_media where segment_id = new.segment_id and kind = new.kind)
     >= (case new.kind when 'video' then 3 else 10 end) then
    raise exception 'MAX_MEDIA';
  end if;
  return new;
end $$;
revoke all on function private.segment_media_limit() from public;
drop trigger if exists trg_segment_media_limit on public.segment_media;
create trigger trg_segment_media_limit before insert on public.segment_media
  for each row execute function private.segment_media_limit();

-- El bucket "videos" de la 1.0.28 quedó vacío, privado y sin permiso de subida.
