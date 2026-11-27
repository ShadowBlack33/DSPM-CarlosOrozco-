import { Motion } from '@capacitor/motion';
import { useEffect, useRef, useState } from 'react';

/**
 * Sensor de movimiento (acelerómetro). Mide cuánto varía la aceleración en una
 * ventana de ~2 s: si varía poco, el celular está quieto.
 * `soportado` es false si el dispositivo no entrega datos (p. ej. en un PC).
 */
export function useMovimiento(umbral = 0.6) {
  const [enMovimiento, setEnMovimiento] = useState(false);
  const [soportado, setSoportado] = useState(false);
  const muestras = useRef<number[]>([]);

  useEffect(() => {
    let quitar: (() => void) | undefined;
    let intervalo: ReturnType<typeof setInterval>;

    Motion.addListener('accel', (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null) return;
      setSoportado(true);
      muestras.current.push(Math.sqrt(a.x ** 2 + a.y ** 2 + a.z ** 2));
      if (muestras.current.length > 60) muestras.current.shift();
    }).then((l) => (quitar = () => l.remove())).catch(() => {});

    intervalo = setInterval(() => {
      const m = muestras.current;
      if (m.length < 10) return;
      const media = m.reduce((s, v) => s + v, 0) / m.length;
      const desviacion = Math.sqrt(m.reduce((s, v) => s + (v - media) ** 2, 0) / m.length);
      setEnMovimiento(desviacion > umbral);
    }, 1000);

    return () => {
      quitar?.();
      clearInterval(intervalo);
    };
  }, [umbral]);

  return { enMovimiento, soportado };
}

/** En iOS (Safari) hay que pedir permiso al sensor de movimiento desde un toque del usuario */
export async function pedirPermisoMovimiento() {
  const DME = (window as any).DeviceMotionEvent;
  if (DME?.requestPermission) {
    try {
      await DME.requestPermission();
    } catch {
      /* el usuario lo negó */
    }
  }
}
