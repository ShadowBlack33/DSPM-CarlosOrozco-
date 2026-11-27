import { IonButton, IonContent, IonIcon, IonPage, IonToast, useIonAlert } from '@ionic/react';
import { camera, locate, pause, play, settingsOutline, square } from 'ionicons/icons';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Ajustes from '../components/Ajustes';
import FotoVisor from '../components/FotoVisor';
import Mapa from '../components/Mapa';
import Sensores from '../components/Sensores';
import { coords, distancia, duracion, hora } from '../helpers/formato';
import { useTracking } from '../hooks/useTracking';
import type { Foto } from '../types';

const ICONOS_AVISO: Record<string, string> = { inicio: '▶️', quieto: '⏸️', sinRed: '📡', rapido: '⚡', bateria: '🔋', fin: '✅', info: '•' };

export default function Ruta() {
  const t = useTracking();
  const [seguir, setSeguir] = useState(true);
  const [ajustes, setAjustes] = useState(false);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [toast, setToast] = useState('');
  const [alerta] = useIonAlert();

  const activo = t.estado !== 'detenido';

  // El botón de centrar se ubica justo encima del panel, según su alto real
  const panelRef = useRef<HTMLElement>(null);
  const [altoPanel, setAltoPanel] = useState(230);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setAltoPanel(el.offsetHeight));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const textoDireccion = () => {
    switch (t.estadoDireccion) {
      case 'ok':
        return t.direccion?.texto;
      case 'cargando':
        return 'Buscando dirección…';
      case 'sinRed':
        return 'Sin conexión: no se puede consultar la dirección';
      case 'sinWifi':
        return 'Conéctate a wifi para ver la dirección';
      case 'sinKey':
        return 'Agrega VITE_OPENCAGE_KEY en el .env';
      default:
        return t.errorDireccion || 'Dirección no disponible';
    }
  };

  const onFoto = async () => {
    const r = await t.fotografiar();
    if (r === 'sinPosicion') setToast('Espera a que el GPS encuentre tu ubicación');
    if (r === 'error') setToast('No se pudo guardar la foto');
    if (r === 'ok') setToast('📷 Foto guardada con la ubicación');
  };

  const confirmarDetener = () =>
    alerta({
      header: '¿Terminar recorrido?',
      message: `Se guardará en el archivo del día con ${distancia(t.distancia)} recorridos.`,
      buttons: [
        { text: 'Seguir', role: 'cancel' },
        { text: 'Terminar', handler: () => { t.detener(); setToast('✅ Recorrido guardado en el historial'); } },
      ],
    });

  return (
    <IonPage>
      <IonContent scrollY={false} className="pagina-mapa" style={{ '--alto-panel': `${altoPanel}px` } as CSSProperties}>
        <Mapa posicion={t.posicion} ruta={t.recorrido?.puntos} fotos={t.recorrido?.fotos} seguir={seguir} onFoto={setFoto} />

        <header className="flotante flotante--arriba">
          <div className="marca-mapa">
            <span className="marca-mapa__logo" aria-hidden />
            <span>Rastro</span>
          </div>
          <IonButton fill="clear" className="btn-redondo" onClick={() => setAjustes(true)} aria-label="Ajustes">
            <IonIcon icon={settingsOutline} />
          </IonButton>
        </header>
        <div className="flotante flotante--sensores">
          <Sensores />
        </div>

        <IonButton
          className={`btn-centrar ${seguir ? 'is-on' : ''}`}
          onClick={() => setSeguir((s) => !s)}
          aria-label={seguir ? 'Dejar de seguir mi ubicación' : 'Seguir mi ubicación'}
        >
          <IonIcon icon={locate} />
        </IonButton>

        <section className="panel" ref={panelRef}>
          <div className="direccion">
            <span className={`direccion__punto ${t.estadoDireccion === 'ok' ? 'is-ok' : ''}`} />
            <div>
              <p className="direccion__texto">{t.errorGps || textoDireccion()}</p>
              <p className="direccion__sub mono">
                {t.posicion ? coords(t.posicion.lat, t.posicion.lng) : '—'}
                {t.estadoDireccion === 'ok' && t.direccion?.barrio ? ` · ${t.direccion.barrio}` : ''}
                {t.estadoDireccion === 'ok' && t.direccion?.ciudad ? ` · ${t.direccion.ciudad}` : ''}
              </p>
            </div>
          </div>

          {activo && (
            <div className="metricas">
              <div><span className="mono">{duracion(t.tiempo)}</span><small>tiempo</small></div>
              <div><span className="mono">{distancia(t.distancia)}</span><small>distancia</small></div>
              <div><span className="mono">{Math.round(t.velocidad)}</span><small>km/h</small></div>
              <div><span className="mono">{t.recorrido?.fotos.length ?? 0}</span><small>fotos</small></div>
            </div>
          )}

          {t.estado === 'pausado' && (
            <p className="estado-pausa">
              {t.pausaAutomatica ? '⏸️ Pausado porque no te estás moviendo. Se reanuda solo al caminar.' : '⏸️ Recorrido en pausa'}
            </p>
          )}
          {t.estado === 'grabando' && t.quietoDesde && (
            <p className="estado-pausa">Quieto desde las {hora(t.quietoDesde)}</p>
          )}

          <div className="controles">
            {!activo ? (
              <IonButton expand="block" className="btn-principal" onClick={t.iniciar} disabled={!t.posicion}>
                <IonIcon slot="start" icon={play} />
                {t.posicion ? 'Iniciar recorrido' : 'Esperando GPS…'}
              </IonButton>
            ) : (
              <>
                <IonButton className="btn-secundario" onClick={t.estado === 'grabando' ? t.pausar : t.reanudar} aria-label={t.estado === 'grabando' ? 'Pausar' : 'Reanudar'}>
                  <IonIcon slot="icon-only" icon={t.estado === 'grabando' ? pause : play} />
                </IonButton>
                <IonButton expand="block" className="btn-principal btn-principal--foto" onClick={onFoto}>
                  <IonIcon slot="start" icon={camera} />
                  Foto con ubicación
                </IonButton>
                <IonButton className="btn-secundario btn-secundario--stop" onClick={confirmarDetener} aria-label="Terminar">
                  <IonIcon slot="icon-only" icon={square} />
                </IonButton>
              </>
            )}
          </div>

          {t.errorGps && (
            <IonButton fill="clear" size="small" onClick={t.reintentarGps}>Reintentar GPS</IonButton>
          )}

          {t.avisos.length > 0 && (
            <ul className="avisos">
              {t.avisos.slice(0, 3).map((a) => (
                <li key={a.id} className={`aviso aviso--${a.tipo}`}>
                  <span>{ICONOS_AVISO[a.tipo]}</span>
                  <span>{a.texto}</span>
                  <time className="mono">{hora(a.t)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Ajustes abierto={ajustes} onCerrar={() => setAjustes(false)} />
        <FotoVisor foto={foto} onCerrar={() => setFoto(null)} />
        <IonToast isOpen={!!toast} message={toast} duration={1800} onDidDismiss={() => setToast('')} position="top" />
      </IonContent>
    </IonPage>
  );
}
