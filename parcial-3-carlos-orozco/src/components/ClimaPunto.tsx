import { IonSpinner } from '@ionic/react';
import { IonIcon } from '@ionic/react';
import { refreshOutline, thermometerOutline, waterOutline, triangleOutline } from 'ionicons/icons';
import { grados, metros, pct } from '../format';
import type { Clima } from '../types';

interface Props {
  clima: Clima | null;
  elevacion: number | null;
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  compacto?: boolean;
}

/** Tres lecturas de Open-Meteo para el punto: temperatura, humedad y elevación */
export default function ClimaPunto({ clima, elevacion, cargando, error, onReintentar, compacto }: Props) {
  const celdas = [
    { icono: thermometerOutline, etiqueta: compacto ? 'Temp.' : 'Temperatura', valor: clima ? grados(clima.temperatura) : null },
    { icono: waterOutline, etiqueta: 'Humedad', valor: clima ? pct(clima.humedad) : null },
    { icono: triangleOutline, etiqueta: 'Elevación', valor: elevacion != null ? metros(elevacion) : null },
  ];
  return (
    <div className={`clima ${compacto ? 'clima--compacto' : ''}`}>
      <div className="clima__grid">
        {celdas.map((c) => (
          <div key={c.etiqueta} className="clima__celda">
            <span className="clima__etq"><IonIcon icon={c.icono} />{c.etiqueta}</span>
            {cargando ? (
              <span className="skeleton" />
            ) : (
              <strong className="clima__valor">{c.valor ?? '—'}</strong>
            )}
          </div>
        ))}
      </div>
      {cargando && (
        <p className="clima__nota"><IonSpinner name="dots" /> Consultando Open-Meteo…</p>
      )}
      {!cargando && error && (
        <div className="aviso aviso--error" role="alert">
          <span>{error}</span>
          <button type="button" className="aviso__btn" onClick={onReintentar}>
            <IonIcon icon={refreshOutline} /> Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
