import { IonButton, IonIcon } from '@ionic/react';
import { gridOutline, refresh } from 'ionicons/icons';

interface Props {
  puntos: number;
  aciertos: number;
  total: number;
  mejorRacha: number;
  nuevoRecord: boolean;
  mejorPuntaje: number;
  onOtra: () => void;
  onMenu: () => void;
}

function veredicto(aciertos: number, total: number) {
  const r = aciertos / total;
  if (r === 1) return 'Perfecto. Hablas GIF con fluidez.';
  if (r >= 0.75) return 'Muy bien. Pocos GIFs se te escapan.';
  if (r >= 0.5) return 'Nada mal. Ya le vas cogiendo el tiro.';
  if (r > 0) return 'Hay que ver más GIFs.';
  return 'Los GIFs ganaron esta vez.';
}

export default function PantallaFin(p: Props) {
  return (
    <div className="fin">
      {p.nuevoRecord && <span className="fin__badge">Nuevo récord</span>}
      <p className="kicker">Partida terminada</p>
      <p className="fin__puntos mono">{p.puntos}</p>
      <p className="fin__label">puntos</p>
      <p className="fin__veredicto">{veredicto(p.aciertos, p.total)}</p>

      <div className="record">
        <div>
          <span className="record__valor">
            {p.aciertos}/{p.total}
          </span>
          <span className="record__label">aciertos</span>
        </div>
        <div>
          <span className="record__valor">{p.mejorRacha}</span>
          <span className="record__label">mejor racha</span>
        </div>
        <div>
          <span className="record__valor">{p.mejorPuntaje}</span>
          <span className="record__label">récord</span>
        </div>
      </div>

      <IonButton expand="block" className="btn-jugar" onClick={p.onOtra}>
        <IonIcon slot="start" icon={refresh} />
        Jugar otra vez
      </IonButton>
      <IonButton expand="block" fill="clear" onClick={p.onMenu}>
        <IonIcon slot="start" icon={gridOutline} />
        Cambiar categoría
      </IonButton>
    </div>
  );
}
