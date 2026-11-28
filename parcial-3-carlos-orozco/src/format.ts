const fechaFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const fecha = (iso: string) => fechaFmt.format(new Date(iso));
export const grados = (n: number) => `${n.toFixed(1)} °C`;
export const pct = (n: number) => `${Math.round(n)} %`;
export const metros = (n: number) => `${Math.round(n)} m`;
export const coord = (n: number) => n.toFixed(5);
export const num = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(2);

/** "hace 5 min", "hace 2 h", "hace 3 d" */
export function hace(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'ahora';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} d`;
}

/** Distancia en metros entre dos puntos (Haversine) */
export function distancia(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const distTxt = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

/** Campus UAO (Cali): centro aproximado y radio */
export const UAO = { lat: 3.3533, lng: -76.5225, radio: 700 };
export const enUAO = (r: { latitud: number; longitud: number }) => distancia(UAO, { lat: r.latitud, lng: r.longitud }) <= UAO.radio;
