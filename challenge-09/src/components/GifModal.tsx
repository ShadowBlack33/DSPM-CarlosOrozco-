import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import { close, heart, heartOutline, linkOutline, openOutline, shareSocialOutline } from 'ionicons/icons';
import { useState } from 'react';
import { useFavoritos } from '../hooks/useFavoritos';
import type { Gif } from '../types';

interface Props {
  gif: Gif | null;
  onCerrar: () => void;
}

/** Detalle de un GIF: versión original, autor, favoritos, copiar enlace y compartir */
export default function GifModal({ gif, onCerrar }: Props) {
  const { esFavorito, alternar } = useFavoritos();
  const [aviso, setAviso] = useState('');

  const original = gif?.images.original;
  const autor = gif?.user?.display_name || gif?.username;
  const fav = gif ? esFavorito(gif.id) : false;

  const copiar = async () => {
    if (!gif) return;
    try {
      await navigator.clipboard.writeText(gif.images.original.url);
      setAviso('Enlace copiado');
    } catch {
      setAviso('No se pudo copiar el enlace');
    }
  };

  const compartir = async () => {
    if (!gif) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: gif.title, url: gif.url });
      } catch {
        /* el usuario cerró el menú de compartir */
      }
    } else {
      copiar();
    }
  };

  return (
    <IonModal isOpen={!!gif} onDidDismiss={onCerrar} className="gif-modal">
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>{gif?.title || 'GIF'}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onCerrar} aria-label="Cerrar">
              <IonIcon icon={close} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        {gif && original && (
          <>
            <div className="gif-modal__media" style={{ aspectRatio: `${original.width} / ${original.height}` }}>
              <img src={original.webp || original.url} alt={gif.title} />
            </div>

            <div className="gif-modal__meta">
              {autor ? (
                <div className="autor">
                  {gif.user?.avatar_url && <img src={gif.user.avatar_url} alt="" />}
                  <span>@{autor}</span>
                </div>
              ) : (
                <span className="autor autor--anon">Autor desconocido</span>
              )}
              <span className="tag">{gif.rating.toUpperCase()}</span>
              <span className="tag">
                {original.width}×{original.height}
              </span>
            </div>

            <div className="gif-modal__acciones">
              <IonButton expand="block" className={fav ? 'btn-fav is-on' : 'btn-fav'} onClick={() => alternar(gif)}>
                <IonIcon slot="start" icon={fav ? heart : heartOutline} />
                {fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              </IonButton>
              <div className="fila">
                <IonButton fill="outline" onClick={copiar}>
                  <IonIcon slot="start" icon={linkOutline} />
                  Copiar
                </IonButton>
                <IonButton fill="outline" onClick={compartir}>
                  <IonIcon slot="start" icon={shareSocialOutline} />
                  Compartir
                </IonButton>
                <IonButton fill="outline" href={gif.url} target="_blank" rel="noreferrer">
                  <IonIcon slot="start" icon={openOutline} />
                  GIPHY
                </IonButton>
              </div>
            </div>
          </>
        )}
        <IonToast isOpen={!!aviso} message={aviso} duration={1600} onDidDismiss={() => setAviso('')} position="top" />
      </IonContent>
    </IonModal>
  );
}
