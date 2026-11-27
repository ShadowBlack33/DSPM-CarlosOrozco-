import { IonButton, IonIcon } from '@ionic/react';
import { play } from 'ionicons/icons';
import { useState } from 'react';
import type { Categoria } from '../../game/palabras';
import { COSTO_PISTA_GIF, COSTO_PISTA_LETRA, MAX_INTENTOS, RONDAS_POR_PARTIDA } from '../../game/reglas';
import type { Record } from '../../hooks/useRecord';

interface Props {
  categorias: Categoria[];
  record: Record;
  onEmpezar: (c: Categoria) => void;
}

export default function PantallaInicio({ categorias, record, onEmpezar }: Props) {
  const [elegida, setElegida] = useState(categorias[0]);

  return (
    <div className="inicio">
      <div className="inicio__hero">
        <p className="kicker">Challenge 09 · GIPHY</p>
        <h1>
          Adivina
          <br />
          el <span>GIF</span>
        </h1>
        <p className="inicio__lead">
          GIPHY busca una palabra secreta y te muestra el GIF. Tú tienes {MAX_INTENTOS} intentos para escribirla.
        </p>
      </div>

      <ul className="reglas">
        <li>
          <b>100 / 60 / 30</b> puntos si aciertas en el 1.º, 2.º o 3.º intento
        </li>
        <li>
          <b>Otro GIF</b> como pista cuesta {COSTO_PISTA_GIF} · <b>una letra</b> cuesta {COSTO_PISTA_LETRA}
        </li>
        <li>
          <b>Racha:</b> +10 extra por cada acierto seguido
        </li>
        <li>
          {RONDAS_POR_PARTIDA} rondas por partida · las tildes no importan
        </li>
      </ul>

      <p className="seccion">Categoría</p>
      <div className="categorias">
        {categorias.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`categoria ${elegida.id === c.id ? 'is-active' : ''}`}
            onClick={() => setElegida(c)}
          >
            <span className="categoria__emoji">{c.emoji}</span>
            {c.nombre}
          </button>
        ))}
      </div>

      <IonButton expand="block" className="btn-jugar" onClick={() => onEmpezar(elegida)}>
        <IonIcon slot="start" icon={play} />
        Jugar · {elegida.nombre}
      </IonButton>

      {record.partidas > 0 && (
        <div className="record">
          <div>
            <span className="record__valor">{record.mejorPuntaje}</span>
            <span className="record__label">mejor puntaje</span>
          </div>
          <div>
            <span className="record__valor">{record.mejorRacha}</span>
            <span className="record__label">mejor racha</span>
          </div>
          <div>
            <span className="record__valor">{record.partidas}</span>
            <span className="record__label">partidas</span>
          </div>
        </div>
      )}
    </div>
  );
}
