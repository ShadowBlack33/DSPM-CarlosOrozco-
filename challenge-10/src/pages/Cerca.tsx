import { IonButton, IonContent, IonHeader, IonIcon, IonPage, IonSpinner, IonTitle, IonToolbar } from '@ionic/react';
import L from 'leaflet';
import { navigateOutline, refresh } from 'ionicons/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import Mapa from '../components/Mapa';
import { distancia } from '../helpers/formato';
import { useTracking } from '../hooks/useTracking';
import { CATEGORIAS, lugaresCerca, type CategoriaId } from '../services/lugares';
import type { Lugar } from '../types';

const icono = (n: number, activo: boolean) =>
  L.divIcon({ className: `pin-lugar ${activo ? 'is-activo' : ''}`, html: `<span>${n}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] });

export default function Cerca() {
  const { posicion, red } = useTracking();
  const [categoria, setCategoria] = useState<CategoriaId>('comida');
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [activo, setActivo] = useState<string | null>(null);
  const control = useRef<AbortController | null>(null);
  const tienePos = !!posicion;

  const buscar = useCallback(async () => {
    if (!posicion) return;
    control.current?.abort();
    const c = new AbortController();
    control.current = c;
    setCargando(true);
    setError('');
    try {
      setLugares(await lugaresCerca(posicion.lat, posicion.lng, categoria, 800, c.signal));
    } catch (e) {
      if (!c.signal.aborted) setError((e as Error).message);
    } finally {
      if (!c.signal.aborted) setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoria, tienePos]);

  useEffect(() => {
    if (tienePos && red.conectado) buscar();
    return () => control.current?.abort();
  }, [buscar, tienePos, red.conectado]);

  const abrirRuta = (l: Lugar) =>
    window.open(`https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${posicion?.lat},${posicion?.lng};${l.lat},${l.lng}`, '_blank');

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="barra">
          <IonTitle>Cerca de ti</IonTitle>
        </IonToolbar>
        <IonToolbar className="barra">
          <div className="chips">
            {CATEGORIAS.map((c) => (
              <button key={c.id} type="button" className={`chip ${categoria === c.id ? 'is-active' : ''}`} onClick={() => setCategoria(c.id)}>
                {c.nombre}
              </button>
            ))}
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="mapa-cerca">
          <Mapa
            posicion={posicion}
            seguir={lugares.length === 0}
            encuadrar={lugares.length > 0}
            incluir={posicion ? [posicion, ...lugares] : lugares}
          >
            {lugares.map((l, i) => (
              <Marker key={l.id} position={[l.lat, l.lng]} icon={icono(i + 1, activo === l.id)} eventHandlers={{ click: () => setActivo(l.id) }}>
                <Tooltip direction="top" offset={[0, -12]}>{l.nombre}</Tooltip>
              </Marker>
            ))}
          </Mapa>
        </div>

        <div className="lista-cerca">
          <div className="lista-cerca__cabecera">
            <p>{cargando ? 'Buscando…' : `${lugares.length} lugares a menos de 800 m`}</p>
            <IonButton fill="clear" size="small" onClick={buscar} disabled={!posicion || cargando}>
              <IonIcon slot="start" icon={refresh} />
              Buscar aquí
            </IonButton>
          </div>

          {!red.conectado ? (
            <p className="vacio">📡 Sin conexión. Los lugares cercanos necesitan internet.</p>
          ) : !posicion ? (
            <p className="vacio">Esperando la ubicación del GPS…</p>
          ) : cargando && lugares.length === 0 ? (
            <div className="centro"><IonSpinner /></div>
          ) : error ? (
            <p className="vacio">{error}</p>
          ) : lugares.length === 0 ? (
            <p className="vacio">No encontramos lugares de esta categoría cerca.</p>
          ) : (
            <ol className="lugares">
              {lugares.map((l, i) => (
                <li key={l.id} className={activo === l.id ? 'is-activo' : ''} onClick={() => setActivo(l.id)}>
                  <span className="lugares__n mono">{i + 1}</span>
                  <div className="lugares__info">
                    <strong>{l.nombre}</strong>
                    <small>{l.tipo}</small>
                  </div>
                  <span className="lugares__dist mono">{distancia(l.distancia)}</span>
                  <IonButton fill="clear" size="small" onClick={(e) => { e.stopPropagation(); abrirRuta(l); }} aria-label={`Cómo llegar a ${l.nombre}`}>
                    <IonIcon icon={navigateOutline} />
                  </IonButton>
                </li>
              ))}
            </ol>
          )}
          <p className="fuente">Datos: OpenStreetMap (Overpass API)</p>
        </div>
      </IonContent>
    </IonPage>
  );
}
