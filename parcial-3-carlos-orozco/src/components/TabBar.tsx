import { IonIcon, useIonRouter } from '@ionic/react';
import { compassOutline, personCircleOutline, pulseOutline } from 'ionicons/icons';
import { useLocation } from 'react-router-dom';
import { useCampus } from '../context/CampusContext';

const TABS = [
  { path: '/mapa', label: 'Explorar', icon: compassOutline },
  { path: '/reportes', label: 'Actividad', icon: pulseOutline },
  { path: '/perfil', label: 'Mi cuenta', icon: personCircleOutline },
];

/** Barra inferior propia: cambia de pestaña sin animación y sin apilar historial */
export default function TabBar() {
  const router = useIonRouter();
  const { pathname } = useLocation();
  const { reportes } = useCampus();

  return (
    <nav className="tabbar" aria-label="Secciones">
      {TABS.map((t) => {
        const activo = pathname === t.path;
        return (
          <button
            key={t.path}
            type="button"
            aria-current={activo ? 'page' : undefined}
            onClick={() => !activo && router.push(t.path, 'none', 'replace')}
          >
            <span className="tabbar__ico">
              <IonIcon icon={t.icon} aria-hidden="true" />
              {t.path === '/reportes' && reportes.length > 0 && <b>{reportes.length}</b>}
            </span>
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
