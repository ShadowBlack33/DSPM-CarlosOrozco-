export type Categoria = 'Obstáculo' | 'Infraestructura' | 'Otro';

export interface Punto {
  lat: number;
  lng: number;
  /** precisión del GPS en metros */
  precision: number;
}

export interface Muestra {
  x: number;
  y: number;
  z: number;
}

export interface Clima {
  temperatura: number;
  humedad: number;
}

/** Fila de la tabla `reportes` en Supabase */
export interface Reporte {
  id: number;
  created_at: string;
  user_id: string;
  categoria: Categoria;
  descripcion: string;
  latitud: number;
  longitud: number;
  accel_x: number;
  accel_y: number;
  accel_z: number;
  temperatura_c: number;
  humedad_pct: number;
  elevacion_m: number | null;
  updated_at?: string | null;
}

export type NuevoReporte = Omit<Reporte, 'id' | 'created_at' | 'updated_at'>;
export type CambiosReporte = Pick<Reporte, 'categoria' | 'descripcion'>;
