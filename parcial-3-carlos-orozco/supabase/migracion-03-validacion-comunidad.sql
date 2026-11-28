-- Parcial 3 · GLADYS — migración 3: validación de la comunidad
-- Cada usuario vota una vez por reporte: 'sigue' (el problema sigue ahí) o 'arreglado'.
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
