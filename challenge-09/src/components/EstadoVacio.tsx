import { IonButton, IonIcon } from '@ionic/react';
import type { ReactNode } from 'react';

interface Props {
  icono: string;
  titulo: string;
  texto: ReactNode;
  accion?: { texto: string; onClick: () => void };
}

export default function EstadoVacio({ icono, titulo, texto, accion }: Props) {
  return (
    <div className="estado-vacio">
      <IonIcon icon={icono} className="estado-vacio__icono" />
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {accion && (
        <IonButton fill="outline" onClick={accion.onClick}>
          {accion.texto}
        </IonButton>
      )}
    </div>
  );
}
