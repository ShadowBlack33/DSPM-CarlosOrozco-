import { IonContent, IonFooter, IonIcon, IonSpinner, IonTextarea } from '@ionic/react';
import {
  checkmarkCircle,
  closeOutline,
  locateOutline,
  phonePortraitOutline,
  pulseOutline,
  refreshOutline,
  sendOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { CATEGORIAS, MAX_DESCRIPCION } from '../categorias';
import { coord } from '../format';
import type { useAcelerometro } from '../hooks/useAcelerometro';
import type { useClima } from '../hooks/useClima';
import type { ErrorUbicacion } from '../hooks/useUbicacion';
import type { Categoria, Punto } from '../types';
import ClimaPunto from './ClimaPunto';
import LecturaAccel from './LecturaAccel';

interface Props {
  posicion: Punto | null;
  ubicando: boolean;
  errorUbicacion: ErrorUbicacion | null;
  onUbicar: () => void;
  clima: ReturnType<typeof useClima>;
  accel: ReturnType<typeof useAcelerometro>;
  categoria: Categoria | null;
  onCategoria: (c: Categoria) => void;
  descripcion: string;
  onDescripcion: (d: string) => void;
  faltantes: string[];
  guardando: boolean;
  errorGuardar: string | null;
  onGuardar: () => void;
  onCerrar: () => void;
}

function Paso({ n, titulo, hecho, activo, children }: { n: number; titulo: string; hecho: boolean; activo: boolean; children: ReactNode }) {
  return (
    <section className={`paso ${hecho ? 'paso--hecho' : ''} ${activo ? 'paso--activo' : ''}`}>
      <header className="paso__head">
        <span className="paso__n">{hecho ? <IonIcon icon={checkmarkCircle} /> : n}</span>
        <h3>{titulo}</h3>
        <span className="paso__estado">{hecho ? 'Listo' : 'Pendiente'}</span>
      </header>
      <div className="paso__body">{children}</div>
    </section>
  );
}

export default function PanelReporte(p: Props) {
  const { posicion, clima, accel } = p;
  const ubicacionLista = Boolean(posicion && p.clima.clima);
  const movimientoListo = Boolean(accel.muestra);
  const hallazgoListo = Boolean(p.categoria && p.descripcion.trim().length >= 5);
  const segundos = Math.max(0, 3 * (1 - accel.progreso)).toFixed(1);
  const R = 26;
  const C = 2 * Math.PI * R;

  return (
    <>
      <IonContent className="sheet">
        <div className="sheet__top">
          <div>
            <span className="eyebrow">Reporte en 3 pasos</span>
            <h2>Marca un punto del campus</h2>
          </div>
          <button type="button" className="icon-btn icon-btn--claro" onClick={p.onCerrar} aria-label="Cerrar">
            <IonIcon icon={closeOutline} />
          </button>
        </div>

        <ol className="progreso" aria-label="Progreso del reporte">
          {[ubicacionLista, movimientoListo, hallazgoListo].map((ok, i) => (
            <li key={i} className={ok ? 'ok' : ''} />
          ))}
        </ol>

        {/* Paso 1 · Ubicación + clima */}
        <Paso n={1} titulo="Capturar la ubicación" hecho={ubicacionLista} activo={!ubicacionLista}>
          {posicion ? (
            <>
              <div className="coords">
                <span><small>LAT</small>{coord(posicion.lat)}</span>
                <span><small>LNG</small>{coord(posicion.lng)}</span>
                <span><small>±</small>{posicion.precision} m</span>
              </div>
              <ClimaPunto {...clima} onReintentar={clima.reintentar} compacto />
              <button type="button" className="btn btn--sutil" onClick={p.onUbicar} disabled={p.ubicando}>
                {p.ubicando ? <IonSpinner name="dots" /> : <><IonIcon icon={refreshOutline} /> Volver a ubicarme</>}
              </button>
            </>
          ) : (
            <>
              <p className="ayuda">Usamos las coordenadas de <b>Ubicarme</b> y consultamos el clima de ese punto.</p>
              <button type="button" className="btn btn--oscuro" onClick={p.onUbicar} disabled={p.ubicando}>
                {p.ubicando ? <IonSpinner name="dots" /> : <><IonIcon icon={locateOutline} /> Ubicarme</>}
              </button>
            </>
          )}
          {p.errorUbicacion && (
            <div className="aviso aviso--error" role="alert">
              <span>{p.errorUbicacion.mensaje}</span>
              <button type="button" className="aviso__btn" onClick={p.onUbicar}>
                <IonIcon icon={refreshOutline} /> Reintentar
              </button>
            </div>
          )}
        </Paso>

        {/* Paso 2 · Acelerómetro */}
        <Paso n={2} titulo="Medir el movimiento" hecho={movimientoListo} activo={ubicacionLista && !movimientoListo}>
          <div className="medidor">
            <div className={`anillo ${accel.estado === 'midiendo' ? 'anillo--on' : ''}`}>
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r={R} className="anillo__pista" />
                <circle
                  cx="32" cy="32" r={R} className="anillo__arco"
                  strokeDasharray={C}
                  strokeDashoffset={accel.estado === 'listo' ? 0 : C * (1 - accel.progreso)}
                />
              </svg>
              <span className="anillo__txt">
                {accel.estado === 'midiendo' ? `${segundos}s` : accel.estado === 'listo' ? <IonIcon icon={checkmarkCircle} /> : <IonIcon icon={phonePortraitOutline} />}
              </span>
            </div>
            <LecturaAccel m={accel.enVivo} vivo={accel.estado === 'midiendo'} />
          </div>
          {accel.estado === 'midiendo' && <p className="ayuda ayuda--vivo">Mueve el teléfono… escuchando el acelerómetro.</p>}
          {accel.estado === 'listo' && <p className="ayuda">Última muestra guardada (m/s²). La escucha se detuvo.</p>}
          {accel.estado === 'sin-datos' && (
            <div className="aviso aviso--error" role="alert">
              <span>No llegaron datos del sensor. Prueba desde un celular (en un PC no hay acelerómetro).</span>
            </div>
          )}
          {accel.estado === 'negado' && (
            <div className="aviso aviso--error" role="alert">
              <span>Se negó el permiso de movimiento. Permítelo en Safari para continuar.</span>
            </div>
          )}
          <button type="button" className={`btn ${movimientoListo ? 'btn--sutil' : 'btn--oscuro'}`} onClick={accel.capturar} disabled={accel.estado === 'midiendo'}>
            <IonIcon icon={pulseOutline} />
            {accel.estado === 'midiendo' ? 'Midiendo…' : movimientoListo ? 'Capturar de nuevo' : 'Capturar movimiento'}
          </button>
        </Paso>

        {/* Paso 3 · Categoría + descripción */}
        <Paso n={3} titulo="Describir el hallazgo" hecho={hallazgoListo} activo={movimientoListo && !hallazgoListo}>
          <div className="cats" role="radiogroup" aria-label="Categoría">
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={p.categoria === c.id}
                className={`cat cat--${c.clase} ${p.categoria === c.id ? 'cat--on' : ''}`}
                onClick={() => p.onCategoria(c.id)}
              >
                <span className="cat__ico"><IonIcon icon={c.icono} /></span>
                <strong>{c.id}</strong>
                <small>{c.ejemplo}</small>
              </button>
            ))}
          </div>
          <div className="campo">
            <IonTextarea
              aria-label="Descripción"
              placeholder="Ej.: El sendero junto al lago está bloqueado por una rama grande."
              value={p.descripcion}
              maxlength={MAX_DESCRIPCION}
              autoGrow
              rows={3}
              counter
              onIonInput={(e) => p.onDescripcion(e.detail.value ?? '')}
            />
          </div>
        </Paso>
        <div style={{ height: 8 }} />
      </IonContent>

      <IonFooter className="sheet__foot">
        {p.errorGuardar && (
          <div className="aviso aviso--error" role="alert">
            <span>{p.errorGuardar}</span>
            <button type="button" className="aviso__btn" onClick={p.onGuardar}>
              <IonIcon icon={refreshOutline} /> Reintentar
            </button>
          </div>
        )}
        <p className="faltan">
          {p.faltantes.length ? <>Pendiente: {p.faltantes.join(' · ')}</> : 'Todo listo para enviar'}
        </p>
        <button type="button" className="btn btn--lima btn--grande" disabled={p.faltantes.length > 0 || p.guardando} onClick={p.onGuardar}>
          {p.guardando ? <IonSpinner name="dots" /> : <><IonIcon icon={sendOutline} /> Enviar reporte</>}
        </button>
      </IonFooter>
    </>
  );
}
