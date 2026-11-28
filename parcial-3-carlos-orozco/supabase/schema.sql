-- Parcial 3 · Ronda — tabla de reportes del campus
-- Supabase → SQL Editor → New query → pegar todo y "Run".

create table if not exists public.reportes (
  -- Identificación
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Reporte
  categoria     text not null check (categoria in ('Obstáculo', 'Infraestructura', 'Otro')),
  descripcion   text not null check (char_length(btrim(descripcion)) between 5 and 280),
  -- Ubicación
  latitud       double precision not null check (latitud between -90 and 90),
  longitud      double precision not null check (longitud between -180 and 180),
  -- Acelerómetro (m/s², incluye gravedad)
  accel_x       double precision not null,
  accel_y       double precision not null,
  accel_z       double precision not null,
  -- Clima (Open-Meteo)
  temperatura_c double precision not null,
  humedad_pct   double precision not null check (humedad_pct between 0 and 100),
  -- Extra: elevación del terreno (Open-Meteo /v1/elevation) para el detalle
  elevacion_m   double precision
);

create index if not exists reportes_created_at_idx on public.reportes (created_at desc);

-- Seguridad: cualquier usuario con sesión ve los reportes del campus,
-- pero cada uno solo puede crear reportes a su nombre.
alter table public.reportes enable row level security;

drop policy if exists "reportes: leer (autenticados)" on public.reportes;
create policy "reportes: leer (autenticados)"
  on public.reportes for select
  to authenticated
  using (true);

drop policy if exists "reportes: crear los propios" on public.reportes;
create policy "reportes: crear los propios"
  on public.reportes for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ───── Editar, eliminar y tiempo real (igual a migracion-02) ─────
-- Marca de edición
alter table public.reportes add column if not exists updated_at timestamptz;

-- Permisos de la API para editar y borrar
grant update (categoria, descripcion, updated_at), delete on public.reportes to authenticated;

-- Cada usuario solo edita y borra SUS reportes
drop policy if exists "reportes: editar los propios" on public.reportes;
create policy "reportes: editar los propios"
  on public.reportes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "reportes: borrar los propios" on public.reportes;
create policy "reportes: borrar los propios"
  on public.reportes for delete
  to authenticated
  using (auth.uid() = user_id);

-- Tiempo real: avisar a todos los dispositivos de inserts, updates y deletes
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reportes'
  ) then
    alter publication supabase_realtime add table public.reportes;
  end if;
end $$;
