import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { actualizarReporte, crearReporte, eliminarReporte, listarReportes, mensajeError } from '../services/reportes';
import type { CambiosReporte, NuevoReporte, Reporte } from '../types';

export type EstadoVivo = 'conectando' | 'en-vivo' | 'sin-conexion';

interface Opciones {
  /** Sin sesión no se carga nada (RLS solo deja leer a usuarios autenticados) */
  userId: string | null;
  /** Llega un reporte creado en OTRO dispositivo / por otra persona */
  onRemotoNuevo?: (r: Reporte) => void;
}

const ordenar = (rs: Reporte[]) => [...rs].sort((a, b) => b.created_at.localeCompare(a.created_at));

/**
 * Reportes de Supabase: carga inicial + tiempo real (Realtime / postgres_changes),
 * así lo que se crea, edita o borra en un celular aparece en los demás sin recargar.
 */
export function useReportes({ userId, onRemotoNuevo }: Opciones) {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vivo, setVivo] = useState<EstadoVivo>('conectando');
  /** ids creados en ESTE dispositivo (para no avisarnos de lo propio) */
  const propios = useRef(new Set<number>());
  const avisar = useRef(onRemotoNuevo);
  avisar.current = onRemotoNuevo;

  const cargar = useCallback(async () => {
    if (!userId) {
      setReportes([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    try {
      setReportes(await listarReportes());
    } catch (e) {
      console.error(e);
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, [userId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Tiempo real
  useEffect(() => {
    if (!userId) return;
    setVivo('conectando');
    const canal = supabase
      .channel(`reportes-en-vivo-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reportes' }, (p: RealtimePostgresChangesPayload<Reporte>) => {
        if (p.eventType === 'INSERT') {
          const r = p.new;
          setReportes((rs) => (rs.some((x) => x.id === r.id) ? rs : ordenar([r, ...rs])));
          if (!propios.current.has(r.id)) avisar.current?.(r);
        } else if (p.eventType === 'UPDATE') {
          const r = p.new;
          setReportes((rs) => rs.map((x) => (x.id === r.id ? { ...x, ...r } : x)));
        } else if (p.eventType === 'DELETE') {
          const id = (p.old as Partial<Reporte>).id;
          if (id != null) setReportes((rs) => rs.filter((x) => x.id !== id));
        }
      })
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') setVivo('en-vivo');
        else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') setVivo('sin-conexion');
      });

    // Al volver a la app (pantalla bloqueada, otra pestaña) se resincroniza por si se perdió algo
    const alVolver = () => {
      if (document.visibilityState === 'visible') listarReportes().then(setReportes).catch(() => {});
    };
    document.addEventListener('visibilitychange', alVolver);

    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      supabase.removeChannel(canal);
    };
  }, [userId]);

  const guardar = useCallback(async (nuevo: NuevoReporte): Promise<Reporte> => {
    const creado = await crearReporte(nuevo);
    propios.current.add(creado.id);
    setReportes((rs) => ordenar([creado, ...rs.filter((r) => r.id !== creado.id)]));
    return creado;
  }, []);

  const editar = useCallback(async (id: number, cambios: CambiosReporte): Promise<Reporte> => {
    const r = await actualizarReporte(id, cambios);
    setReportes((rs) => rs.map((x) => (x.id === id ? r : x)));
    return r;
  }, []);

  const eliminar = useCallback(async (id: number) => {
    await eliminarReporte(id);
    setReportes((rs) => rs.filter((x) => x.id !== id));
  }, []);

  return { reportes, cargando, error, vivo, cargar, guardar, editar, eliminar };
}
