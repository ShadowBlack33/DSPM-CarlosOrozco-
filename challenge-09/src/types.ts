/** Imagen en una de las versiones que entrega GIPHY */
export interface GifImagen {
  url: string;
  width: string;
  height: string;
  webp?: string;
  mp4?: string;
}

/** GIF tal como lo devuelve la API de GIPHY (solo los campos que usamos) */
export interface Gif {
  id: string;
  title: string;
  url: string;
  username: string;
  rating: string;
  import_datetime: string;
  user?: { display_name?: string; avatar_url?: string };
  images: {
    fixed_width: GifImagen;
    original: GifImagen;
  };
}

export interface Paginacion {
  total_count: number;
  count: number;
  offset: number;
}

export interface RespuestaGiphy<T> {
  data: T;
  pagination: Paginacion;
  meta: { status: number; msg: string; response_id: string };
}

export type Rating = 'g' | 'pg' | 'pg-13' | 'r';
