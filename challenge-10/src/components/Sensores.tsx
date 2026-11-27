import { IonIcon } from '@ionic/react';
import {
  batteryChargingOutline, batteryDeadOutline, batteryFullOutline, batteryHalfOutline,
  cellularOutline, cloudOfflineOutline, locateOutline, pauseCircleOutline, walkOutline, wifiOutline,
} from 'ionicons/icons';
import { useTracking } from '../hooks/useTracking';

/** Fila con el estado de cada sensor: GPS, red, movimiento y batería */
export default function Sensores() {
  const { posicion, errorGps, red, movimiento, bateria } = useTracking();

  const nivel = bateria.nivel != null ? Math.round(bateria.nivel * 100) : null;
  const iconoBateria = bateria.cargando
    ? batteryChargingOutline
    : nivel == null || nivel > 60
      ? batteryFullOutline
      : nivel > 20
        ? batteryHalfOutline
        : batteryDeadOutline;

  return (
    <div className="sensores">
      <span className={`sensor ${errorGps ? 'is-mal' : posicion ? 'is-ok' : ''}`} title="GPS">
        <IonIcon icon={locateOutline} />
        {errorGps ? 'Sin GPS' : posicion ? `±${posicion.precision} m` : 'Buscando…'}
      </span>
      <span className={`sensor ${red.conectado ? 'is-ok' : 'is-mal'}`} title="Red">
        <IonIcon icon={!red.conectado ? cloudOfflineOutline : red.esWifi ? wifiOutline : cellularOutline} />
        {!red.conectado ? 'Sin red' : red.esWifi ? 'Wifi' : red.tipo === 'cellular' ? 'Datos' : 'En línea'}
      </span>
      <span className={`sensor ${movimiento.enMovimiento ? 'is-ok' : ''}`} title="Acelerómetro">
        <IonIcon icon={movimiento.enMovimiento ? walkOutline : pauseCircleOutline} />
        {!movimiento.soportado ? 'Sin acelerómetro' : movimiento.enMovimiento ? 'En movimiento' : 'Quieto'}
      </span>
      <span className={`sensor ${nivel != null && nivel <= 20 && !bateria.cargando ? 'is-mal' : ''}`} title="Batería">
        <IonIcon icon={iconoBateria} />
        {nivel != null ? `${nivel}%` : '—'}
      </span>
    </div>
  );
}
