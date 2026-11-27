import {
  IonContent,
  IonHeader,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonToolbar,
} from '@ionic/react';
import { cloudOfflineOutline, keyOutline, searchOutline } from 'ionicons/icons';
import { useState } from 'react';
import EstadoVacio from '../components/EstadoVacio';
import GifGrid from '../components/GifGrid';
import GifModal from '../components/GifModal';
import Sugerencias from '../components/Sugerencias';
import { useDebounce } from '../hooks/useDebounce';
import { useGifs } from '../hooks/useGifs';
import { useSugerencias } from '../hooks/useSugerencias';
import { API_KEY } from '../lib/giphy';
import type { Gif, Rating } from '../types';

const RATINGS: { valor: Rating; texto: string }[] = [
  { valor: 'g', texto: 'G' },
  { valor: 'pg', texto: 'PG' },
  { valor: 'pg-13', texto: 'PG-13' },
];

const formato = new Intl.NumberFormat('es-CO');

export default function Buscar() {
  const [texto, setTexto] = useState('');
  const [rating, setRating] = useState<Rating>('g');
  const [abierto, setAbierto] = useState<Gif | null>(null);

  const busqueda = useDebounce(texto);
  const sugerencias = useSugerencias();
  const { gifs, total, cargando, error, hayMas, cargarMas, reintentar, esTendencia } = useGifs(busqueda, rating);

  const sinClave = !API_KEY;
  const vacio = !cargando && !error && gifs.length === 0;

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="barra">
          <div className="marca">
            <span className="marca__logo" aria-hidden />
            <span className="marca__nombre">
              Gif<b>Scout</b>
            </span>
          </div>
        </IonToolbar>
        <IonToolbar className="barra barra--buscar">
          <IonSearchbar
            value={texto}
            onIonInput={(e) => setTexto(e.detail.value ?? '')}
            placeholder="Busca un GIF: gato, fútbol, wow…"
            debounce={0}
            showClearButton="focus"
            animated
          />
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={async (e) => { await reintentar(); e.detail.complete(); }}>
          <IonRefresherContent />
        </IonRefresher>

        <Sugerencias items={sugerencias} activa={busqueda} onElegir={setTexto} />

        <div className="resumen">
          <p className="resumen__titulo">
            {esTendencia ? (
              <>En tendencia ahora</>
            ) : error ? (
              <>
                Buscando <em>“{busqueda.trim()}”</em>
              </>
            ) : (
              <>
                {total ? formato.format(total) : 'Sin'} resultados para <em>“{busqueda.trim()}”</em>
              </>
            )}
          </p>
          <IonSegment
            value={rating}
            onIonChange={(e) => setRating(e.detail.value as Rating)}
            className="rating"
            aria-label="Clasificación de contenido"
          >
            {RATINGS.map((r) => (
              <IonSegmentButton key={r.valor} value={r.valor}>
                <IonLabel>{r.texto}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>
        </div>

        {sinClave ? (
          <EstadoVacio
            icono={keyOutline}
            titulo="Falta la API key"
            texto={
              <>
                Crea el archivo <code>.env</code> con <code>VITE_GIPHY_API_KEY</code> y reinicia{' '}
                <code>npm run dev</code>.
              </>
            }
          />
        ) : error && gifs.length === 0 ? (
          <EstadoVacio
            icono={cloudOfflineOutline}
            titulo="Algo salió mal"
            texto={error}
            accion={{ texto: 'Reintentar', onClick: reintentar }}
          />
        ) : vacio ? (
          <EstadoVacio
            icono={searchOutline}
            titulo="Nada por aquí"
            texto="Prueba con otra palabra o cambia la clasificación."
          />
        ) : (
          <GifGrid gifs={gifs} onAbrir={setAbierto} />
        )}

        {cargando && gifs.length === 0 && !sinClave && (
          <div className="cargando">
            <IonSpinner name="dots" />
          </div>
        )}

        <IonInfiniteScroll
          disabled={!hayMas || !!error}
          onIonInfinite={async (e) => {
            await cargarMas();
            e.target.complete();
          }}
        >
          <IonInfiniteScrollContent loadingSpinner="dots" />
        </IonInfiniteScroll>

        <p className="powered">Powered by GIPHY</p>
      </IonContent>

      <GifModal gif={abierto} onCerrar={() => setAbierto(null)} />
    </IonPage>
  );
}
