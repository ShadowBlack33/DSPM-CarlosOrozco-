import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonPage, IonRefresher, IonRefresherContent,
  IonTitle, IonToolbar, useIonAlert, useIonViewWillEnter,
} from '@ionic/react';
import { chevronBack, chevronForward, close, documentTextOutline, trashOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import FotoVisor from '../components/FotoVisor';
import Mapa from '../components/Mapa';
import { diaLargo, distancia, duracion, fechaDia, hora } from '../helpers/formato';
import { useTracking } from '../hooks/useTracking';
import { borrarRecorrido, diasGuardados, leerDia } from '../services/almacenamiento';
import type { Foto, Recorrido } from '../types';

/** Historial: lee el archivo JSON del día elegido y muestra sus recorridos */
export default function Historial() {
  const { ultimoGuardado } = useTracking();
  const [dias, setDias] = useState<string[]>([]);
  const [dia, setDia] = useState(fechaDia());
  const [recorridos, setRecorridos] = useState<Recorrido[]>([]);
  const [abierto, setAbierto] = useState<Recorrido | null>(null);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [verJson, setVerJson] = useState(false);
  const [alerta] = useIonAlert();

  const cargar = useCallback(async (d: string) => {
    const lista = await leerDia(d);
    setRecorridos(lista.sort((a, b) => b.inicio - a.inicio));
    const ds = await diasGuardados();
    setDias(ds.includes(fechaDia()) ? ds : [fechaDia(), ...ds]);
  }, []);

  useIonViewWillEnter(() => { cargar(dia); });
  useEffect(() => { cargar(dia); }, [dia, cargar, ultimoGuardado]);

  const idx = dias.indexOf(dia);
  const totalDia = recorridos.reduce((s, r) => s + r.distancia, 0);
  const tiempoDia = recorridos.reduce((s, r) => s + (r.fin - r.inicio), 0);

  const eliminar = (r: Recorrido) =>
    alerta({
      header: 'Eliminar recorrido',
      message: 'Se borra del archivo del día junto con sus fotos.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: async () => { await borrarRecorrido(r); setAbierto(null); cargar(dia); } },
      ],
    });

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="barra">
          <IonTitle>Historial</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setVerJson(true)} disabled={recorridos.length === 0} aria-label="Ver archivo JSON del día">
              <IonIcon icon={documentTextOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
        <IonToolbar className="barra">
          <div className="selector-dia">
            <IonButton fill="clear" disabled={idx >= dias.length - 1} onClick={() => setDia(dias[idx + 1])} aria-label="Día anterior">
              <IonIcon icon={chevronBack} />
            </IonButton>
            <div className="selector-dia__texto">
              <strong>{dia === fechaDia() ? 'Hoy' : diaLargo(dia)}</strong>
              <small className="mono">recorridos/{dia}.json</small>
            </div>
            <IonButton fill="clear" disabled={idx <= 0} onClick={() => setDia(dias[idx - 1])} aria-label="Día siguiente">
              <IonIcon icon={chevronForward} />
            </IonButton>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={async (e) => { await cargar(dia); e.detail.complete(); }}>
          <IonRefresherContent />
        </IonRefresher>

        {recorridos.length > 0 && (
          <div className="resumen-dia">
            <div><span className="mono">{recorridos.length}</span><small>recorridos</small></div>
            <div><span className="mono">{distancia(totalDia)}</span><small>en total</small></div>
            <div><span className="mono">{duracion(tiempoDia)}</span><small>tiempo</small></div>
          </div>
        )}

        {recorridos.length === 0 ? (
          <div className="vacio vacio--grande">
            <span className="vacio__icono">🗺️</span>
            <p>No hay recorridos guardados este día.</p>
            <small>Inicia uno desde la pestaña Ruta.</small>
          </div>
        ) : (
          <ul className="recorridos">
            {recorridos.map((r) => (
              <li key={r.id}>
                <button type="button" className="recorrido" onClick={() => setAbierto(r)}>
                  <div className="recorrido__mapa">
                    <Mapa ruta={r.puntos} encuadrar margen={10} />
                  </div>
                  <div className="recorrido__info">
                    <strong>{hora(r.inicio)} – {hora(r.fin)}</strong>
                    <span className="mono">{distancia(r.distancia)} · {duracion(r.fin - r.inicio)}</span>
                    <small>
                      {r.puntos.length} puntos · {r.fotos.length} fotos
                      {r.motivo !== 'manual' && <em> · {r.motivo}</em>}
                    </small>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </IonContent>

      <IonModal isOpen={!!abierto} onDidDismiss={() => setAbierto(null)}>
        <IonHeader className="ion-no-border">
          <IonToolbar>
            <IonTitle>{abierto && `${hora(abierto.inicio)} – ${hora(abierto.fin)}`}</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => setAbierto(null)} aria-label="Cerrar"><IonIcon icon={close} /></IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          {abierto && (
            <>
              <div className="detalle-mapa">
                <Mapa ruta={abierto.puntos} fotos={abierto.fotos} encuadrar onFoto={setFoto} />
              </div>
              <div className="ion-padding">
                <div className="resumen-dia">
                  <div><span className="mono">{distancia(abierto.distancia)}</span><small>distancia</small></div>
                  <div><span className="mono">{duracion(abierto.fin - abierto.inicio)}</span><small>duración</small></div>
                  <div><span className="mono">{abierto.puntos.length}</span><small>puntos GPS</small></div>
                </div>
                {abierto.fotos.length > 0 && (
                  <>
                    <p className="seccion">Fotos</p>
                    <div className="fotos">
                      {abierto.fotos.map((f) => (
                        <button key={f.id} type="button" className="fotos__item" onClick={() => setFoto(f)}>
                          📷 <span>{hora(f.t)}</span>
                          <small>{f.direccion ?? 'Sin dirección'}</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <IonButton expand="block" fill="outline" color="danger" className="ion-margin-top" onClick={() => eliminar(abierto)}>
                  <IonIcon slot="start" icon={trashOutline} />
                  Eliminar recorrido
                </IonButton>
              </div>
            </>
          )}
        </IonContent>
      </IonModal>

      <IonModal isOpen={verJson} onDidDismiss={() => setVerJson(false)}>
        <IonHeader className="ion-no-border">
          <IonToolbar>
            <IonTitle className="mono">{dia}.json</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => setVerJson(false)} aria-label="Cerrar"><IonIcon icon={close} /></IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <pre className="json">{JSON.stringify(recorridos, null, 2)}</pre>
        </IonContent>
      </IonModal>

      <FotoVisor foto={foto} onCerrar={() => setFoto(null)} />
    </IonPage>
  );
}
