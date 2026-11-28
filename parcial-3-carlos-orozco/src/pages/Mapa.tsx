import { IonContent, IonIcon, IonModal, IonPage, useIonRouter, useIonToast, useIonViewDidEnter } from '@ionic/react';
import { addOutline, refreshOutline } from 'ionicons/icons';
import { useCallback, useMemo, useState } from 'react';
import { CATEGORIAS, MIN_DESCRIPCION } from '../categorias';
import ExitoReporte from '../components/ExitoReporte';
import MapaCampus from '../components/MapaCampus';
import Marca from '../components/Marca';
import PanelReporte from '../components/PanelReporte';
import TabBar from '../components/TabBar';
import { nombreDe, useAuth } from '../context/AuthContext';
import { useCampus } from '../context/CampusContext';
import { useAcelerometro } from '../hooks/useAcelerometro';
import { mensajeError } from '../services/reportes';
import type { Categoria, Reporte } from '../types';

type Filtro = Categoria | 'Todos' | 'Míos';

export default function Mapa() {
  const { user } = useAuth();
  const c = useCampus();
  const { ubicacion, clima } = c;
  const accel = useAcelerometro();
  const [toast, cerrarToast] = useIonToast();
  const router = useIonRouter();

  // Al volver a esta pestaña Leaflet recalcula su tamaño (evita el mapa en blanco)
  useIonViewDidEnter(() => { window.dispatchEvent(new Event('resize')); });

  const [filtro, setFiltro] = useState<Filtro>('Todos');
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [exito, setExito] = useState<Reporte | null>(null);

  // Borrador del reporte (vive aquí para no perderse si se cierra el panel)
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const faltantes = useMemo(() => {
    const f: string[] = [];
    if (!ubicacion.posicion) f.push('ubicación');
    else if (!clima.clima) f.push(clima.cargando ? 'clima (consultando…)' : 'clima');
    if (!accel.muestra) f.push('movimiento');
    if (!categoria) f.push('categoría');
    if (descripcion.trim().length < MIN_DESCRIPCION) f.push('descripción');
    return f;
  }, [ubicacion.posicion, clima.clima, clima.cargando, accel.muestra, categoria, descripcion]);

  const guardarReporte = useCallback(async () => {
    const p = ubicacion.posicion;
    const cl = clima.clima;
    const m = accel.muestra;
    // Solo se guarda con TODOS los datos completos
    if (!user || !p || !cl || !m || !categoria || descripcion.trim().length < MIN_DESCRIPCION) return;
    setGuardando(true);
    setErrorGuardar(null);
    try {
      const creado = await c.guardar({
        user_id: user.id,
        categoria,
        descripcion: descripcion.trim(),
        latitud: p.lat,
        longitud: p.lng,
        accel_x: m.x,
        accel_y: m.y,
        accel_z: m.z,
        temperatura_c: cl.temperatura,
        humedad_pct: cl.humedad,
        elevacion_m: clima.elevacion,
      });
      await cerrarToast().catch(() => {});
      setPanelAbierto(false);
      setCategoria(null);
      setDescripcion('');
      accel.reiniciar();
      setFiltro('Todos');
      c.setNuevoId(creado.id);
      setTimeout(() => c.setNuevoId(null), 2500);
      c.setFoco({ lat: creado.latitud, lng: creado.longitud, zoom: 18, k: Date.now() });
      setExito(creado);
    } catch (e) {
      console.error(e);
      const msg = mensajeError(e);
      setErrorGuardar(msg);
      toast({ message: msg, color: 'danger', duration: 4000, position: 'top', buttons: [{ text: 'Reintentar', handler: () => { guardarReporte(); } }] });
    } finally {
      setGuardando(false);
    }
  }, [user, ubicacion.posicion, clima.clima, clima.elevacion, accel, categoria, descripcion, c, toast, cerrarToast]);

  const visibles = useMemo(() => {
    if (filtro === 'Todos') return c.reportes;
    if (filtro === 'Míos') return c.reportes.filter((r) => r.user_id === user?.id);
    return c.reportes.filter((r) => r.categoria === filtro);
  }, [c.reportes, filtro, user?.id]);
  const resueltos = useMemo(() => new Set(c.reportes.filter((r) => c.estadoDe(r.id).resuelto).map((r) => r.id)), [c.reportes, c.estadoDe]);
  const conteo = (f: Filtro) =>
    f === 'Todos' ? c.reportes.length : f === 'Míos' ? c.reportes.filter((r) => r.user_id === user?.id).length : c.reportes.filter((r) => r.categoria === f).length;

  const seleccionar = useCallback((r: Reporte, grupo: Reporte[]) => c.abrirDetalle(r, grupo, false), [c.abrirDetalle]); // eslint-disable-line react-hooks/exhaustive-deps
  const cerrarExito = useCallback(() => setExito(null), []);

  return (
    <IonPage>
      <IonContent scrollY={false}>
        <div className="vista">
          <MapaCampus
            reportes={visibles}
            resueltos={resueltos}
            posicion={ubicacion.posicion}
            onUbicar={c.ubicarme}
            ubicando={ubicacion.cargando}
            foco={c.foco}
            seleccionadoId={c.seleccionadoId}
            nuevoId={c.nuevoId}
            onSeleccionar={seleccionar}
          />

          {/* HUD superior */}
          <div className="hud-top">
            <div className="barra">
              <Marca chica>
                <small className={`vivo vivo--${c.vivo}`}>
                  <i />
                  {c.cargando ? 'Cargando reportes…' : c.vivo === 'en-vivo' ? 'En vivo' : c.vivo === 'conectando' ? 'Conectando…' : 'Sin tiempo real'}
                  {!c.cargando && <> · {c.reportes.length} reporte{c.reportes.length === 1 ? '' : 's'}</>}
                </small>
              </Marca>
              <button type="button" className="avatar" title="Perfil" onClick={() => router.push('/perfil', 'none', 'replace')}>
                {nombreDe(user).slice(0, 1).toUpperCase()}
              </button>
            </div>

            <div className="filtros" role="tablist" aria-label="Filtrar">
              {(['Todos', 'Míos'] as Filtro[]).map((f) => (
                <button key={f} type="button" role="tab" aria-selected={filtro === f} className={`chip ${filtro === f ? 'chip--on' : ''}`} onClick={() => setFiltro(f)}>
                  {f} <b>{conteo(f)}</b>
                </button>
              ))}
              {CATEGORIAS.map((cat) => (
                <button key={cat.id} type="button" role="tab" aria-selected={filtro === cat.id} className={`chip chip--${cat.clase} ${filtro === cat.id ? 'chip--on' : ''}`} onClick={() => setFiltro(cat.id)}>
                  <i /> {cat.id} <b>{conteo(cat.id)}</b>
                </button>
              ))}
            </div>

            {(ubicacion.posicion || ubicacion.error) && (
              <div className="pastilla">
                {ubicacion.posicion && (
                  clima.cargando ? <span className="pastilla__txt">Consultando clima…</span> :
                  clima.error ? <button type="button" className="pastilla__txt" onClick={clima.reintentar}>{clima.error} · Reintentar</button> :
                  <span className="pastilla__txt">
                    <b>{clima.clima ? `${clima.clima.temperatura.toFixed(1)}°C` : '—'}</b>
                    <i />{clima.clima ? `${Math.round(clima.clima.humedad)}% hum.` : '—'}
                    <i />{clima.elevacion != null ? `${Math.round(clima.elevacion)} m s.n.m.` : '—'}
                    <i /><small>±{ubicacion.posicion.precision} m</small>
                  </span>
                )}
                {ubicacion.error && (
                  <button type="button" className="pastilla__txt pastilla__err" onClick={c.ubicarme}>{ubicacion.error.mensaje} · Reintentar</button>
                )}
              </div>
            )}

            {c.error && (
              <div className="aviso aviso--error aviso--flota" role="alert">
                <span>{c.error}</span>
                <button type="button" className="aviso__btn" onClick={c.cargar}><IonIcon icon={refreshOutline} /> Reintentar</button>
              </div>
            )}
          </div>

          {/* HUD inferior */}
          <div className="hud-bottom">
            <button type="button" className="fab" onClick={() => { setErrorGuardar(null); setPanelAbierto(true); }}>
              <span className="fab__mas"><IonIcon icon={addOutline} /></span>
              <span>Reportar</span>
            </button>
          </div>

          <ExitoReporte r={exito} onCerrar={cerrarExito} onVer={(r) => { setExito(null); c.abrirDetalle(r, [r], false); }} />
        </div>

        {/* Panel para crear el reporte (3 pasos) */}
        <IonModal isOpen={panelAbierto} onDidDismiss={() => setPanelAbierto(false)} breakpoints={[0, 1]} initialBreakpoint={1} className="modal-sheet">
          <PanelReporte
            posicion={ubicacion.posicion}
            ubicando={ubicacion.cargando}
            errorUbicacion={ubicacion.error}
            onUbicar={c.ubicarme}
            clima={clima}
            accel={accel}
            categoria={categoria}
            onCategoria={setCategoria}
            descripcion={descripcion}
            onDescripcion={setDescripcion}
            faltantes={faltantes}
            guardando={guardando}
            errorGuardar={errorGuardar}
            onGuardar={guardarReporte}
            onCerrar={() => setPanelAbierto(false)}
          />
        </IonModal>
      </IonContent>
      <TabBar />
    </IonPage>
  );
}
