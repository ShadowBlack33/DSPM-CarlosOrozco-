export interface Punto {
  lat: number;
  lng: number;
  /** timestamp en ms */
  t: number;
  /** precisión en metros */
  precision: number;
  /** velocidad en m/s (si el GPS la entrega) */
  velocidad: number | null;
}

export interface Foto {
  id: string;
  t: number;
  lat: number;
  lng: number;
  direccion: string | null;
  /** nombre del archivo en Filesystem (fotos/xxx.jpg) */
  archivo: string;
}

export interface Recorrido {
  id: string;
  /** YYYY-MM-DD, define en qué archivo JSON se guarda */
  dia: string;
  inicio: number;
  fin: number;
  puntos: Punto[];
  /** metros */
  distancia: number;
  fotos: Foto[];
  /** motivo por el que terminó (manual, batería baja…) */
  motivo: string;
}

export interface Lugar {
  id: string;
  nombre: string;
  tipo: string;
  categoria: string;
  lat: number;
  lng: number;
  distancia: number;
}

export type TipoAviso = 'inicio' | 'quieto' | 'sinRed' | 'rapido' | 'bateria' | 'fin';
