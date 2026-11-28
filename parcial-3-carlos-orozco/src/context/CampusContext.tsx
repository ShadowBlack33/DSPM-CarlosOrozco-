import { useIonRouter, useIonToast } from '@ionic/react';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Foco } from '../components/MapaCampus';
import { useClima } from '../hooks/useClima';
import { useReportes } from '../hooks/useReportes';
import { useUbicacion } from '../hooks/useUbicacion';
import { useVotos } from '../hooks/useVotos';
import type { Reporte } from '../types';
import { useAuth } from './AuthContext';

/**
 * Estado compartido entre las pestañas (Mapa, Reportes, Perfil):
 * reportes en vivo, ubicación + clima del punto, foco del mapa y el detalle abierto.
 */
function useCampusValor() {
  const { user } = useAuth();
  const [toast, cerrarToast] = useIonToast();
  const router = useIonRouter();

  const [foco, setFoco] = useState<Foco | null>(null);
  const [seleccionadoId, setSeleccionadoId] = useState<number | null>(null);
  const [hermanosIds, setHermanosIds] = useState<number[]>([]);
  const [desdeLista, setDesdeLista] = useState(false);
  const [nuevoId, setNuevoId] = useState<number | null>(null);

  const reportesApi = useReportes({
    userId: user?.id ?? null,
    onRemotoNuevo: (r) =>
      toast({
        message: `Nuevo reporte · ${r.categoria}`,
        duration: 4500,
        position: 'top',
        cssClass: 'toast-vivo',
        buttons: [{ text: 'Ver', handler: () => { verEnMapa(r); } }],
      }),
  });
  const ubicacion = useUbicacion();
  const votosApi = useVotos(user?.id ?? null, reportesApi.reportes);
  const clima = useClima();

  /** Ubicarme: GPS → centrar mapa → consultar clima y elevación de ESE punto */
  const ubicarme = useCallback(async () => {
    const p = await ubicacion.ubicar();
    if (!p) {
      toast({
        message: 'No pudimos ubicarte', color: 'danger', duration: 3500, position: 'top',
        buttons: [{ text: 'Reintentar', handler: () => { ubicarme(); } }],
      });
      return null;
    }
    cerrarToast().catch(() => {});
    setFoco({ lat: p.lat, lng: p.lng, zoom: 18, k: Date.now() });
    clima.consultar(p.lat, p.lng);
    return p;
  }, [ubicacion.ubicar, clima.consultar, toast, cerrarToast]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Abre el detalle; `grupo` son los reportes del mismo punto (para navegar entre ellos) */
  const abrirDetalle = useCallback((r: Reporte, grupo: Reporte[] = [r], lista = false) => {
    setHermanosIds(grupo.map((g) => g.id));
    setDesdeLista(lista);
    setSeleccionadoId(r.id);
  }, []);

  const cerrarDetalle = useCallback(() => setSeleccionadoId(null), []);

  const verEnMapa = useCallback((r: Reporte) => {
    setSeleccionadoId(null);
    setFoco({ lat: r.latitud, lng: r.longitud, zoom: 18, k: Date.now() });
    setNuevoId(r.id); // resalta el pin un momento
    setTimeout(() => setNuevoId(null), 2200);
    router.push('/mapa', 'none', 'replace');
  }, [router]);

  // El detalle siempre muestra la versión más reciente (si lo editan en otro celular se actualiza)
  const seleccionado = useMemo(
    () => reportesApi.reportes.find((r) => r.id === seleccionadoId) ?? null,
    [reportesApi.reportes, seleccionadoId],
  );
  const hermanos = useMemo(
    () => hermanosIds.map((id) => reportesApi.reportes.find((r) => r.id === id)).filter(Boolean) as Reporte[],
    [hermanosIds, reportesApi.reportes],
  );

  return {
    ...reportesApi,
    ...votosApi,
    ubicacion,
    clima,
    ubicarme,
    foco,
    setFoco,
    nuevoId,
    setNuevoId,
    seleccionadoId,
    seleccionado,
    hermanos,
    desdeLista,
    abrirDetalle,
    cerrarDetalle,
    verEnMapa,
  };
}

type CampusValor = ReturnType<typeof useCampusValor>;
const CampusContext = createContext<CampusValor | null>(null);

export const CampusProvider = ({ children }: { children: ReactNode }) => {
  const valor = useCampusValor();
  return <CampusContext.Provider value={valor}>{children}</CampusContext.Provider>;
};

export const useCampus = () => {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus debe usarse dentro de CampusProvider');
  return ctx;
};
