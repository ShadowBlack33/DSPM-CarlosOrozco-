import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { useCallback, useState } from 'react';
import type { Punto } from '../types';

export type ErrorUbicacion = { tipo: 'permiso' | 'fallo'; mensaje: string };

/** GPS bajo demanda: se lee cada vez que el usuario toca "Ubicarme" */
export function useUbicacion() {
  const [posicion, setPosicion] = useState<Punto | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<ErrorUbicacion | null>(null);

  const ubicar = useCallback(async (): Promise<Punto | null> => {
    setCargando(true);
    setError(null);
    try {
      if (Capacitor.isNativePlatform()) {
        let p = await Geolocation.checkPermissions();
        if (p.location !== 'granted') p = await Geolocation.requestPermissions({ permissions: ['location'] });
        if (p.location !== 'granted') throw Object.assign(new Error('denied'), { code: 1 });
      }
      const r = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      const punto: Punto = { lat: r.coords.latitude, lng: r.coords.longitude, precision: Math.round(r.coords.accuracy) };
      setPosicion(punto);
      return punto;
    } catch (e) {
      const code = (e as { code?: number })?.code;
      const msg = String((e as Error)?.message ?? e);
      const negado = code === 1 || /denied|permission|not authorized/i.test(msg);
      setError(
        negado
          ? { tipo: 'permiso', mensaje: 'Permiso de ubicación negado. Actívalo en los ajustes del navegador o del teléfono y reintenta.' }
          : { tipo: 'fallo', mensaje: 'No se pudo obtener tu ubicación. Verifica que el GPS esté encendido.' },
      );
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  return { posicion, cargando, error, ubicar };
}
