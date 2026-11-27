/**
 * OpenCage Geocoding API — geocodificación inversa: de coordenadas a dirección.
 * https://opencagedata.com/api
 * Se usa fetch (como en la clase) con AbortController y timeout.
 */
export const OPENCAGE_KEY = import.meta.env.VITE_OPENCAGE_KEY as string | undefined;

export interface Direccion {
  texto: string;
  barrio?: string;
  ciudad?: string;
}

export async function direccionDe(lat: number, lng: number, signal?: AbortSignal): Promise<Direccion> {
  if (!OPENCAGE_KEY) throw new Error('Falta VITE_OPENCAGE_KEY en el .env');

  const params = new URLSearchParams({
    q: `${lat}+${lng}`,
    key: OPENCAGE_KEY,
    language: 'es',
    no_annotations: '1',
    limit: '1',
  });
  const res = await fetch(`https://api.opencagedata.com/geocode/v1/json?${params}`, {
    signal: signal ?? AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('La API key de OpenCage no es válida');
    if (res.status === 402 || res.status === 429) throw new Error('Se alcanzó el límite diario de OpenCage');
    throw new Error(`OpenCage respondió ${res.status}`);
  }
  const data = await res.json();
  const r = data.results?.[0];
  if (!r) throw new Error('OpenCage no encontró una dirección aquí');

  const c = r.components ?? {};
  const calle = [c.road, c.house_number].filter(Boolean).join(' # ');
  return {
    texto: calle || r.formatted,
    barrio: c.suburb || c.neighbourhood || c.quarter,
    ciudad: c.city || c.town || c.village || c.county,
  };
}
