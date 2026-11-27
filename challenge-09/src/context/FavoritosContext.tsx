import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Gif } from '../types';

const CLAVE = 'gifscout:favoritos';

interface ValorFavoritos {
  favoritos: Gif[];
  esFavorito: (id: string) => boolean;
  alternar: (gif: Gif) => void;
}

export const FavoritosContext = createContext<ValorFavoritos | null>(null);

function leer(): Gif[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
  } catch {
    return [];
  }
}

/** Guarda los GIFs favoritos en localStorage para que sigan ahí al volver a abrir la app */
export function FavoritosProvider({ children }: { children: ReactNode }) {
  const [favoritos, setFavoritos] = useState<Gif[]>(leer);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(favoritos));
    } catch {
      /* almacenamiento lleno o no disponible */
    }
  }, [favoritos]);

  const ids = useMemo(() => new Set(favoritos.map((f) => f.id)), [favoritos]);

  const esFavorito = useCallback((id: string) => ids.has(id), [ids]);

  const alternar = useCallback((gif: Gif) => {
    setFavoritos((prev) =>
      prev.some((f) => f.id === gif.id) ? prev.filter((f) => f.id !== gif.id) : [gif, ...prev],
    );
  }, []);

  const valor = useMemo(() => ({ favoritos, esFavorito, alternar }), [favoritos, esFavorito, alternar]);

  return <FavoritosContext.Provider value={valor}>{children}</FavoritosContext.Provider>;
}
