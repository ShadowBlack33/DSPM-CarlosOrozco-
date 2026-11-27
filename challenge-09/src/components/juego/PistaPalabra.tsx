interface Props {
  palabra: string;
  reveladas: number[];
  completa: boolean;
}

/** Casillas de la palabra secreta: muestra solo las letras reveladas (o todas al terminar la ronda) */
export default function PistaPalabra({ palabra, reveladas, completa }: Props) {
  return (
    <div className={`casillas ${completa ? 'is-completa' : ''}`} aria-label={`Palabra de ${palabra.length} letras`}>
      {[...palabra].map((letra, i) =>
        letra === ' ' ? (
          <span key={i} className="casilla casilla--espacio" />
        ) : (
          <span key={i} className={`casilla ${completa || reveladas.includes(i) ? 'is-visible' : ''}`}>
            {completa || reveladas.includes(i) ? letra.toUpperCase() : ''}
          </span>
        ),
      )}
    </div>
  );
}
