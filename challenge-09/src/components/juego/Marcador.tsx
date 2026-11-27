interface Props {
  ronda: number;
  total: number;
  puntos: number;
  racha: number;
}

export default function Marcador({ ronda, total, puntos, racha }: Props) {
  return (
    <div className="marcador">
      <div className="marcador__ronda">
        <span className="mono">
          {ronda}/{total}
        </span>
        <div className="progreso" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < ronda - 1 ? 'hecha' : i === ronda - 1 ? 'actual' : ''} />
          ))}
        </div>
      </div>
      <div className="marcador__datos">
        {racha >= 2 && <span className="racha">🔥 {racha}</span>}
        <span className="puntos mono">{puntos} pts</span>
      </div>
    </div>
  );
}
