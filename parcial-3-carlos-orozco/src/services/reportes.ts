import { supabase } from '../lib/supabase';
import type { CambiosReporte, NuevoReporte, Reporte } from '../types';

export async function listarReportes(): Promise<Reporte[]> {
  const { data, error } = await supabase
    .from('reportes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Reporte[];
}

export async function crearReporte(nuevo: NuevoReporte): Promise<Reporte> {
  const { data, error } = await supabase.from('reportes').insert(nuevo).select().single();
  if (error) throw error;
  return data as Reporte;
}

export async function actualizarReporte(id: number, cambios: CambiosReporte): Promise<Reporte> {
  const { data, error } = await supabase
    .from('reportes')
    .update({ ...cambios, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Reporte;
}

export async function eliminarReporte(id: number): Promise<void> {
  const { data, error } = await supabase.from('reportes').delete().eq('id', id).select('id');
  if (error) throw error;
  // Con RLS, borrar algo ajeno no da error: simplemente no borra nada
  if (!data?.length) throw Object.assign(new Error('row-level security'), { code: '42501' });
}

/** Mensaje entendible para errores de Supabase/red */
export function mensajeError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e);
  const code = String((e as { code?: string })?.code ?? '');
  if (/failed to fetch|network|load failed/i.test(msg)) return 'Sin conexión con Supabase. Revisa tu internet.';
  if (code === '42P01' || /relation .* does not exist|could not find the table/i.test(msg))
    return 'La tabla "reportes" no existe. Ejecuta supabase/schema.sql en Supabase.';
  if (code === '42501' || /row-level security/i.test(msg)) return 'Supabase rechazó la operación (permisos RLS).';
  if (code === '23514') return 'Algún dato no es válido (revisa la descripción).';
  if (code === 'PGRST116') return 'El reporte ya no existe o no tienes permiso para cambiarlo.';
  return 'No se pudo completar la operación con Supabase.';
}
