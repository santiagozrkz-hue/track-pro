# Track Pro

Cronómetro automático por GPS para el tramo **Alto del Vino → La Vega** (Cundinamarca, Colombia), con perfiles, amigos, ranking y selector de moto.

- App: https://trackpro.preflight350.com/
- Salida: letrero Alto del Vino (4.873500, -74.293028)
- Llegada: recta final antes de La Vega (4.986528, -74.326194)
- Datos: Supabase (perfiles, amistades y pasadas con seguridad por filas: cada piloto ve sus tiempos y los de sus amigos).
- `motos.js`: catálogo de marcas y referencias; la Kove 450 RR va destacada.

Las pasadas se guardan primero en el teléfono y se suben al ranking cuando hay sesión y señal.
- `conoce/`: página de presentación (https://trackpro.preflight350.sbs/conoce/). El código del recorrido 3D está en `conoce/src`; para regenerar `conoce/js/escena.js`: `cd conoce/src && npm install && npm run build`.
