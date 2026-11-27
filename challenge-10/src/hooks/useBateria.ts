import { Device } from '@capacitor/device';
import { useEffect, useState } from 'react';

/** Sensor de batería: nivel (0-1) y si está cargando. Se revisa cada 30 s */
export function useBateria() {
  const [bateria, setBateria] = useState<{ nivel: number | null; cargando: boolean }>({ nivel: null, cargando: false });

  useEffect(() => {
    const leer = () =>
      Device.getBatteryInfo()
        .then((b) => setBateria({ nivel: b.batteryLevel ?? null, cargando: !!b.isCharging }))
        .catch(() => {});
    leer();
    const id = setInterval(leer, 30000);
    return () => clearInterval(id);
  }, []);

  return bateria;
}
