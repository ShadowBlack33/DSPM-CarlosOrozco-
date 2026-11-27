import { useEffect, useState } from 'react';
import { busquedasPopulares } from '../services/gifs';

const RESPALDO = ['reaction', 'cat', 'happy', 'football', 'dance', 'wow', 'coffee', 'monday'];

/** Búsquedas populares de GIPHY para mostrar como chips. Si falla, usa una lista fija. */
export function useSugerencias() {
  const [sugerencias, setSugerencias] = useState<string[]>(RESPALDO);

  useEffect(() => {
    const control = new AbortController();
    busquedasPopulares(control.signal)
      .then((lista) => lista.length && setSugerencias(lista.slice(0, 10)))
      .catch(() => {});
    return () => control.abort();
  }, []);

  return sugerencias;
}
