import { distanciaEntre } from '../helpers/geo';
import type { Lugar } from '../types';

/**
 * Lugares cercanos desde OpenStreetMap usando la Overpass API (gratis, sin key).
 * OpenCage solo convierte coordenadas en direcciones; para buscar lugares
 * por categoría alrededor de un punto se usa Overpass sobre los mismos datos de OSM.
 */
export const CATEGORIAS = [
  { id: 'comida', nombre: 'Comida', filtro: 'amenity~"restaurant|fast_food|cafe|bakery"' },
  { id: 'salud', nombre: 'Salud', filtro: 'amenity~"pharmacy|hospital|clinic"' },
  { id: 'dinero', nombre: 'Cajeros', filtro: 'amenity~"atm|bank"' },
  { id: 'tiendas', nombre: 'Tiendas', filtro: 'shop~"supermarket|convenience"' },
  { id: 'transporte', nombre: 'Transporte', filtro: 'amenity~"fuel|bus_station|parking"' },
] as const;

export type CategoriaId = (typeof CATEGORIAS)[number]['id'];

const TIPOS: Record<string, string> = {
  restaurant: 'Restaurante', fast_food: 'Comida rápida', cafe: 'Café', bakery: 'Panadería',
  pharmacy: 'Farmacia', hospital: 'Hospital', clinic: 'Clínica', atm: 'Cajero', bank: 'Banco',
  supermarket: 'Supermercado', convenience: 'Tienda', fuel: 'Gasolinera', bus_station: 'Estación', parking: 'Parqueadero',
};

export async function lugaresCerca(lat: number, lng: number, categoria: CategoriaId, radio = 800, signal?: AbortSignal) {
  const cat = CATEGORIAS.find((c) => c.id === categoria)!;
  const query = `[out:json][timeout:15];nwr[${cat.filtro}][name](around:${radio},${lat},${lng});out center 40;`;

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: new URLSearchParams({ data: query }),
    signal: signal ?? AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'Demasiadas búsquedas, espera un momento' : 'No se pudieron cargar los lugares');
  const data = await res.json();

  const lugares: Lugar[] = (data.elements ?? [])
    .map((e: any) => {
      const pLat = e.lat ?? e.center?.lat;
      const pLng = e.lon ?? e.center?.lon;
      const tipoOsm = e.tags?.amenity ?? e.tags?.shop ?? '';
      return {
        id: `${e.type}${e.id}`,
        nombre: e.tags?.name as string,
        tipo: TIPOS[tipoOsm] ?? tipoOsm,
        categoria,
        lat: pLat,
        lng: pLng,
        distancia: distanciaEntre({ lat, lng }, { lat: pLat, lng: pLng }),
      };
    })
    .filter((l: Lugar) => l.lat != null && l.lng != null)
    .sort((a: Lugar, b: Lugar) => a.distancia - b.distancia);

  return lugares.slice(0, 25);
}
