-- Tramos organizados por ciudad (dic 2026). Ya aplicado en Supabase.
alter table public.segments add column if not exists city text;
update public.segments set city='La Vega' where id in ('vino-lavega','lavega-vino') and city is null;
update public.segments set city='Bucaramanga' where id='aerodromo-bucaramanga-g77b' and city is null;
