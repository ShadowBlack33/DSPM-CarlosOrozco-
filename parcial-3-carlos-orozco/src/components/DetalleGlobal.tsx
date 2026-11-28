import { IonModal, useIonToast } from '@ionic/react';
import { useEffect, useRef, useState } from 'react';
import { infoCategoria } from '../categorias';
import { useAuth } from '../context/AuthContext';
import { useCampus } from '../context/CampusContext';
import DetalleReporte from './DetalleReporte';

/** Hoja de detalle compartida por el mapa y la lista */
export default function DetalleGlobal() {
  const { user } = useAuth();
  const c = useCampus();
  const [dir, setDir] = useState<1 | -1>(1);
  const [toast] = useIonToast();
  const borrandoYo = useRef(false);

  // Si alguien elimina el reporte mientras lo estoy viendo, se cierra con aviso
  const ultimo = useRef(c.seleccionado);
  useEffect(() => {
    if (c.seleccionado) ultimo.current = c.seleccionado;
    else if (c.seleccionadoId != null && ultimo.current && !c.cargando) {
      if (!borrandoYo.current) toast({ message: 'Este reporte fue eliminado', duration: 2500, position: 'top' });
      borrandoYo.current = false;
      c.cerrarDetalle();
    }
  }, [c.seleccionado, c.seleccionadoId, c.cargando]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = c.seleccionado;
  return (
    <IonModal
      isOpen={Boolean(r)}
      onDidDismiss={c.cerrarDetalle}
      breakpoints={[0, 0.66, 0.94]}
      initialBreakpoint={0.66}
      className={`modal-sheet modal-detalle modal-detalle--${r ? infoCategoria(r.categoria).clase : 'otro'}`}
    >
      {r && (
        <DetalleReporte
          r={r}
          esMio={r.user_id === user?.id}
          hermanos={c.hermanos}
          dir={dir}
          desdeLista={c.desdeLista}
          onCambiar={(x, d) => {
            setDir(d);
            c.abrirDetalle(x, c.hermanos, c.desdeLista);
          }}
          onCerrar={c.cerrarDetalle}
          onVerEnMapa={c.verEnMapa}
          onEditar={c.editar}
          comunidad={c.estadoDe(r.id)}
          onVotar={(v) => c.votar(r.id, v).catch(() => toast({ message: 'No se pudo registrar tu voto', color: 'danger', duration: 3000, position: 'top' }))}
          onEliminar={async (id) => {
            borrandoYo.current = true;
            try {
              await c.eliminar(id);
            } catch (e) {
              borrandoYo.current = false;
              throw e;
            }
          }}
        />
      )}
    </IonModal>
  );
}
