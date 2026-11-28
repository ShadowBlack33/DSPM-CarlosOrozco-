import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Route } from 'react-router-dom';
import './ionic-css';
import './theme/app.css';

import { AuthProvider } from './context/AuthContext';
import { CampusProvider } from './context/CampusContext';
import DetalleGlobal from './components/DetalleGlobal';
import { PrivateRoute, PublicRoute, RootRedirect } from './components/Guards';
import Acceso from './pages/Acceso';
import Mapa from './pages/Mapa';
import Perfil from './pages/Perfil';
import Reportes from './pages/Reportes';

setupIonicReact({ mode: 'ios' });

export default function App() {
  return (
    <IonApp>
      <AuthProvider>
        <IonReactRouter>
          <CampusProvider>
          <IonRouterOutlet>
            <Route path="/login" element={<PublicRoute><Acceso modo="login" /></PublicRoute>} />
            <Route path="/registro" element={<PublicRoute><Acceso modo="registro" /></PublicRoute>} />
            <Route path="/mapa" element={<PrivateRoute><Mapa /></PrivateRoute>} />
            <Route path="/reportes" element={<PrivateRoute><Reportes /></PrivateRoute>} />
            <Route path="/perfil" element={<PrivateRoute><Perfil /></PrivateRoute>} />
            <Route path="/" element={<RootRedirect to="/mapa" />} />
          </IonRouterOutlet>
          <DetalleGlobal />
          </CampusProvider>
        </IonReactRouter>
      </AuthProvider>
    </IonApp>
  );
}
