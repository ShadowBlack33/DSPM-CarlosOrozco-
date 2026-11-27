import L from 'leaflet';
import { useEffect, useRef, type ReactNode } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { Foto, Punto } from '../types';

/** Arregla el tamaño del mapa cuando Ionic termina la animación de la página */
function AjustarTamano() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const obs = new ResizeObserver(() => map.invalidateSize());
    obs.observe(el);
    const t = setTimeout(() => map.invalidateSize(), 400);
    return () => {
      obs.disconnect();
      clearTimeout(t);
    };
  }, [map]);
  return null;
}

/** Centra el mapa en la posición mientras `seguir` esté activo */
function Seguir({ posicion, seguir }: { posicion: Punto | null; seguir: boolean }) {
  const map = useMap();
  const primera = useRef(true);
  useEffect(() => {
    if (!posicion || !seguir) return;
    if (primera.current) {
      map.setView([posicion.lat, posicion.lng], 17);
      primera.current = false;
    } else {
      map.panTo([posicion.lat, posicion.lng], { animate: true });
    }
  }, [posicion?.lat, posicion?.lng, seguir, map]);
  return null;
}

/** Ajusta el zoom para que quepan todos los puntos (se repite al terminar la animación de Ionic) */
function Encuadrar({ puntos, margen }: { puntos: { lat: number; lng: number }[]; margen: number }) {
  const map = useMap();
  const clave = puntos.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|');
  useEffect(() => {
    if (puntos.length === 0) return;
    const ajustar = () => {
      map.invalidateSize();
      if (puntos.length === 1) map.setView([puntos[0].lat, puntos[0].lng], 17);
      else map.fitBounds(L.latLngBounds(puntos.map((p) => [p.lat, p.lng])), { padding: [margen, margen], maxZoom: 18 });
    };
    ajustar();
    const t = setTimeout(ajustar, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, margen, map]);
  return null;
}

const iconoFoto = L.divIcon({ className: 'pin-foto', html: '<span>📷</span>', iconSize: [30, 30], iconAnchor: [15, 15] });

interface Props {
  centro?: [number, number];
  posicion?: Punto | null;
  ruta?: Punto[];
  fotos?: Foto[];
  seguir?: boolean;
  encuadrar?: boolean;
  /** Puntos extra que deben quedar visibles al encuadrar (p. ej. lugares cercanos) */
  incluir?: { lat: number; lng: number }[];
  /** Margen en px al encuadrar */
  margen?: number;
  onFoto?: (f: Foto) => void;
  className?: string;
  children?: ReactNode;
}

/** Mapa de OpenStreetMap con la posición actual, la ruta y las fotos */
export default function Mapa({ centro, posicion, ruta = [], fotos = [], seguir = false, encuadrar = false, incluir, margen = 36, onFoto, className, children }: Props) {
  const inicio: [number, number] = centro ?? (posicion ? [posicion.lat, posicion.lng] : [3.4516, -76.532]); // Cali por defecto
  const linea = ruta.map((p) => [p.lat, p.lng] as [number, number]);

  return (
    <MapContainer center={inicio} zoom={16} zoomControl={false} attributionControl className={`mapa ${className ?? ''}`}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      <AjustarTamano />
      {seguir && <Seguir posicion={posicion ?? null} seguir={seguir} />}
      {encuadrar && <Encuadrar puntos={incluir ?? ruta} margen={margen} />}

      {linea.length > 1 && (
        <>
          <Polyline positions={linea} pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.9 }} />
          <Polyline positions={linea} pathOptions={{ color: '#1F6F4A', weight: 5 }} />
        </>
      )}
      {encuadrar && linea.length > 0 && (
        <>
          <CircleMarker center={linea[0]} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: '#1F6F4A', fillOpacity: 1 }} />
          <CircleMarker center={linea[linea.length - 1]} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: '#FF6B2C', fillOpacity: 1 }} />
        </>
      )}

      {fotos.map((f) => (
        <Marker key={f.id} position={[f.lat, f.lng]} icon={iconoFoto} eventHandlers={{ click: () => onFoto?.(f) }} />
      ))}

      {posicion && (
        <>
          <CircleMarker
            center={[posicion.lat, posicion.lng]}
            radius={Math.min(60, Math.max(14, posicion.precision / 2))}
            pathOptions={{ stroke: false, fillColor: '#FF6B2C', fillOpacity: 0.15 }}
          />
          <CircleMarker
            center={[posicion.lat, posicion.lng]}
            radius={8}
            pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#FF6B2C', fillOpacity: 1 }}
          />
        </>
      )}
      {children}
    </MapContainer>
  );
}
