import { useCallback, useState } from 'react';

const CLAVE = 'rastro:ajustes';

export interface Ajustes {
  /** Consultar la dirección solo con wifi (ahorra datos) */
  soloWifi: boolean;
  /** Pausar y reanudar solo según el movimiento del celular */
  autoPausa: boolean;
  /** Minutos sin moverse para avisar (y auto-pausar) */
  minutosQuieto: number;
  /** Velocidad en km/h a partir de la cual avisa "vas rápido" */
  velocidadRapida: number;
  /** % de batería con el que se detiene el tracking */
  bateriaMinima: number;
}

export const AJUSTES_INICIALES: Ajustes = {
  soloWifi: false,
  autoPausa: true,
  minutosQuieto: 3,
  velocidadRapida: 30,
  bateriaMinima: 15,
};

export function useAjustes() {
  const [ajustes, setAjustes] = useState<Ajustes>(() => {
    try {
      return { ...AJUSTES_INICIALES, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') };
    } catch {
      return AJUSTES_INICIALES;
    }
  });

  const cambiar = useCallback(<K extends keyof Ajustes>(k: K, v: Ajustes[K]) => {
    setAjustes((a) => {
      const nuevo = { ...a, [k]: v };
      try {
        localStorage.setItem(CLAVE, JSON.stringify(nuevo));
      } catch {
        /* sin almacenamiento */
      }
      return nuevo;
    });
  }, []);

  return { ajustes, cambiar };
}
