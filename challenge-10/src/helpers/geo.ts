import type { Punto } from '../types';

const R = 6371000; // radio de la Tierra en metros
const rad = (g: number) => (g * Math.PI) / 180;

/** Distancia en metros entre dos coordenadas (fórmula de Haversine) */
export function distanciaEntre(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distancia total de una lista de puntos */
export function distanciaTotal(puntos: Punto[]) {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) total += distanciaEntre(puntos[i - 1], puntos[i]);
  return total;
}

/**
 * Velocidad actual en km/h. Usa la del GPS si la entrega; si no, la calcula
 * con los puntos de los últimos 10 s para evitar picos por puntos muy seguidos.
 */
export function velocidadKmh(puntos: Punto[], ventanaMs = 10000) {
  const ultimo = puntos[puntos.length - 1];
  if (!ultimo) return 0;
  if (ultimo.velocidad != null && ultimo.velocidad >= 0) return ultimo.velocidad * 3.6;
  let i = puntos.length - 1;
  while (i > 0 && ultimo.t - puntos[i - 1].t <= ventanaMs) i--;
  const desde = puntos[i];
  const seg = (ultimo.t - desde.t) / 1000;
  if (seg < 3) return 0;
  return (distanciaTotal(puntos.slice(i)) / seg) * 3.6;
}
