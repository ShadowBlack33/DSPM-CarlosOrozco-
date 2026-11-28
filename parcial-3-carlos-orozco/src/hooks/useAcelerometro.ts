import { Motion } from '@capacitor/motion';
import type { PluginListenerHandle } from '@capacitor/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Muestra } from '../types';

export type EstadoAccel = 'inactivo' | 'midiendo' | 'listo' | 'sin-datos' | 'negado';

const DURACION_MS = 3000;
const redondear = (n: number) => Math.round(n * 1000) / 1000;

/** En iOS (Safari) el permiso del sensor se pide dentro del toque del usuario */
function pedirPermisoIOS(): Promise<boolean> {
  const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
  if (!DME?.requestPermission) return Promise.resolve(true);
  return DME.requestPermission().then((r) => r === 'granted').catch(() => false);
}

/**
 * Captura de movimiento: escucha el acelerómetro durante 3 s mostrando x, y, z
 * en vivo, guarda la última muestra válida y al terminar quita el listener.
 */
export function useAcelerometro() {
  const [estado, setEstado] = useState<EstadoAccel>('inactivo');
  const [enVivo, setEnVivo] = useState<Muestra | null>(null);
  const [muestra, setMuestra] = useState<Muestra | null>(null);
  const [progreso, setProgreso] = useState(0); // 0 → 1
  const handle = useRef<PluginListenerHandle | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const detener = useCallback(() => {
    handle.current?.remove();
    handle.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => detener, [detener]);

  const capturar = useCallback(() => {
    if (handle.current) return;
    // La promesa de permiso se crea aquí mismo, dentro del gesto del usuario (iOS)
    const permiso = pedirPermisoIOS();
    (async () => {
      // Si el permiso se niega igual se intenta escuchar: en Android no hace falta
      const negado = !(await permiso);
      let ultima: Muestra | null = null;
      let pintado = 0;
      setMuestra(null);
      setEnVivo(null);
      setProgreso(0);
      setEstado('midiendo');

      handle.current = await Motion.addListener('accel', (e) => {
        const a = e.accelerationIncludingGravity;
        if (!a || ![a.x, a.y, a.z].every((v) => typeof v === 'number' && Number.isFinite(v))) return;
        ultima = { x: redondear(a.x), y: redondear(a.y), z: redondear(a.z) };
        const ahora = performance.now();
        if (ahora - pintado > 60) {
          pintado = ahora;
          setEnVivo(ultima);
        }
      });

      const inicio = performance.now();
      timer.current = setInterval(() => {
        const p = Math.min(1, (performance.now() - inicio) / DURACION_MS);
        setProgreso(p);
        if (p >= 1) {
          detener();
          setEnVivo(ultima);
          setMuestra(ultima);
          setEstado(ultima ? 'listo' : negado ? 'negado' : 'sin-datos');
        }
      }, 50);
    })();
  }, [detener]);

  const reiniciar = useCallback(() => {
    detener();
    setEstado('inactivo');
    setEnVivo(null);
    setMuestra(null);
    setProgreso(0);
  }, [detener]);

  return { estado, enVivo, muestra, progreso, capturar, reiniciar };
}
