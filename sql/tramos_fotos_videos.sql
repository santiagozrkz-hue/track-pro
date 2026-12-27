-- Fotos y videos de los tramos (dic 2026). Solo quien creó el tramo los sube; cualquier piloto con cuenta los ve.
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
  and url like 'https://ffkvzloccwwdgrnigrad.supabase.co/storage/v1/object/public/'
      || case kind when 'video' then 'videos/' else 'fotos/' end || (select auth.uid())::text || '/%'
  and (thumb_url is null or thumb_url like 'https://ffkvzloccwwdgrnigrad.supabase.co/storage/v1/object/public/fotos/' || (select auth.uid())::text || '/%')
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

-- Bucket de videos: 50 MB por archivo (tope del plan gratis de Supabase). Cada quien escribe solo en su carpeta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do nothing;

drop policy if exists "videos ver" on storage.objects;
create policy "videos ver" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "videos subir" on storage.objects;
create policy "videos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "videos borrar" on storage.objects;
create policy "videos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
