import { Capacitor } from '@capacitor/core';
import { Geolocation, type Position } from '@capacitor/geolocation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Punto } from '../types';

const aPunto = (p: Position): Punto => ({
  lat: p.coords.latitude,
  lng: p.coords.longitude,
  t: p.timestamp || Date.now(),
  precision: Math.round(p.coords.accuracy),
  velocidad: p.coords.speed ?? null,
});

/**
 * Sensor GPS. Siempre mantiene la posición actual con watchPosition
 * (getCurrentPosition al iniciar para no esperar el primer evento).
 */
export function useUbicacion() {
  const [posicion, setPosicion] = useState<Punto | null>(null);
  const [error, setError] = useState('');
  const watchId = useRef<string | null>(null);

  const iniciar = useCallback(async () => {
    setError('');
    try {
      if (Capacitor.isNativePlatform()) {
        const p = await Geolocation.checkPermissions();
        if (p.location !== 'granted') {
          const r = await Geolocation.requestPermissions({ permissions: ['location'] });
          if (r.location !== 'granted') throw new Error('denied');
        }
      }
      const actual = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      setPosicion(aPunto(actual));

      if (watchId.current) await Geolocation.clearWatch({ id: watchId.current });
      watchId.current = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 3000 },
        (pos, err) => {
          if (err) return setError('Se perdió la señal del GPS');
          if (pos) {
            setError('');
            setPosicion(aPunto(pos));
          }
        },
      );
    } catch (e) {
      setError(/denied|permission/i.test(String((e as Error)?.message ?? e))
        ? 'Debes permitir el acceso a la ubicación'
        : 'No se pudo obtener la ubicación');
    }
  }, []);

  useEffect(() => {
    iniciar();
    return () => {
      if (watchId.current) Geolocation.clearWatch({ id: watchId.current });
    };
  }, [iniciar]);

  return { posicion, error, reintentar: iniciar };
}
