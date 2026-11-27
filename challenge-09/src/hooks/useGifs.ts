import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buscarGifs, gifsTendencia, POR_PAGINA } from '../services/gifs';
import type { Gif, Rating } from '../types';

/**
 * Busca GIFs (o trae tendencias si no hay texto) con paginación.
 * - Si cambia la búsqueda, cancela la petición anterior con AbortController.
 * - `cargarMas` pide la siguiente página para el scroll infinito.
 */
export function useGifs(busqueda: string, rating: Rating) {
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const offsetRef = useRef(0);
  const controlRef = useRef<AbortController | null>(null);

  const q = busqueda.trim();

  const pedir = useCallback(
    async (offset: number, reemplazar: boolean) => {
      controlRef.current?.abort();
      const control = new AbortController();
      controlRef.current = control;

      setCargando(true);
      setError('');
      try {
        const res = q
          ? await buscarGifs(q, { offset, rating, signal: control.signal })
          : await gifsTendencia({ offset, rating, signal: control.signal });

        offsetRef.current = offset + POR_PAGINA;
        setTotal(res.pagination.total_count);
        setGifs((prev) => {
          const base = reemplazar ? [] : prev;
          const vistos = new Set(base.map((g) => g.id));
          return [...base, ...res.data.filter((g) => !vistos.has(g.id))];
        });
      } catch (e) {
        if (axios.isCancel(e)) return;
        setError((e as Error).message);
      } finally {
        if (controlRef.current === control) setCargando(false);
      }
    },
    [q, rating],
  );

  // Nueva búsqueda o nuevo rating → empieza desde cero
  useEffect(() => {
    offsetRef.current = 0;
    setGifs([]);
    pedir(0, true);
    return () => controlRef.current?.abort();
  }, [pedir]);

  const hayMas = gifs.length > 0 && offsetRef.current < Math.min(total, 4999);

  const cargarMas = useCallback(() => {
    if (!cargando && hayMas) return pedir(offsetRef.current, false);
  }, [cargando, hayMas, pedir]);

  const reintentar = useCallback(() => pedir(0, true), [pedir]);

  return { gifs, total, cargando, error, hayMas, cargarMas, reintentar, esTendencia: !q };
}
