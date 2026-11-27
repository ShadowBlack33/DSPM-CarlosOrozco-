import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fechaDia, id as nuevoId } from '../helpers/formato';
import { distanciaEntre, distanciaTotal, velocidadKmh } from '../helpers/geo';
import { ponerMarcaDeAgua } from '../helpers/marcaDeAgua';
import { useAjustes, type Ajustes } from '../hooks/useAjustes';
import { useBateria } from '../hooks/useBateria';
import { tomarFoto } from '../hooks/useCamara';
import { useDireccion } from '../hooks/useDireccion';
import { pedirPermisoMovimiento, useMovimiento } from '../hooks/useMovimiento';
import { useNotificaciones } from '../hooks/useNotificaciones';
import { useRed } from '../hooks/useRed';
import { useUbicacion } from '../hooks/useUbicacion';
import { vibrar } from '../hooks/useVibracion';
import { guardarFoto, guardarRecorrido } from '../services/almacenamiento';
import type { Direccion } from '../services/opencage';
import type { Foto, Punto, Recorrido, TipoAviso } from '../types';

export type EstadoTracking = 'detenido' | 'grabando' | 'pausado';

export interface Aviso {
  id: string;
  tipo: TipoAviso | 'info';
  texto: string;
  t: number;
}

interface ValorTracking {
  // sensores
  posicion: Punto | null;
  errorGps: string;
  reintentarGps: () => void;
  red: ReturnType<typeof useRed>;
  movimiento: ReturnType<typeof useMovimiento>;
  bateria: ReturnType<typeof useBateria>;
  direccion: Direccion | null;
  estadoDireccion: ReturnType<typeof useDireccion>['estado'];
  errorDireccion: string;
  notificaciones: ReturnType<typeof useNotificaciones>;
  // tracking
  estado: EstadoTracking;
  pausaAutomatica: boolean;
  recorrido: Recorrido | null;
  distancia: number;
  velocidad: number;
  tiempo: number;
  quietoDesde: number | null;
  avisos: Aviso[];
  ultimoGuardado: Recorrido | null;
  // ajustes
  ajustes: Ajustes;
  cambiarAjuste: ReturnType<typeof useAjustes>['cambiar'];
  // acciones
  iniciar: () => Promise<void>;
  pausar: () => void;
  reanudar: () => void;
  detener: (motivo?: string) => Promise<void>;
  fotografiar: () => Promise<'ok' | 'cancelada' | 'sinPosicion' | 'error'>;
}

export const TrackingContext = createContext<ValorTracking | null>(null);

const PRECISION_MAXIMA = 80; // metros: puntos con peor precisión se descartan
const MOVIDO_MINIMO = 8; // metros entre puntos guardados

