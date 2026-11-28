import type { ReactNode } from 'react';
import { IonContent, IonPage, IonSpinner } from '@ionic/react';
import { useAuth } from '../context/AuthContext';
import useRedirectOnce from './useRedirectOnce';

/** Solo deja pasar si hay sesión; si no, al login */
export const PrivateRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();
  useRedirectOnce(!isLoading && !user, '/login');
  if (isLoading || !user) {
    return (
      <IonPage>
        <IonContent>
          <div className="center-fill"><IonSpinner name="crescent" /></div>
        </IonContent>
      </IonPage>
    );
  }
  return <>{children}</>;
};

/** Con sesión activa no tiene sentido ver login/registro */
export const PublicRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();
  useRedirectOnce(!isLoading && Boolean(user), '/mapa');
  return <>{children}</>;
};

export const RootRedirect = ({ to }: { to: string }) => {
  useRedirectOnce(true, to);
  return null;
};
