import { IonContent, IonIcon, IonPage, IonSpinner, useIonAlert, useIonToast } from '@ionic/react';
import { checkmarkOutline, chevronForwardOutline, createOutline, heart, logOutOutline, mailOutline, timeOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { CATEGORIAS, infoCategoria } from '../categorias';
import Marca from '../components/Marca';
import TabBar from '../components/TabBar';
import { nombreDe, useAuth } from '../context/AuthContext';
import { useCampus } from '../context/CampusContext';
import { enUAO, hace } from '../format';

const fechaCorta = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' });

export default function Perfil() {
  const { user, logout, actualizarNombre } = useAuth();
  const c = useCampus();
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(nombreDe(user));
  const [guardando, setGuardando] = useState(false);

  const mios = useMemo(() => c.reportes.filter((r) => r.user_id === user?.id), [c.reportes, user?.id]);
  const porCat = CATEGORIAS.map((cat) => ({ ...cat, n: mios.filter((r) => r.categoria === cat.id).length }));
  const max = Math.max(1, ...porCat.map((x) => x.n));
  const aporte = c.reportes.length ? Math.round((mios.length / c.reportes.length) * 100) : 0;

  const guardarNombre = async () => {
    const n = nombre.trim();
    if (n.length < 2) return;
    setGuardando(true);
    const ok = await actualizarNombre(n);
    setGuardando(false);
    if (ok) {
      setEditando(false);
      toast({ message: 'Nombre actualizado', duration: 2000, position: 'top', cssClass: 'toast-ok' });
    } else toast({ message: 'No se pudo actualizar el nombre', color: 'danger', duration: 3000, position: 'top' });
  };

  const salir = () =>
    alerta({
      header: 'Cerrar sesión',
      message: '¿Quieres salir de tu cuenta?',
      buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Salir', role: 'destructive', handler: () => { logout(); } }],
    });

  return (
    <IonPage>
      <IonContent className="pagina">
        <header className="perfil">
          <span className="perfil__avatar">{nombreDe(user).slice(0, 1).toUpperCase()}</span>
          {editando ? (
            <div className="perfil__editar">
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoFocus aria-label="Tu nombre"
                onKeyDown={(e) => e.key === 'Enter' && guardarNombre()} />
              <button type="button" className="icon-btn" onClick={guardarNombre} disabled={guardando || nombre.trim().length < 2} aria-label="Guardar nombre">
                {guardando ? <IonSpinner name="dots" /> : <IonIcon icon={checkmarkOutline} />}
              </button>
            </div>
          ) : (
            <button type="button" className="perfil__nombre" onClick={() => { setNombre(nombreDe(user)); setEditando(true); }}>
              {nombreDe(user)} <IonIcon icon={createOutline} />
            </button>
          )}
          <p className="perfil__dato"><IonIcon icon={mailOutline} /> {user?.email}</p>
          {user?.created_at && <p className="perfil__dato"><IonIcon icon={timeOutline} /> Guardián desde {fechaCorta.format(new Date(user.created_at))}</p>}
        </header>

        <section className="bloque">
          <div className="numeros">
            <div><strong>{mios.length}</strong><span>tus reportes</span></div>
            <div><strong>{c.reportes.filter(enUAO).length}</strong><span>en la UAO</span></div>
            <div><strong>{aporte}%</strong><span>de todos</span></div>
          </div>
        </section>

        <section className="bloque">
          <h2>Por categoría</h2>
          <div className="barras">
            {porCat.map((x) => (
              <div key={x.id} className={`barra-cat barra-cat--${x.clase}`}>
                <span className="barra-cat__ico"><IonIcon icon={x.icono} /></span>
                <span className="barra-cat__nom">{x.id}</span>
                <span className="barra-cat__pista"><span style={{ width: `${(x.n / max) * 100}%` }} /></span>
                <b>{x.n}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="bloque">
          <h2>Tus últimos reportes</h2>
          {mios.length === 0 ? (
            <p className="ayuda">Aún no has reportado nada. Cuando lo hagas, aparecerá aquí.</p>
          ) : (
            <ul className="mini-lista">
              {mios.slice(0, 4).map((r) => {
                const info = infoCategoria(r.categoria);
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => c.abrirDetalle(r, [r], true)}>
                      <i className={`punto-cat punto-cat--${info.clase}`} />
                      <span>{r.descripcion}</span>
                      <small>{hace(r.created_at)}</small>
                      <IonIcon icon={chevronForwardOutline} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bloque">
          <button type="button" className="btn btn--sutil" onClick={salir}>
            <IonIcon icon={logOutOutline} /> Cerrar sesión
          </button>
        </section>

        <footer className="dedicatoria">
          <Marca chica />
          <p>Guardianes Locales de Áreas Dañadas Y Senderos</p>
          <p className="dedicatoria__memoria"><IonIcon icon={heart} /> En memoria de Gladys</p>
        </footer>
      </IonContent>
      <TabBar />
    </IonPage>
  );
}
