import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, IonSpinner, useIonRouter } from '@ionic/react';
import { addOutline, chevronForwardOutline, closeCircle, searchOutline, thermometerOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { CATEGORIAS, infoCategoria } from '../categorias';
import TabBar from '../components/TabBar';
import { useAuth } from '../context/AuthContext';
import { useCampus } from '../context/CampusContext';
import { distancia, distTxt, enUAO, grados, hace } from '../format';
import type { Categoria } from '../types';

type Filtro = Categoria | 'Todos' | 'Míos';
type Orden = 'recientes' | 'cercanos';

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function Reportes() {
  const { user } = useAuth();
  const c = useCampus();
  const router = useIonRouter();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('Todos');
  const [orden, setOrden] = useState<Orden>('recientes');
  const pos = c.ubicacion.posicion;

  const lista = useMemo(() => {
    const t = normalizar(q.trim());
    let rs = c.reportes.filter((r) =>
      filtro === 'Todos' ? true : filtro === 'Míos' ? r.user_id === user?.id : r.categoria === filtro,
    );
    if (t) rs = rs.filter((r) => normalizar(`${r.descripcion} ${r.categoria}`).includes(t));
    if (orden === 'cercanos' && pos) {
      rs = [...rs].sort((a, b) => distancia(pos, { lat: a.latitud, lng: a.longitud }) - distancia(pos, { lat: b.latitud, lng: b.longitud }));
    }
    return rs;
  }, [c.reportes, filtro, q, orden, pos, user?.id]);

  return (
    <IonPage>
      <IonContent className="pagina">
        <IonRefresher slot="fixed" onIonRefresh={async (e) => { await c.cargar(); e.detail.complete(); }}>
          <IonRefresherContent />
        </IonRefresher>

        <header className="pagina__head">
          <span className={`vivo vivo--${c.vivo} vivo--oscuro`}><i />{c.vivo === 'en-vivo' ? 'En vivo' : 'Sin tiempo real'}</span>
          <h1>Actividad</h1>
          <p>{c.reportes.length} en total · {c.reportes.filter(enUAO).length} en la UAO · se actualizan solos</p>
        </header>

        <div className="pagina__sticky">
          <label className="buscador">
            <IonIcon icon={searchOutline} />
            <input type="search" placeholder="Buscar en las descripciones" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Borrar búsqueda"><IonIcon icon={closeCircle} /></button>}
          </label>
          <div className="filtros filtros--lista">
            {(['Todos', 'Míos'] as Filtro[]).map((f) => (
              <button key={f} type="button" className={`chip ${filtro === f ? 'chip--on' : ''}`} onClick={() => setFiltro(f)}>{f}</button>
            ))}
            {CATEGORIAS.map((cat) => (
              <button key={cat.id} type="button" className={`chip chip--${cat.clase} ${filtro === cat.id ? 'chip--on' : ''}`} onClick={() => setFiltro(cat.id)}>
                <i /> {cat.id}
              </button>
            ))}
          </div>
          <div className="orden">
            <button type="button" className={orden === 'recientes' ? 'on' : ''} onClick={() => setOrden('recientes')}>Recientes</button>
            <button type="button" className={orden === 'cercanos' ? 'on' : ''} onClick={() => (pos ? setOrden('cercanos') : c.ubicarme().then((p) => p && setOrden('cercanos')))}>
              Cercanos a mí
            </button>
          </div>
        </div>

        {c.cargando && <div className="center-fill pad"><IonSpinner name="crescent" /></div>}

        {!c.cargando && lista.length === 0 && (
          <div className="vacio">
            <div className="vacio__ilus" aria-hidden="true"><span /><span /><span /></div>
            <h3>{c.reportes.length === 0 ? 'Aún no hay reportes' : 'Nada por aquí'}</h3>
            <p>{c.reportes.length === 0 ? 'Sé el primero en marcar algo que necesite atención.' : q ? `Ningún reporte menciona “${q}”.` : filtro === 'Míos' ? 'Todavía no has hecho reportes.' : 'No hay reportes con este filtro.'}</p>
            <button type="button" className="btn btn--oscuro" onClick={() => router.push('/mapa', 'none', 'replace')}>
              <IonIcon icon={addOutline} /> Hacer un reporte
            </button>
          </div>
        )}

        <ul className="lista">
          {lista.map((r, i) => {
            const info = infoCategoria(r.categoria);
            const mio = r.user_id === user?.id;
            const d = pos ? distancia(pos, { lat: r.latitud, lng: r.longitud }) : null;
            return (
              <li key={r.id} style={{ ['--i' as string]: Math.min(i, 12) }}>
                <button type="button" className={`tarjeta-r tarjeta-r--${info.clase} ${c.estadoDe(r.id).resuelto ? 'tarjeta-r--resuelto' : ''}`} onClick={() => c.abrirDetalle(r, [r], true)}>
                  <span className="tarjeta-r__ico"><IonIcon icon={info.icono} /></span>
                  <span className="tarjeta-r__txt">
                    <span className="tarjeta-r__top">
                      <b>{r.categoria}</b>
                      {mio && <em>Tú</em>}
                      {r.updated_at && <small>editado</small>}
                      {c.estadoDe(r.id).resuelto && <i className="resuelto">Resuelto</i>}
                    </span>
                    <span className="tarjeta-r__desc">{r.descripcion}</span>
                    <span className="tarjeta-r__meta">
                      {hace(r.created_at)}
                      <span><IonIcon icon={thermometerOutline} />{grados(r.temperatura_c)}</span>
                      {d != null && <span>{d < 15 ? "aquí" : `a ${distTxt(d)}`}</span>}
                    </span>
                  </span>
                  <IonIcon className="tarjeta-r__ir" icon={chevronForwardOutline} />
                </button>
              </li>
            );
          })}
        </ul>
        <div style={{ height: 24 }} />
      </IonContent>
      <TabBar />
    </IonPage>
  );
}
