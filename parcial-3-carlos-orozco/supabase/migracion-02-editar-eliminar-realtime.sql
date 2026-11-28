-- Parcial 3 · Ronda — migración 2: editar, eliminar y tiempo real
-- Supabase → SQL Editor → pegar todo y "Run" (se puede correr más de una vez).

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
