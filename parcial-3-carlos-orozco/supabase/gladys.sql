-- GLADYS · Guardianes Locales de Áreas Dañadas Y Senderos
-- Base de datos completa: reportes, editar/eliminar, tiempo real y votos de la comunidad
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

-- ───── Editar, eliminar y tiempo real  ─────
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

-- ───── Validación de la comunidad (votos) ─────
create table if not exists public.votos (
  reporte_id bigint not null references public.reportes (id) on delete cascade,
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  voto       text   not null check (voto in ('sigue', 'arreglado')),
  created_at timestamptz not null default now(),
  primary key (reporte_id, user_id)
);
alter table public.votos replica identity full;
alter table public.votos enable row level security;
grant select, insert, update, delete on public.votos to authenticated;

drop policy if exists "votos: leer" on public.votos;
create policy "votos: leer" on public.votos for select to authenticated using (true);
drop policy if exists "votos: crear el propio" on public.votos;
create policy "votos: crear el propio" on public.votos for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "votos: cambiar el propio" on public.votos;
create policy "votos: cambiar el propio" on public.votos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "votos: borrar el propio" on public.votos;
create policy "votos: borrar el propio" on public.votos for delete to authenticated using (auth.uid() = user_id);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'votos') then
    alter publication supabase_realtime add table public.votos;
  end if;
end $$;
