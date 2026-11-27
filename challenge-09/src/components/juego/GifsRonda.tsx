import { IonIcon } from '@ionic/react';
import { lockClosed } from 'ionicons/icons';
import { useState } from 'react';
import type { Gif } from '../../types';

interface Props {
  gifs: Gif[];
  visibles: number;
  onPedir: () => void;
  puedePedir: boolean;
  costo: number;
}

function Media({ gif, grande }: { gif: Gif; grande?: boolean }) {
  const [listo, setListo] = useState(false);
  const img = grande ? gif.images.original : gif.images.fixed_width;
  return (
    <div className={`ronda-gif ${grande ? 'ronda-gif--grande' : ''} ${listo ? 'is-loaded' : ''}`}>
      {/* alt genérico: el título del GIF delataría la respuesta */}
      <img src={img.webp || img.url} alt="GIF de la ronda" onLoad={() => setListo(true)} />
    </div>
  );
}

/** GIF principal + miniaturas de pista. Las pistas aún bloqueadas se pueden desbloquear */
export default function GifsRonda({ gifs, visibles, onPedir, puedePedir, costo }: Props) {
  const [principal, ...extra] = gifs;
  if (!principal) return null;

  return (
    <div className="ronda-gifs">
      <Media gif={principal} grande />
      {extra.length > 0 && (
        <div className="ronda-gifs__extra">
          {extra.map((g, i) =>
            i + 1 < visibles ? (
              <Media key={g.id} gif={g} />
            ) : (
              <button
                key={g.id}
                type="button"
                className="ronda-gif ronda-gif--bloqueado"
                onClick={onPedir}
                disabled={!puedePedir || i + 1 !== visibles}
              >
                <IonIcon icon={lockClosed} />
                <span>Otro GIF</span>
                <span className="mono">−{costo}</span>
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
