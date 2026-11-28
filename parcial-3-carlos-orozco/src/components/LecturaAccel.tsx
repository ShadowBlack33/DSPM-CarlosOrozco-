import type { Muestra } from '../types';
import { num } from '../format';

const RANGO = 20; // m/s² — escala de las barras

/** Barras x, y, z centradas en cero: crecen a la derecha (+) o a la izquierda (−) */
export default function LecturaAccel({ m, vivo }: { m: Muestra | null; vivo: boolean }) {
  const ejes: (keyof Muestra)[] = ['x', 'y', 'z'];
  return (
    <div className={`ejes ${vivo ? 'ejes--vivo' : ''}`}>
      {ejes.map((k) => {
        const v = m?.[k] ?? 0;
        const ancho = Math.min(50, (Math.abs(v) / RANGO) * 50);
        return (
          <div key={k} className={`eje eje--${k}`}>
            <span className="eje__k">{k.toUpperCase()}</span>
            <span className="eje__pista">
              <span className="eje__cero" />
              <span className="eje__barra" style={{ width: `${ancho}%`, left: v >= 0 ? '50%' : `${50 - ancho}%` }} />
            </span>
            <span className="eje__v">{m ? num(v) : '—'}</span>
          </div>
        );
      })}
    </div>
  );
}
