import { useCallback, useRef, useState } from 'react';
import { obtenerClima, obtenerElevacion } from '../services/openMeteo';
import type { Clima } from '../types';

/**
 * Clima (temperatura y humedad) y elevación del punto, desde Open-Meteo.
 * Si se consulta un punto nuevo antes de que termine la consulta anterior,
 * la anterior se cancela para no mezclar datos de dos puntos.
 */
export function useClima() {
  const [clima, setClima] = useState<Clima | null>(null);
  const [elevacion, setElevacion] = useState<number | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ultimo = useRef<{ lat: number; lng: number } | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  const consultar = useCallback(async (lat: number, lng: number) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    ultimo.current = { lat, lng };
    setCargando(true);
    setError(null);
    setClima(null);
    setElevacion(null);

    const [rc, re] = await Promise.allSettled([obtenerClima(lat, lng, c.signal), obtenerElevacion(lat, lng, c.signal)]);
    if (c.signal.aborted) return;

    if (rc.status === 'fulfilled') setClima(rc.value);
    if (re.status === 'fulfilled') setElevacion(re.value);
    if (rc.status === 'rejected') setError('No se pudo consultar el clima de este punto.');
    else if (re.status === 'rejected') setError('No se pudo consultar la elevación de este punto.');
    setCargando(false);
  }, []);

  const reintentar = useCallback(() => {
    if (ultimo.current) consultar(ultimo.current.lat, ultimo.current.lng);
  }, [consultar]);

  return { clima, elevacion, cargando, error, consultar, reintentar };
}
