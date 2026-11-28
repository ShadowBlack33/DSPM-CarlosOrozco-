import { IonContent, IonIcon, IonSpinner, IonTextarea, useIonAlert, useIonToast } from '@ionic/react';
import {
  calendarOutline,
  checkmarkOutline,
  chevronBackOutline,
  chevronForwardOutline,
  closeOutline,
  createOutline,
  mapOutline,
  navigateOutline,
  pulseOutline,
  thermometerOutline,
  trashOutline,
  triangleOutline,
  waterOutline,
} from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { CATEGORIAS, MAX_DESCRIPCION, MIN_DESCRIPCION, infoCategoria } from '../categorias';
import { coord, fecha, grados, hace, metros, num, pct } from '../format';
import { mensajeError } from '../services/reportes';
import type { CambiosReporte, Categoria, Reporte } from '../types';
import type { EstadoComunidad, Voto } from '../hooks/useVotos';
import { VOTOS_PARA_RESOLVER } from '../hooks/useVotos';

interface Props {
  r: Reporte;
  esMio: boolean;
  /** reportes del mismo punto (incluye a r); con más de uno se puede navegar entre ellos */
  hermanos: Reporte[];
  dir: 1 | -1;
  /** abierto desde la lista: muestra "Ver en el mapa" */
  desdeLista: boolean;
  onCambiar: (r: Reporte, dir: 1 | -1) => void;
  onCerrar: () => void;
  onVerEnMapa: (r: Reporte) => void;
  onEditar: (id: number, cambios: CambiosReporte) => Promise<Reporte>;
  onEliminar: (id: number) => Promise<void>;
  comunidad: EstadoComunidad;
  onVotar: (voto: Voto) => void;
}

