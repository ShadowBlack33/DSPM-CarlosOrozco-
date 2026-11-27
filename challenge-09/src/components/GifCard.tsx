import { IonIcon } from '@ionic/react';
import { heart } from 'ionicons/icons';
import { useState } from 'react';
import { useFavoritos } from '../hooks/useFavoritos';
import type { Gif } from '../types';

interface Props {
  gif: Gif;
  onAbrir: (gif: Gif) => void;
}

/** Tarjeta de un GIF dentro de la grilla. Reserva su alto antes de cargar para que no salte */
export default function GifCard({ gif, onAbrir }: Props) {
  const { esFavorito } = useFavoritos();
  const [cargado, setCargado] = useState(false);
  const img = gif.images.fixed_width;
  const proporcion = `${img.width} / ${img.height}`;

  return (
    <button
      type="button"
      className={`gif-card ${cargado ? 'is-loaded' : ''}`}
      style={{ aspectRatio: proporcion }}
      onClick={() => onAbrir(gif)}
      aria-label={gif.title || 'GIF sin título'}
    >
      <img
        src={img.webp || img.url}
        alt={gif.title}
        loading="lazy"
        decoding="async"
        onLoad={() => setCargado(true)}
      />
      {esFavorito(gif.id) && (
        <span className="gif-card__fav" aria-label="En favoritos">
          <IonIcon icon={heart} />
        </span>
      )}
    </button>
  );
}
