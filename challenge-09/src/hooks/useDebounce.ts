import { useEffect, useState } from 'react';

/** Devuelve el valor solo cuando deja de cambiar durante `ms` milisegundos */
export function useDebounce<T>(valor: T, ms = 450): T {
  const [retrasado, setRetrasado] = useState(valor);

  useEffect(() => {
    const id = setTimeout(() => setRetrasado(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);

  return retrasado;
}
