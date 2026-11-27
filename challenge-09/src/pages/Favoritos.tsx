import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { heartOutline } from 'ionicons/icons';
import { useState } from 'react';
import EstadoVacio from '../components/EstadoVacio';
import GifGrid from '../components/GifGrid';
import GifModal from '../components/GifModal';
import { useFavoritos } from '../hooks/useFavoritos';
import type { Gif } from '../types';

export default function Favoritos() {
  const { favoritos } = useFavoritos();
  const [abierto, setAbierto] = useState<Gif | null>(null);

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="barra">
          <IonTitle>
            Favoritos <span className="contador">{favoritos.length}</span>
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {favoritos.length === 0 ? (
          <EstadoVacio
            icono={heartOutline}
            titulo="Aún no guardas nada"
            texto="Abre un GIF y toca “Guardar en favoritos”. Se quedan guardados en el dispositivo."
          />
        ) : (
          <GifGrid gifs={favoritos} onAbrir={setAbierto} />
        )}
      </IonContent>

      <GifModal gif={abierto} onCerrar={() => setAbierto(null)} />
    </IonPage>
  );
}
