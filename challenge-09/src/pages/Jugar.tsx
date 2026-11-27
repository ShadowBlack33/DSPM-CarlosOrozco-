import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import { arrowForward, close, cloudOfflineOutline, flagOutline, heart, heartOutline, keyOutline, text } from 'ionicons/icons';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import EstadoVacio from '../components/EstadoVacio';
import GifsRonda from '../components/juego/GifsRonda';
import Marcador from '../components/juego/Marcador';
import PantallaFin from '../components/juego/PantallaFin';
import PantallaInicio from '../components/juego/PantallaInicio';
import PistaPalabra from '../components/juego/PistaPalabra';
import { COSTO_PISTA_GIF, COSTO_PISTA_LETRA } from '../game/reglas';
import { useFavoritos } from '../hooks/useFavoritos';
import { useJuego } from '../hooks/useJuego';
import { API_KEY } from '../lib/giphy';

const MENSAJES = {
  casi: '¡Casi! Estás a una o dos letras',
  incorrecto: 'No es esa. Mira bien el GIF',
};

export default function Jugar() {
  const j = useJuego();
  const { esFavorito, alternar } = useFavoritos();
  const [presentarAlerta] = useIonAlert();
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState<{ tipo: 'casi' | 'incorrecto'; n: number } | null>(null);
  const inputRef = useRef<HTMLIonInputElement>(null);

  const terminada = j.fase === 'acierto' || j.fase === 'fallo';
  const enPartida = j.fase !== 'inicio' && j.fase !== 'fin';

  // Enfoca el input al empezar cada ronda
  useEffect(() => {
    if (j.fase === 'jugando') {
      setTexto('');
      setAviso(null);
      setTimeout(() => inputRef.current?.setFocus(), 250);
    }
  }, [j.fase, j.ronda]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const r = j.adivinar(texto);
    if (r === 'casi' || r === 'incorrecto') {
      setAviso((a) => ({ tipo: r, n: (a?.n ?? 0) + 1 }));
      setTexto('');
    }
  };

  const confirmarSalida = () =>
    presentarAlerta({
      header: '¿Salir de la partida?',
      message: 'Se pierde el progreso de esta partida.',
      buttons: [
        { text: 'Seguir jugando', role: 'cancel' },
        { text: 'Salir', role: 'destructive', handler: j.salir },
      ],
    });

  const principal = j.gifs[0];

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar className="barra">
          {enPartida ? (
            <>
              <IonTitle className="titulo-juego">
                {j.categoria.emoji} {j.categoria.nombre}
              </IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={confirmarSalida} aria-label="Salir de la partida">
                  <IonIcon icon={close} />
                </IonButton>
              </IonButtons>
            </>
          ) : (
            <div className="marca">
              <span className="marca__logo" aria-hidden />
              <span className="marca__nombre">
                Gif<b>Scout</b>
              </span>
            </div>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="juego">
        {!API_KEY ? (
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
        ) : j.fase === 'inicio' ? (
          <PantallaInicio categorias={j.categorias} record={j.record} onEmpezar={j.empezar} />
        ) : j.fase === 'fin' ? (
          <PantallaFin
            puntos={j.puntos}
            aciertos={j.aciertos}
            total={j.totalRondas}
            mejorRacha={j.mejorRachaPartida}
            nuevoRecord={j.nuevoRecord}
            mejorPuntaje={j.record.mejorPuntaje}
            onOtra={() => j.empezar(j.categoria)}
            onMenu={j.salir}
          />
        ) : (
          <div className="partida">
            <Marcador ronda={j.ronda} total={j.totalRondas} puntos={j.puntos} racha={j.racha} />

            {j.fase === 'cargando' && (
              <div className="cargando cargando--ronda">
                <IonSpinner name="dots" />
                <span>GIPHY está buscando el GIF…</span>
              </div>
            )}

            {j.fase === 'error' && (
              <EstadoVacio
                icono={cloudOfflineOutline}
                titulo="No se pudo cargar la ronda"
                texto={j.error}
                accion={{ texto: 'Reintentar', onClick: j.reintentar }}
              />
            )}

            {(j.fase === 'jugando' || terminada) && j.palabra && (
              <>
                <GifsRonda
                  gifs={j.gifs}
                  visibles={j.visibles}
                  onPedir={j.pistaGif}
                  puedePedir={j.fase === 'jugando'}
                  costo={COSTO_PISTA_GIF}
                />

                <PistaPalabra palabra={j.palabra.texto} reveladas={j.letras} completa={terminada} />

                {j.fase === 'jugando' && (
                  <>
                    <form className="adivinar" onSubmit={enviar}>
                      <IonInput
                        ref={inputRef}
                        value={texto}
                        onIonInput={(e) => setTexto(e.detail.value ?? '')}
                        placeholder="¿Qué palabra es?"
                        autocapitalize="off"
                        spellcheck={false}
                        enterkeyhint="send"
                        className={`adivinar__input ${aviso ? 'shake' : ''}`}
                        key={aviso?.n}
                      />
                      <IonButton type="submit" className="adivinar__btn" disabled={!texto.trim()}>
                        <IonIcon icon={arrowForward} />
                      </IonButton>
                    </form>

                    <div className="estado-ronda">
                      <div className="vidas" aria-label={`${j.intentosRestantes} intentos restantes`}>
                        {[0, 1, 2].map((i) => (
                          <i key={i} className={i < j.intentosRestantes ? 'on' : ''} />
                        ))}
                      </div>
                      {aviso && <p className={`aviso aviso--${aviso.tipo}`}>{MENSAJES[aviso.tipo]}</p>}
                    </div>

                    {j.intentos.length > 0 && (
                      <div className="intentos">
                        {j.intentos.map((t, i) => (
                          <span key={i} className={`intento intento--${t.resultado}`}>
                            {t.texto}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pistas">
                      <IonButton fill="outline" size="small" onClick={j.pistaLetra}>
                        <IonIcon slot="start" icon={text} />
                        Letra −{COSTO_PISTA_LETRA}
                      </IonButton>
                      <IonButton fill="clear" size="small" color="medium" onClick={j.rendirse}>
                        <IonIcon slot="start" icon={flagOutline} />
                        Me rindo
                      </IonButton>
                    </div>
                  </>
                )}

                {terminada && (
                  <div className={`resultado resultado--${j.fase}`}>
                    <p className="resultado__titulo">
                      {j.fase === 'acierto' ? '¡Correcto!' : 'Era esta palabra'}
                    </p>
                    {j.fase === 'acierto' && <p className="resultado__puntos mono">+{j.ganadoRonda} pts</p>}
                    <div className="resultado__acciones">
                      {principal && (
                        <IonButton fill="outline" onClick={() => alternar(principal)}>
                          <IonIcon slot="icon-only" icon={esFavorito(principal.id) ? heart : heartOutline} />
                        </IonButton>
                      )}
                      <IonButton expand="block" className="btn-jugar" onClick={j.siguiente}>
                        {j.ronda >= j.totalRondas ? 'Ver resultados' : 'Siguiente ronda'}
                        <IonIcon slot="end" icon={arrowForward} />
                      </IonButton>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <p className="powered">Powered by GIPHY</p>
      </IonContent>
    </IonPage>
  );
}
