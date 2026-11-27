import { useEffect, useRef, useState } from 'react';
import { distanciaEntre } from '../helpers/geo';
import { direccionDe, OPENCAGE_KEY, type Direccion } from '../services/opencage';
import type { Punto } from '../types';

/**
 * Dirección actual con OpenCage. Solo consulta si hay internet
 * (y, si `soloWifi` está activo, solo con wifi) y si te moviste más de 60 m
 * desde la última consulta, para cuidar el límite gratuito de la API.
 */
export function useDireccion(posicion: Punto | null, conectado: boolean, permitido: boolean) {
  const [direccion, setDireccion] = useState<Direccion | null>(null);
  const [estado, setEstado] = useState<'ok' | 'cargando' | 'sinRed' | 'sinWifi' | 'sinKey' | 'error'>('cargando');
  const [error, setError] = useState('');
  const ultima = useRef<Punto | null>(null);

  useEffect(() => {
    if (!OPENCAGE_KEY) return setEstado('sinKey');
    if (!posicion) return;
    if (!conectado) return setEstado('sinRed');
    if (!permitido) return setEstado('sinWifi');
    if (ultima.current && distanciaEntre(ultima.current, posicion) < 60 && direccion) return setEstado('ok');

    const control = new AbortController();
    setEstado('cargando');
    direccionDe(posicion.lat, posicion.lng, control.signal)
      .then((d) => {
        ultima.current = posicion;
        setDireccion(d);
        setEstado('ok');
      })
      .catch((e) => {
        if (control.signal.aborted) return;
        setError((e as Error).message);
        setEstado('error');
      });
    return () => control.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posicion?.lat, posicion?.lng, conectado, permitido]);

  return { direccion, estado, error };
}
