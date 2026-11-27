interface Props {
  items: string[];
  activa: string;
  onElegir: (termino: string) => void;
}

/** Chips con búsquedas populares; un toque y busca */
export default function Sugerencias({ items, activa, onElegir }: Props) {
  return (
    <div className="sugerencias" role="list">
      {items.map((t) => (
        <button
          key={t}
          type="button"
          role="listitem"
          className={`chip ${activa.toLowerCase() === t.toLowerCase() ? 'is-active' : ''}`}
          onClick={() => onElegir(t)}
        >
          #{t}
        </button>
      ))}
    </div>
  );
}
