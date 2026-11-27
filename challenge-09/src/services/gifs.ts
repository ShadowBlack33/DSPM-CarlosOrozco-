import { giphy } from '../lib/giphy';
import type { Gif, Rating, RespuestaGiphy } from '../types';

export const POR_PAGINA = 24;

interface Opciones {
  offset?: number;
  rating?: Rating;
  signal?: AbortSignal;
}

/** GET /gifs/search — busca GIFs por texto */
export async function buscarGifs(q: string, { offset = 0, rating = 'g', signal }: Opciones = {}) {
  const { data } = await giphy.get<RespuestaGiphy<Gif[]>>('/gifs/search', {
    params: { q, limit: POR_PAGINA, offset, rating },
    signal,
  });
  return data;
}

/** GET /gifs/trending — GIFs en tendencia (se muestran cuando no hay búsqueda) */
export async function gifsTendencia({ offset = 0, rating = 'g', signal }: Opciones = {}) {
  const { data } = await giphy.get<RespuestaGiphy<Gif[]>>('/gifs/trending', {
    params: { limit: POR_PAGINA, offset, rating },
    signal,
  });
  return data;
}

/** GET /trending/searches — búsquedas populares para las sugerencias */
export async function busquedasPopulares(signal?: AbortSignal) {
  const { data } = await giphy.get<{ data: string[] }>('/trending/searches', { signal });
  return data.data;
}
