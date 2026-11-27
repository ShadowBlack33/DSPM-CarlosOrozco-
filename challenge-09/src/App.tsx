import { IonApp, IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { gameController, heart, search } from 'ionicons/icons';
import { Navigate, Route } from 'react-router-dom';
import { FavoritosProvider } from './context/FavoritosContext';
import { useFavoritos } from './hooks/useFavoritos';
import Buscar from './pages/Buscar';
import Jugar from './pages/Jugar';
import Favoritos from './pages/Favoritos';

import './ionic-css';
import './theme/variables.css';
import './theme/app.css';
import './theme/juego.css';

setupIonicReact({ mode: 'ios' });

function Pestanas() {
  const { favoritos } = useFavoritos();
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="/jugar" element={<Jugar />} />
        <Route path="/buscar" element={<Buscar />} />
        <Route path="/favoritos" element={<Favoritos />} />
        <Route path="*" element={<Navigate to="/jugar" replace />} />
      </IonRouterOutlet>
      <IonTabBar slot="bottom" className="tabbar">
        <IonTabButton tab="jugar" href="/jugar">
          <IonIcon icon={gameController} />
          <IonLabel>Jugar</IonLabel>
        </IonTabButton>
        <IonTabButton tab="buscar" href="/buscar">
          <IonIcon icon={search} />
          <IonLabel>Explorar</IonLabel>
        </IonTabButton>
        <IonTabButton tab="favoritos" href="/favoritos">
          <IonIcon icon={heart} />
          <IonLabel>Favoritos{favoritos.length ? ` · ${favoritos.length}` : ''}</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
}

export default function App() {
  return (
    <IonApp>
      <FavoritosProvider>
        <IonReactRouter>
          <Pestanas />
        </IonReactRouter>
      </FavoritosProvider>
    </IonApp>
  );
}
