import { IonIcon } from '@ionic/react';
import { useEffect } from 'react';
import { infoCategoria } from '../categorias';
import type { Reporte } from '../types';

/** Confirmación grande y animada después de guardar un reporte */
export default function ExitoReporte({ r, onCerrar, onVer }: { r: Reporte | null; onCerrar: () => void; onVer: (r: Reporte) => void }) {
  useEffect(() => {
    if (!r) return;
    const t = setTimeout(onCerrar, 3200);
    return () => clearTimeout(t);
  }, [r, onCerrar]);

  if (!r) return null;
  const info = infoCategoria(r.categoria);
  return (
    <div className="exito" role="status" aria-live="polite" onClick={onCerrar}>
      <div className={`exito__card exito--${info.clase}`} onClick={(e) => e.stopPropagation()}>
        <svg className="exito__check" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-16" />
        </svg>
        <h3>¡Reporte enviado!</h3>
        <p>Ya aparece en el mapa para todos.</p>
        <span className={`badge badge--${info.clase}`}><IonIcon icon={info.icono} /> {r.categoria}</span>
        <q>{r.descripcion}</q>
        <div className="exito__acciones">
          <button type="button" className="btn btn--sutil" onClick={onCerrar}>Listo</button>
          <button type="button" className="btn btn--oscuro" onClick={() => onVer(r)}>Ver detalle</button>
        </div>
        <span className="exito__barra" />
      </div>
    </div>
  );
}
