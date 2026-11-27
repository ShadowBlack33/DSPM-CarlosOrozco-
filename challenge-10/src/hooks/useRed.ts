import { Network, type ConnectionType } from '@capacitor/network';
import { useEffect, useState } from 'react';

/** Sensor de red: ¿hay internet? ¿es wifi o datos? */
export function useRed() {
  const [red, setRed] = useState<{ conectado: boolean; tipo: ConnectionType }>({ conectado: true, tipo: 'unknown' });

  useEffect(() => {
    let quitar: (() => void) | undefined;
    Network.getStatus().then((s) => setRed({ conectado: s.connected, tipo: s.connectionType })).catch(() => {});
    Network.addListener('networkStatusChange', (s) => setRed({ conectado: s.connected, tipo: s.connectionType }))
      .then((l) => (quitar = () => l.remove()));
    return () => quitar?.();
  }, []);

  return { ...red, esWifi: red.tipo === 'wifi' };
}
