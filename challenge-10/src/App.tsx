import { IonApp, IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { calendarOutline, mapOutline, storefrontOutline } from 'ionicons/icons';
import { Navigate, Route } from 'react-router-dom';
import { TrackingProvider } from './context/TrackingContext';
import { useTracking } from './hooks/useTracking';
import Cerca from './pages/Cerca';
import Historial from './pages/Historial';
import Ruta from './pages/Ruta';

import './ionic-css';
import 'leaflet/dist/leaflet.css';
import './theme/variables.css';
import './theme/app.css';

setupIonicReact({ mode: 'ios' });

function Pestanas() {
  const { estado } = useTracking();
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="/ruta" element={<Ruta />} />
        <Route path="/cerca" element={<Cerca />} />
        <Route path="/historial" element={<Historial />} />
        <Route path="*" element={<Navigate to="/ruta" replace />} />
      </IonRouterOutlet>
      <IonTabBar slot="bottom" className="tabbar">
        <IonTabButton tab="ruta" href="/ruta">
          <IonIcon icon={mapOutline} />
          <IonLabel>Ruta{estado === 'grabando' ? ' ●' : ''}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="cerca" href="/cerca">
          <IonIcon icon={storefrontOutline} />
          <IonLabel>Cerca</IonLabel>
        </IonTabButton>
        <IonTabButton tab="historial" href="/historial">
          <IonIcon icon={calendarOutline} />
          <IonLabel>Historial</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
}

export default function App() {
  return (
    <IonApp>
      <TrackingProvider>
        <IonReactRouter>
          <Pestanas />
        </IonReactRouter>
      </TrackingProvider>
    </IonApp>
  );
}
