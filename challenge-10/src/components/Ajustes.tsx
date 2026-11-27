import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonModal, IonNote, IonRange, IonTitle, IonToggle, IonToolbar } from '@ionic/react';
import { close, notificationsOutline } from 'ionicons/icons';
import { useTracking } from '../hooks/useTracking';

/** Ajustes de las reglas inteligentes (se guardan en localStorage) */
export default function Ajustes({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { ajustes, cambiarAjuste, notificaciones } = useTracking();

  return (
    <IonModal isOpen={abierto} onDidDismiss={onCerrar} initialBreakpoint={0.85} breakpoints={[0, 0.85, 1]}>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>Ajustes</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onCerrar} aria-label="Cerrar">
              <IonIcon icon={close} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList inset>
          <IonListHeader>Sensores</IonListHeader>
          <IonItem>
            <IonToggle checked={ajustes.autoPausa} onIonChange={(e) => cambiarAjuste('autoPausa', e.detail.checked)}>
              <IonLabel>
                Pausa automática
                <p>Pausa cuando dejas de moverte y reanuda al detectar movimiento</p>
              </IonLabel>
            </IonToggle>
          </IonItem>
          <IonItem>
            <IonToggle checked={ajustes.soloWifi} onIonChange={(e) => cambiarAjuste('soloWifi', e.detail.checked)}>
              <IonLabel>
                Dirección solo con wifi
                <p>No consulta OpenCage con datos móviles</p>
              </IonLabel>
            </IonToggle>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>Avisos inteligentes</IonListHeader>
          <IonItem>
            <IonLabel>
              Avisar si estoy quieto
              <p>{ajustes.minutosQuieto} min sin moverme</p>
            </IonLabel>
          </IonItem>
          <IonItem lines="full">
            <IonRange min={1} max={15} step={1} snaps value={ajustes.minutosQuieto} onIonChange={(e) => cambiarAjuste('minutosQuieto', e.detail.value as number)} aria-label="Minutos quieto" />
          </IonItem>
          <IonItem>
            <IonLabel>
              Avisar si voy rápido
              <p>Más de {ajustes.velocidadRapida} km/h</p>
            </IonLabel>
          </IonItem>
          <IonItem lines="full">
            <IonRange min={10} max={120} step={5} value={ajustes.velocidadRapida} onIonChange={(e) => cambiarAjuste('velocidadRapida', e.detail.value as number)} aria-label="Velocidad" />
          </IonItem>
          <IonItem>
            <IonLabel>
              Detener con batería baja
              <p>Al {ajustes.bateriaMinima}% o menos (si no está cargando)</p>
            </IonLabel>
          </IonItem>
          <IonItem lines="none">
            <IonRange min={5} max={50} step={5} value={ajustes.bateriaMinima} onIonChange={(e) => cambiarAjuste('bateriaMinima', e.detail.value as number)} aria-label="Batería mínima" />
          </IonItem>
        </IonList>

        <IonList inset>
          <IonItem button={!notificaciones.permitidas} onClick={notificaciones.pedirPermiso} lines="none">
            <IonIcon icon={notificationsOutline} slot="start" />
            <IonLabel>Notificaciones</IonLabel>
            <IonNote slot="end">{notificaciones.permitidas ? 'Activadas' : 'Activar'}</IonNote>
          </IonItem>
        </IonList>
      </IonContent>
    </IonModal>
  );
}
