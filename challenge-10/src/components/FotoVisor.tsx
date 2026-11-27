import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonSpinner, IonTitle, IonToolbar } from '@ionic/react';
import { close } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { coords, hora } from '../helpers/formato';
import { leerFoto } from '../services/almacenamiento';
import type { Foto } from '../types';

/** Muestra una foto guardada (con su marca de agua) leyéndola desde Filesystem */
export default function FotoVisor({ foto, onCerrar }: { foto: Foto | null; onCerrar: () => void }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    setSrc(null);
    if (foto) leerFoto(foto.archivo).then(setSrc).catch(() => setSrc(''));
  }, [foto]);

  return (
    <IonModal isOpen={!!foto} onDidDismiss={onCerrar} className="foto-visor">
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>{foto ? `Foto · ${hora(foto.t)}` : ''}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onCerrar} aria-label="Cerrar">
              <IonIcon icon={close} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {src === null ? (
          <div className="centro"><IonSpinner /></div>
        ) : src ? (
          <img src={src} alt="Foto con ubicación" className="foto-visor__img" />
        ) : (
          <p className="muted">No se encontró el archivo de la foto.</p>
        )}
        {foto && (
          <p className="foto-visor__meta">
            <span className="mono">{coords(foto.lat, foto.lng)}</span>
            {foto.direccion && <span>{foto.direccion}</span>}
          </p>
        )}
      </IonContent>
    </IonModal>
  );
}
