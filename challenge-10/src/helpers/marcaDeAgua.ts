import { coords } from './formato';

interface Datos {
  lat: number;
  lng: number;
  direccion: string | null;
  t: number;
}

/**
 * Dibuja la foto en un canvas y le pone abajo una franja con la ubicación,
 * la dirección y la fecha. Devuelve el JPG en base64 (sin el prefijo data:).
 */
export async function ponerMarcaDeAgua(dataUrl: string, d: Datos): Promise<string> {
  const img = await new Promise<HTMLImageElement>((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = mal;
    i.src = dataUrl;
  });

  // Se limita a 1600 px de ancho para no guardar archivos gigantes
  const escala = Math.min(1, 1600 / img.width);
  const w = Math.round(img.width * escala);
  const h = Math.round(img.height * escala);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const base = Math.max(14, Math.round(w / 38));
  const lineas = [
    `📍 ${coords(d.lat, d.lng)}`,
    d.direccion ?? 'Dirección no disponible (sin conexión)',
    new Date(d.t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }),
  ];
  const alto = base * 1.5 * lineas.length + base;

  const grad = ctx.createLinearGradient(0, h - alto - base * 2, 0, h);
  grad.addColorStop(0, 'rgba(18, 38, 28, 0)');
  grad.addColorStop(0.35, 'rgba(18, 38, 28, 0.78)');
  grad.addColorStop(1, 'rgba(18, 38, 28, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, h - alto - base * 2, w, alto + base * 2);

  ctx.fillStyle = '#FF6B2C';
  ctx.fillRect(base, h - alto, Math.max(4, base / 4), alto - base * 0.6);

  ctx.textBaseline = 'top';
  lineas.forEach((texto, i) => {
    ctx.font = `${i === 0 ? 600 : 400} ${i === 0 ? base * 1.05 : base * 0.9}px Sora, system-ui, sans-serif`;
    ctx.fillStyle = i === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.85)';
    ctx.fillText(texto, base * 1.8, h - alto + i * base * 1.5, w - base * 3);
  });

  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}
