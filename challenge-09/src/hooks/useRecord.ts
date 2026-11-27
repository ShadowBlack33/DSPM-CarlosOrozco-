import { useCallback, useState } from 'react';

const CLAVE = 'gifscout:record';

export interface Record {
  mejorPuntaje: number;
  mejorRacha: number;
  partidas: number;
}

const VACIO: Record = { mejorPuntaje: 0, mejorRacha: 0, partidas: 0 };

function leer(): Record {
  try {
    return { ...VACIO, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') };
  } catch {
    return VACIO;
  }
}

/** Récords del jugador guardados en localStorage */
export function useRecord() {
  const [record, setRecord] = useState<Record>(leer);

  /** Registra una partida terminada. Devuelve true si fue nuevo récord de puntaje */
  const registrar = useCallback((puntaje: number, racha: number) => {
    const actual = leer();
    const nuevo: Record = {
      mejorPuntaje: Math.max(actual.mejorPuntaje, puntaje),
      mejorRacha: Math.max(actual.mejorRacha, racha),
      partidas: actual.partidas + 1,
    };
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevo));
    } catch {
      /* sin almacenamiento */
    }
    setRecord(nuevo);
    return puntaje > actual.mejorPuntaje;
  }, []);

  return { record, registrar };
}
