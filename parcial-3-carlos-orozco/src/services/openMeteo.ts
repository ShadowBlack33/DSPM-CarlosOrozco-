import type { Clima } from '../types';

const BASE = 'https://api.open-meteo.com/v1';

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open-Meteo respondió ${res.status}`);
  return res.json() as Promise<T>;
}

/** GET /v1/forecast?current=temperature_2m,relative_humidity_2m */
export async function obtenerClima(lat: number, lng: number, signal?: AbortSignal): Promise<Clima> {
  const url = `${BASE}/forecast?latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}&current=temperature_2m,relative_humidity_2m`;
  const data = await getJson<{ current?: { temperature_2m?: number; relative_humidity_2m?: number } }>(url, signal);
  const t = data.current?.temperature_2m;
  const h = data.current?.relative_humidity_2m;
  if (typeof t !== 'number' || typeof h !== 'number') throw new Error('Respuesta de clima incompleta');
  return { temperatura: t, humedad: h };
}

/** GET /v1/elevation → { elevation: [metros] } */
export async function obtenerElevacion(lat: number, lng: number, signal?: AbortSignal): Promise<number> {
  const url = `${BASE}/elevation?latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}`;
  const data = await getJson<{ elevation?: number[] }>(url, signal);
  const e = data.elevation?.[0];
  if (typeof e !== 'number') throw new Error('Respuesta de elevación incompleta');
  return e;
}
