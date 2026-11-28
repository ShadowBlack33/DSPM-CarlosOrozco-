import { constructOutline, ellipsisHorizontalOutline, trailSignOutline } from 'ionicons/icons';
import type { Categoria } from './types';

interface InfoCategoria {
  id: Categoria;
  /** clase CSS: define el color */
  clase: 'obst' | 'infra' | 'otro';
  icono: string;
  ejemplo: string;
}

/** Lista predefinida de categorías */
export const CATEGORIAS: InfoCategoria[] = [
  { id: 'Obstáculo', clase: 'obst', icono: trailSignOutline, ejemplo: 'Sendero bloqueado, rama caída' },
  { id: 'Infraestructura', clase: 'infra', icono: constructOutline, ejemplo: 'Luminaria dañada, zona inundada' },
  { id: 'Otro', clase: 'otro', icono: ellipsisHorizontalOutline, ejemplo: 'Cualquier otra novedad' },
];

export const infoCategoria = (c: Categoria) => CATEGORIAS.find((x) => x.id === c) ?? CATEGORIAS[2];

export const MIN_DESCRIPCION = 5;
export const MAX_DESCRIPCION = 280;