export default function DetalleReporte(p: Props) {
  const { r, esMio, hermanos, dir } = p;
  const info = infoCategoria(r.categoria);
  const idx = hermanos.findIndex((h) => h.id === r.id);
  const varios = hermanos.length > 1 && idx >= 0;

  const [editando, setEditando] = useState(false);
  const [cat, setCat] = useState<Categoria>(r.categoria);
  const [desc, setDesc] = useState(r.descripcion);
  const [ocupado, setOcupado] = useState<'guardar' | 'eliminar' | null>(null);
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();

  // Al cambiar de reporte se sale del modo edición
  useEffect(() => {
    setEditando(false);
    setCat(r.categoria);
    setDesc(r.descripcion);
  }, [r.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const sinCambios = cat === r.categoria && desc.trim() === r.descripcion;
  const valido = desc.trim().length >= MIN_DESCRIPCION;

  const guardar = async () => {
    if (!valido || sinCambios) return;
    setOcupado('guardar');
    try {
      await p.onEditar(r.id, { categoria: cat, descripcion: desc.trim() });
      setEditando(false);
      toast({ message: 'Cambios guardados', duration: 2000, position: 'top', cssClass: 'toast-ok' });
    } catch (e) {
      toast({
        message: mensajeError(e), color: 'danger', duration: 4000, position: 'top',
        buttons: [{ text: 'Reintentar', handler: () => { guardar(); } }],
      });
    } finally {
      setOcupado(null);
    }
  };

  const eliminar = () =>
    alerta({
      header: '¿Eliminar este reporte?',
      message: 'Se borrará para todos y no se puede deshacer.',
      cssClass: 'alerta-gladys',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            (async () => {
              setOcupado('eliminar');
              try {
                await p.onEliminar(r.id);
                toast({ message: 'Reporte eliminado', duration: 2200, position: 'top', cssClass: 'toast-ok' });
              } catch (e) {
                toast({ message: mensajeError(e), color: 'danger', duration: 4000, position: 'top' });
              } finally {
                setOcupado(null);
              }
            })();
          },
        },
      ],
    });

  return (
    <IonContent className="sheet">
      <div className={`detalle detalle--${editando ? infoCategoria(cat).clase : info.clase}`}>
        {varios && !editando && (
          <div className="hermanos">
            <button type="button" className="icon-btn icon-btn--claro" disabled={idx === 0} onClick={() => p.onCambiar(hermanos[idx - 1], -1)} aria-label="Reporte anterior">
              <IonIcon icon={chevronBackOutline} />
            </button>
            <div className="hermanos__txt">
              <b>{idx + 1}</b> de <b>{hermanos.length}</b> reportes en este punto
              <div className="hermanos__dots">
                {hermanos.map((h, i) => (
                  <i key={h.id} className={i === idx ? 'on' : ''} style={{ ['--c' as string]: `var(--${infoCategoria(h.categoria).clase})` }} />
                ))}
              </div>
            </div>
            <button type="button" className="icon-btn icon-btn--claro" disabled={idx === hermanos.length - 1} onClick={() => p.onCambiar(hermanos[idx + 1], 1)} aria-label="Reporte siguiente">
              <IonIcon icon={chevronForwardOutline} />
            </button>
          </div>
        )}

        <div key={`${r.id}-${editando}`} className="detalle__cuerpo" style={{ ['--desde' as string]: varios && !editando ? `${dir * 24}px` : '0px' }}>
          <div className="sheet__top">
            {editando ? (
              <div>
                <span className="eyebrow">Editando reporte</span>
                <h2 className="sheet__h2-chico">Categoría y descripción</h2>
              </div>
            ) : (
              <span className={`badge badge--${info.clase}`}>
                <IonIcon icon={info.icono} /> {r.categoria}
              </span>
            )}
            <button type="button" className="icon-btn icon-btn--claro" onClick={editando ? () => setEditando(false) : p.onCerrar} aria-label={editando ? 'Cancelar edición' : 'Cerrar'}>
              <IonIcon icon={closeOutline} />
            </button>
          </div>

          {editando ? (
            <div className="editor">
              <div className="cats" role="radiogroup" aria-label="Categoría">
                {CATEGORIAS.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={cat === c.id}
                    className={`cat cat--${c.clase} ${cat === c.id ? 'cat--on' : ''}`} onClick={() => setCat(c.id)}>
                    <span className="cat__ico"><IonIcon icon={c.icono} /></span>
                    <strong>{c.id}</strong>
                    <small>{c.ejemplo}</small>
                  </button>
                ))}
              </div>
              <div className="campo">
                <IonTextarea aria-label="Descripción" value={desc} maxlength={MAX_DESCRIPCION} autoGrow rows={3} counter
                  onIonInput={(e) => setDesc(e.detail.value ?? '')} />
              </div>
              <p className="ayuda ayuda--chica">La ubicación, el clima y el acelerómetro son la medición original y no se editan.</p>
              <div className="acciones">
                <button type="button" className="btn btn--sutil" onClick={() => setEditando(false)}>Cancelar</button>
                <button type="button" className="btn btn--oscuro" disabled={!valido || sinCambios || ocupado != null} onClick={guardar}>
                  {ocupado === 'guardar' ? <IonSpinner name="dots" /> : <><IonIcon icon={checkmarkOutline} /> Guardar cambios</>}
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="detalle__desc">{r.descripcion}</p>
              <p className="detalle__meta">
                <IonIcon icon={calendarOutline} /> {fecha(r.created_at)} · {hace(r.created_at)}
                {r.updated_at && <span className="editado">Editado {hace(r.updated_at)}</span>}
                {esMio && <span className="mio">Tu reporte</span>}
              </p>

              <div className="stats">
                <div className="stat stat--grande">
                  <span><IonIcon icon={thermometerOutline} /> Temperatura</span>
                  <strong>{grados(r.temperatura_c)}</strong>
                </div>
                <div className="stat">
                  <span><IonIcon icon={waterOutline} /> Humedad</span>
                  <strong>{pct(r.humedad_pct)}</strong>
                </div>
                <div className="stat">
                  <span><IonIcon icon={triangleOutline} /> Elevación</span>
                  <strong>{r.elevacion_m != null ? metros(r.elevacion_m) : '—'}</strong>
                </div>
                <div className="stat">
                  <span><IonIcon icon={navigateOutline} /> Coordenadas</span>
                  <strong className="mono-sm">{coord(r.latitud)}<br />{coord(r.longitud)}</strong>
                </div>
                <div className="stat stat--ancha">
                  <span><IonIcon icon={pulseOutline} /> Acelerómetro (m/s²)</span>
                  <strong className="xyz">
                    <em>x</em>{num(r.accel_x)} <em>y</em>{num(r.accel_y)} <em>z</em>{num(r.accel_z)}
                  </strong>
                </div>
              </div>

              <div className={`comunidad ${p.comunidad.resuelto ? 'comunidad--resuelto' : ''}`}>
                {p.comunidad.resuelto ? (
                  <p className="comunidad__estado"><IonIcon icon={checkmarkOutline} /> Resuelto según la comunidad</p>
                ) : (
                  <p className="comunidad__estado">¿Sigue ahí? <small>Con {VOTOS_PARA_RESOLVER} “ya se arregló” {esMio ? '(o tu confirmación)' : '(o la del autor)'} pasa a resuelto</small></p>
                )}
                <div className="comunidad__votos">
                  <button type="button" className={p.comunidad.miVoto === 'sigue' ? 'on' : ''} onClick={() => p.onVotar('sigue')}>
                    Sigue ahí <b>{p.comunidad.sigue}</b>
                  </button>
                  <button type="button" className={`ok ${p.comunidad.miVoto === 'arreglado' ? 'on' : ''}`} onClick={() => p.onVotar('arreglado')}>
                    <IonIcon icon={checkmarkOutline} /> Ya se arregló <b>{p.comunidad.arreglado}</b>
                  </button>
                </div>
              </div>

              {(p.desdeLista || esMio) && (
                <div className="acciones">
                  {p.desdeLista && (
                    <button type="button" className="btn btn--sutil" onClick={() => p.onVerEnMapa(r)}>
                      <IonIcon icon={mapOutline} /> Ver en el mapa
                    </button>
                  )}
                  {esMio && (
                    <>
                      <button type="button" className="btn btn--sutil" onClick={() => setEditando(true)}>
                        <IonIcon icon={createOutline} /> Editar
                      </button>
                      <button type="button" className="btn btn--peligro" onClick={eliminar} disabled={ocupado != null}>
                        {ocupado === 'eliminar' ? <IonSpinner name="dots" /> : <><IonIcon icon={trashOutline} /> Eliminar</>}
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </IonContent>
  );
}
