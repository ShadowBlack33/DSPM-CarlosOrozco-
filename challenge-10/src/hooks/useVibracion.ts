import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const seguro = async (fn: () => Promise<void>) => {
  try {
    await fn();
  } catch {
    /* sin vibrador (PC o iPhone en Safari) */
  }
};

/** Actuador de vibración */
export const vibrar = {
  inicio: () => seguro(() => Haptics.vibrate({ duration: 500 })),
  toque: () => seguro(() => Haptics.impact({ style: ImpactStyle.Light })),
  aviso: () => seguro(() => Haptics.notification({ type: NotificationType.Warning })),
  exito: () => seguro(() => Haptics.notification({ type: NotificationType.Success })),
};