export function TrackingProvider({ children }: { children: ReactNode }) {
  const { ajustes, cambiar: cambiarAjuste } = useAjustes();
  const { posicion, error: errorGps, reintentar: reintentarGps } = useUbicacion();
  const red = useRed();
  const movimiento = useMovimiento();
  const bateria = useBateria();
  const notificaciones = useNotificaciones();
  const permiteDireccion = !ajustes.soloWifi || red.esWifi;
  const { direccion, estado: estadoDireccion, error: errorDireccion } = useDireccion(posicion, red.conectado, permiteDireccion);

  const [estado, setEstado] = useState<EstadoTracking>('detenido');
  const [pausaAutomatica, setPausaAutomatica] = useState(false);
  const [recorrido, setRecorrido] = useState<Recorrido | null>(null);
  const [tiempo, setTiempo] = useState(0);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [quietoDesde, setQuietoDesde] = useState<number | null>(null);
  const [ultimoGuardado, setUltimoGuardado] = useState<Recorrido | null>(null);

  // Referencias para leer el valor más reciente dentro de intervalos y efectos
  const recRef = useRef<Recorrido | null>(null);
  recRef.current = recorrido;
  const ultimoMovimiento = useRef(Date.now());
  const puntoPausa = useRef<Punto | null>(null);
  const tiempoActivo = useRef(0); // ms grabando (sin contar pausas)
  const marcaGrabando = useRef<number | null>(null);
  const yaAvisado = useRef<Partial<Record<TipoAviso, number>>>({});
  const redAnterior = useRef(red.conectado);

  const { notificar } = notificaciones;

  /** Agrega un aviso a la lista y, si corresponde, manda notificación (máx. 1 cada 2 min por tipo) */
  const avisar = useCallback(
    (tipo: Aviso['tipo'], texto: string, notificacion?: string) => {
      // Los avisos que se repiten (quieto, rápido, sin red) salen máximo una vez cada 2 minutos
      if (tipo === 'quieto' || tipo === 'rapido' || tipo === 'sinRed') {
        const antes = yaAvisado.current[tipo] ?? 0;
        if (Date.now() - antes < 120000) return;
        yaAvisado.current[tipo] = Date.now();
      }
      setAvisos((a) => [{ id: nuevoId(), tipo, texto, t: Date.now() }, ...a].slice(0, 20));
      if (notificacion && tipo !== 'info') notificar('Rastro', notificacion);
    },
    [notificar],
  );

  // ---------- Reloj ----------
  useEffect(() => {
    const idI = setInterval(() => {
      const extra = marcaGrabando.current ? Date.now() - marcaGrabando.current : 0;
      setTiempo(tiempoActivo.current + extra);
    }, 1000);
    return () => clearInterval(idI);
  }, []);

  const pararReloj = () => {
    if (marcaGrabando.current) tiempoActivo.current += Date.now() - marcaGrabando.current;
    marcaGrabando.current = null;
  };

  // ---------- Acciones ----------
  const iniciar = useCallback(async () => {
    await pedirPermisoMovimiento();
    if (!notificaciones.permitidas) await notificaciones.pedirPermiso();
    const ahora = Date.now();
    const r: Recorrido = { id: nuevoId(), dia: fechaDia(ahora), inicio: ahora, fin: ahora, puntos: [], distancia: 0, fotos: [], motivo: 'en curso' };
    if (posicion && posicion.precision <= PRECISION_MAXIMA) r.puntos.push({ ...posicion, t: ahora });
    setRecorrido(r);
    setEstado('grabando');
    setPausaAutomatica(false);
    setQuietoDesde(null);
    tiempoActivo.current = 0;
    marcaGrabando.current = ahora;
    ultimoMovimiento.current = ahora;
    yaAvisado.current = {};
    vibrar.inicio();
    avisar('inicio', 'Recorrido iniciado', 'Empezó el tracking de tu recorrido 📍');
  }, [posicion, avisar, notificaciones]);

  const pausar = useCallback(
    (automatica = false) => {
      if (recRef.current == null) return;
      pararReloj();
      puntoPausa.current = posicion;
      setEstado('pausado');
      setPausaAutomatica(automatica);
      vibrar.toque();
      avisar('info', automatica ? 'Pausado automáticamente: no te estás moviendo' : 'Recorrido pausado');
    },
    [posicion, avisar],
  );

  const reanudar = useCallback(
    (automatica = false) => {
      if (recRef.current == null) return;
      marcaGrabando.current = Date.now();
      ultimoMovimiento.current = Date.now();
      setQuietoDesde(null);
      setEstado('grabando');
      setPausaAutomatica(false);
      vibrar.toque();
      avisar('info', automatica ? 'Reanudado: detectamos movimiento' : 'Recorrido reanudado');
    },
    [avisar],
  );

  const detener = useCallback(
    async (motivo = 'manual') => {
      const r = recRef.current;
      if (!r) return;
      pararReloj();
      const final: Recorrido = { ...r, fin: Date.now(), distancia: distanciaTotal(r.puntos), motivo };
      setEstado('detenido');
      setRecorrido(null);
      setPausaAutomatica(false);
      setQuietoDesde(null);
      try {
        await guardarRecorrido(final);
        setUltimoGuardado(final);
      } catch {
        avisar('info', 'No se pudo guardar el recorrido');
      }
      vibrar.exito();
      const km = (final.distancia / 1000).toFixed(2);
      if (motivo === 'manual') avisar('fin', `Recorrido guardado: ${km} km`, `Recorrido guardado: ${km} km`);
    },
    [avisar],
  );

  const fotografiar = useCallback(async () => {
    if (!posicion) return 'sinPosicion' as const;
    const dataUrl = await tomarFoto();
    if (!dataUrl) return 'cancelada' as const;
    try {
      const t = Date.now();
      const texto = direccion ? [direccion.texto, direccion.barrio, direccion.ciudad].filter(Boolean).join(', ') : null;
      const base64 = await ponerMarcaDeAgua(dataUrl, { lat: posicion.lat, lng: posicion.lng, direccion: texto, t });
      const fid = nuevoId();
      const archivo = await guardarFoto(fid, base64);
      const foto: Foto = { id: fid, t, lat: posicion.lat, lng: posicion.lng, direccion: texto, archivo };
      setRecorrido((r) => (r ? { ...r, fotos: [...r.fotos, foto] } : r));
      avisar('info', 'Foto guardada con la ubicación');
      vibrar.toque();
      return 'ok' as const;
    } catch {
      return 'error' as const;
    }
  }, [posicion, direccion, avisar]);

  // ---------- GPS: agrega puntos al recorrido ----------
  useEffect(() => {
    if (!posicion || estado !== 'grabando' || posicion.precision > PRECISION_MAXIMA) return;
    setRecorrido((r) => {
      if (!r) return r;
      const ultimo = r.puntos[r.puntos.length - 1];
      const movido = ultimo ? distanciaEntre(ultimo, posicion) : Infinity;
      if (ultimo && movido < MOVIDO_MINIMO) return r;
      if (movido > 15) ultimoMovimiento.current = Date.now();
      const puntos = [...r.puntos, posicion];
      return { ...r, puntos, distancia: distanciaTotal(puntos) };
    });
  }, [posicion, estado]);

  // El acelerómetro también cuenta como movimiento
  useEffect(() => {
    if (movimiento.enMovimiento) ultimoMovimiento.current = Date.now();
  }, [movimiento.enMovimiento]);

  // ---------- Reglas inteligentes (se revisan cada 5 s) ----------
  useEffect(() => {
    const idI = setInterval(() => {
      if (estado === 'grabando') {
        const quieto = Date.now() - ultimoMovimiento.current;
        const limite = ajustes.minutosQuieto * 60000;
        setQuietoDesde(quieto > 60000 ? ultimoMovimiento.current : null);
        if (quieto > limite) {
          avisar('quieto', `Llevas ${ajustes.minutosQuieto} min sin moverte`, `Llevas ${ajustes.minutosQuieto} minutos sin moverte. ¿Todo bien?`);
          if (ajustes.autoPausa) pausar(true);
        }
      }
      if (estado === 'pausado' && pausaAutomatica && ajustes.autoPausa) {
        const lejos = posicion && puntoPausa.current ? distanciaEntre(posicion, puntoPausa.current) > 25 : false;
        if (movimiento.enMovimiento || lejos) reanudar(true);
      }
    }, 5000);
    return () => clearInterval(idI);
  }, [estado, pausaAutomatica, ajustes, movimiento.enMovimiento, posicion, avisar, pausar, reanudar]);

  // Movimiento rápido
  const velocidad = recorrido && estado === 'grabando' ? velocidadKmh(recorrido.puntos) : 0;
  useEffect(() => {
    if (estado === 'grabando' && velocidad > ajustes.velocidadRapida) {
      avisar('rapido', `Vas a ${Math.round(velocidad)} km/h`, `Vas rápido: ${Math.round(velocidad)} km/h. Ten cuidado.`);
    }
  }, [velocidad, estado, ajustes.velocidadRapida, avisar]);

  // Sin conexión
  useEffect(() => {
    if (redAnterior.current && !red.conectado) {
      avisar('sinRed', 'Sin conexión: el recorrido se sigue guardando en el celular', estado !== 'detenido' ? 'Te quedaste sin conexión. El tracking sigue funcionando.' : undefined);
    } else if (!redAnterior.current && red.conectado) {
      avisar('info', `Conexión recuperada (${red.esWifi ? 'wifi' : 'datos'})`);
    }
    redAnterior.current = red.conectado;
  }, [red.conectado, red.esWifi, estado, avisar]);

  // Batería baja → detener
  useEffect(() => {
    if (estado === 'detenido' || bateria.nivel == null || bateria.cargando) return;
    if (bateria.nivel * 100 <= ajustes.bateriaMinima) {
      avisar('bateria', `Batería al ${Math.round(bateria.nivel * 100)}%: tracking detenido`, `Batería baja (${Math.round(bateria.nivel * 100)}%). Detuvimos el tracking y guardamos tu recorrido.`);
      detener('batería baja');
    }
  }, [bateria, estado, ajustes.bateriaMinima, avisar, detener]);

  // Autoguardado cada 30 s para no perder el recorrido si se cierra la app
  useEffect(() => {
    if (estado === 'detenido') return;
    const idI = setInterval(() => {
      const r = recRef.current;
      if (r) guardarRecorrido({ ...r, fin: Date.now(), motivo: 'en curso' }).catch(() => {});
    }, 30000);
    return () => clearInterval(idI);
  }, [estado]);

  const valor = useMemo<ValorTracking>(
    () => ({
      posicion, errorGps, reintentarGps, red, movimiento, bateria,
      direccion, estadoDireccion, errorDireccion, notificaciones,
      estado, pausaAutomatica, recorrido, distancia: recorrido?.distancia ?? 0, velocidad, tiempo, quietoDesde, avisos, ultimoGuardado,
      ajustes, cambiarAjuste,
      iniciar, pausar: () => pausar(false), reanudar: () => reanudar(false), detener, fotografiar,
    }),
    [posicion, errorGps, reintentarGps, red, movimiento, bateria, direccion, estadoDireccion, errorDireccion, notificaciones,
      estado, pausaAutomatica, recorrido, velocidad, tiempo, quietoDesde, avisos, ultimoGuardado, ajustes, cambiarAjuste,
      iniciar, pausar, reanudar, detener, fotografiar],
  );

  return <TrackingContext.Provider value={valor}>{children}</TrackingContext.Provider>;
}
