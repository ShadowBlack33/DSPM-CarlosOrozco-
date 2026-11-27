import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useCallback, useState } from 'react';

let contador = 1;

/** Notificaciones locales. En el navegador usa la Notification API */
export function useNotificaciones() {
  const [permitidas, setPermitidas] = useState<boolean>(
    Capacitor.isNativePlatform() ? false : typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );

  const pedirPermiso = useCallback(async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const r = await LocalNotifications.requestPermissions();
        setPermitidas(r.display === 'granted');
      } else if (typeof Notification !== 'undefined') {
        setPermitidas((await Notification.requestPermission()) === 'granted');
      }
    } catch {
      setPermitidas(false);
    }
  }, []);

  const notificar = useCallback(
    async (titulo: string, cuerpo: string) => {
      if (!permitidas) return;
      try {
        if (Capacitor.isNativePlatform()) {
          await LocalNotifications.schedule({ notifications: [{ id: contador++, title: titulo, body: cuerpo }] });
        } else {
          const reg = await navigator.serviceWorker?.getRegistration?.();
          if (reg) await reg.showNotification(titulo, { body: cuerpo, icon: '/favicon.svg' });
          else new Notification(titulo, { body: cuerpo, icon: '/favicon.svg' });
        }
      } catch {
        /* sin soporte */
      }
    },
    [permitidas],
  );

  return { permitidas, pedirPermiso, notificar };
}
