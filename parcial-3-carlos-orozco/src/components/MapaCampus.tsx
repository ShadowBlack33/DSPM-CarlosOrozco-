import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { IonIcon, IonSpinner } from '@ionic/react';
import { addOutline, locateOutline, removeOutline } from 'ionicons/icons';
import { infoCategoria } from '../categorias';
import type { Punto, Reporte } from '../types';

/** UAO, Cali (centro inicial antes de "Ubicarme") */
export const CENTRO_CAMPUS: [number, number] = [3.3533, -76.5225];

export interface Foco {
  lat: number;
  lng: number;
  zoom?: number;
  /** cambia en cada petición para volver a centrar aunque sea el mismo punto */
  k: number;
}

/** Recalcula el tamaño cuando Ionic termina la animación de la página */
function AjustarTamano() {
  const map = useMap();
  useEffect(() => {
    // Si el mapa se crea con la página oculta (cambio de pestaña) queda en 0×0:
    // al tomar tamaño se recalcula y se fuerzan los tiles.
    const obs = new ResizeObserver(() => {
      const el = map.getContainer();
      if (!el.clientWidth || !el.clientHeight) return;
      map.invalidateSize({ pan: false });
      map.eachLayer((l) => (l as L.TileLayer).redraw?.());
    });
    obs.observe(map.getContainer());
    const t = setTimeout(() => map.invalidateSize(), 400);
    return () => {
      obs.disconnect();
      clearTimeout(t);
    };
  }, [map]);
  return null;
}

/** Centra el mapa con animación cada vez que cambia el foco */
function VolarA({ foco }: { foco: Foco | null }) {
  const map = useMap();
  useEffect(() => {
    if (!foco) return;
    const z = foco.zoom ?? Math.max(map.getZoom() || 17, 17);
    const el = map.getContainer();
    // Con la página oculta (cambio de pestaña) el mapa mide 0×0 y flyTo da NaN: ahí se centra sin animación
    if (!el.clientWidth || !el.clientHeight) map.setView([foco.lat, foco.lng], z, { animate: false });
    else map.flyTo([foco.lat, foco.lng], z, { duration: 0.8 });
  }, [foco?.k]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/* ───────── Agrupación ─────────
   Los reportes que quedan a menos de RADIO_PX en pantalla se juntan en una burbuja.
   Al tocarla se despliegan en abanico (o en espiral si son muchos). */

const RADIO_PX = 36;

interface Grupo {
  key: string;
  lat: number;
  lng: number;
  miembros: Reporte[];
}

function agrupar(reportes: Reporte[], map: L.Map, zoom: number): Grupo[] {
  const grupos: (Grupo & { px: L.Point })[] = [];
  for (const r of reportes) {
    const px = map.project([r.latitud, r.longitud], zoom);
    const g = grupos.find((x) => x.px.distanceTo(px) < RADIO_PX);
    if (g) g.miembros.push(r);
    else grupos.push({ key: '', lat: r.latitud, lng: r.longitud, miembros: [r], px });
  }
  return grupos.map((g) => {
    const n = g.miembros.length;
    const lat = g.miembros.reduce((s, m) => s + m.latitud, 0) / n;
    const lng = g.miembros.reduce((s, m) => s + m.longitud, 0) / n;
    return { key: g.miembros.map((m) => m.id).sort((a, b) => a - b).join('-'), lat, lng, miembros: g.miembros };
  });
}

/** Posiciones (en px, relativas al centro) para desplegar n pines */
function posiciones(n: number): { x: number; y: number }[] {
  if (n <= 8) {
    const r = Math.max(66, n * 14);
    return Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return { x: Math.round(r * Math.cos(a)), y: Math.round(r * Math.sin(a)) };
    });
  }
  // Espiral (como Leaflet.markercluster) para grupos grandes
  const out: { x: number; y: number }[] = [];
  let largo = 48;
  let a = 0;
  for (let i = 0; i < n; i++) {
    a += 50 / largo + i * 0.0005;
    out.push({ x: Math.round(largo * Math.cos(a)), y: Math.round(largo * Math.sin(a)) });
    largo += (2 * Math.PI * 7) / a;
  }
  return out;
}

function htmlPin(r: Reporte, extra = '') {
  const info = infoCategoria(r.categoria);
  return `<div class="pin pin--${info.clase} ${extra}">
            <span class="pin__body"><img src="${info.icono}" alt="" /></span>
          </div>`;
}

const cacheIconos = new Map<string, L.DivIcon>();
function iconoReporte(r: Reporte, seleccionado: boolean, nuevo: boolean, resuelto = false) {
  const clase = infoCategoria(r.categoria).clase;
  const clave = `${clase}-${seleccionado}-${nuevo}-${resuelto}`;
  let icono = cacheIconos.get(clave);
  if (!icono) {
    icono = L.divIcon({
      className: '',
      html: htmlPin(r, `${seleccionado ? 'pin--sel' : ''} ${nuevo ? 'pin--nuevo' : ''} ${resuelto ? 'pin--resuelto' : ''}`),
      iconSize: [40, 48],
      iconAnchor: [20, 46],
    });
    cacheIconos.set(clave, icono);
  }
  return icono;
}

/** Burbuja del grupo: número de reportes y un anillo con la proporción de cada categoría */
function iconoGrupo(g: Grupo, abierto: boolean, nuevo: boolean) {
  const n = g.miembros.length;
  const colores = { obst: 'var(--obst)', infra: 'var(--infra)', otro: 'var(--otro)' } as const;
  const cuenta = { obst: 0, infra: 0, otro: 0 };
  g.miembros.forEach((m) => cuenta[infoCategoria(m.categoria).clase]++);
  let acum = 0;
  const tramos = (Object.keys(cuenta) as (keyof typeof cuenta)[])
    .filter((k) => cuenta[k] > 0)
    .map((k) => {
      const ini = (acum / n) * 360;
      acum += cuenta[k];
      return `${colores[k]} ${ini}deg ${(acum / n) * 360}deg`;
    })
    .join(', ');
  return L.divIcon({
    className: '',
    html: `<button type="button" class="grupo ${abierto ? 'grupo--abierto' : ''} ${nuevo ? 'grupo--nuevo' : ''}"
             style="--anillo: conic-gradient(${tramos})" aria-label="${n} reportes en este punto">
             <span class="grupo__n">${abierto ? '×' : n}</span>
           </button>`,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  });
}

/** Patas del abanico: líneas del centro a cada pin */
function iconoPatas(pos: { x: number; y: number }[]) {
  const m = Math.max(...pos.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)))) + 8;
  const lado = m * 2;
  const lineas = pos
    .map((p, i) => `<line x1="${m}" y1="${m}" x2="${m + p.x}" y2="${m + p.y}" style="--i:${i}" />`)
    .join('');
  return L.divIcon({
    className: '',
    html: `<svg class="patas" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">${lineas}</svg>`,
    iconSize: [lado, lado],
    iconAnchor: [m, m],
  });
}

/** Pin desplegado: su centro visual (20, 22) queda en (dx, dy) y entra animado desde el centro */
function iconoDesplegado(r: Reporte, p: { x: number; y: number }, i: number, seleccionado: boolean, animar: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="abanico ${animar ? 'abanico--entra' : ''}" style="--dx:${p.x}px; --dy:${p.y}px; --i:${i}">
             ${htmlPin(r, seleccionado ? 'pin--sel' : '')}
           </div>`,
    iconSize: [40, 48],
    iconAnchor: [20 - p.x, 22 - p.y],
  });
}

interface CapaProps {
  reportes: Reporte[];
  resueltos: Set<number>;
  posicion: Punto | null;
  seleccionadoId?: number | null;
  nuevoId?: number | null;
  onSeleccionar: (r: Reporte, grupo: Reporte[]) => void;
}

function CapaReportes({ reportes, resueltos, posicion, seleccionadoId, nuevoId, onSeleccionar }: CapaProps) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const [abierto, setAbierto] = useState<string | null>(null);

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
    click: () => setAbierto(null), // tocar el mapa cierra el abanico
  });

  const grupos = useMemo(() => agrupar(reportes, map, zoom), [reportes, map, zoom]);

  // Si el grupo abierto cambió (zoom, filtro, reporte nuevo) se cierra
  useEffect(() => {
    if (abierto && !grupos.some((g) => g.key === abierto)) setAbierto(null);
  }, [grupos, abierto]);

  // Un reporte recién guardado en un punto con otros: se abre su grupo para mostrarlo
  useEffect(() => {
    if (!nuevoId) return;
    const g = grupos.find((x) => x.miembros.length > 1 && x.miembros.some((m) => m.id === nuevoId));
    if (g) setAbierto(g.key);
  }, [nuevoId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ¿Algún reporte tapa el punto del usuario? → mover la etiqueta
  const gapYo = useMemo(() => {
    if (!posicion) return null;
    const yo = map.project([posicion.lat, posicion.lng], zoom);
    const cerca = grupos.filter((g) => map.project([g.lat, g.lng], zoom).distanceTo(yo) < CERCA_PX);
    if (!cerca.length) return null;
    const abiertoCerca = cerca.find((g) => g.key === abierto);
    if (abiertoCerca) {
      const pos = posiciones(abiertoCerca.miembros.length);
      return Math.max(...pos.map((p) => p.y)) + 48; // debajo del pin más bajo del abanico
    }
    return 32; // justo debajo de la burbuja o del pin
  }, [posicion, grupos, abierto, map, zoom]);
  const icYo = useMemo(() => iconoYo(gapYo), [gapYo]);

  return (
    <>
      {/* Marcador temporal de "Ubicarme" (no se guarda); queda debajo de los reportes */}
      {posicion && <Marker key={`${posicion.lat},${posicion.lng}`} position={[posicion.lat, posicion.lng]} icon={icYo} interactive={false} zIndexOffset={-1000} />}
      {grupos.map((g) => {
        if (g.miembros.length === 1) {
          const r = g.miembros[0];
          return (
            <Marker
              key={r.id}
              position={[r.latitud, r.longitud]}
              icon={iconoReporte(r, r.id === seleccionadoId, r.id === nuevoId, resueltos.has(r.id))}
              zIndexOffset={r.id === seleccionadoId ? 1000 : 0}
              eventHandlers={{ click: () => onSeleccionar(r, [r]) }}
              title={`${r.categoria}: ${r.descripcion}`}
            />
          );
        }

        const estaAbierto = abierto === g.key;
        const tieneNuevo = g.miembros.some((m) => m.id === nuevoId);
        return (
          <GrupoMarcadores
            key={g.key}
            g={g}
            abierto={estaAbierto}
            nuevo={tieneNuevo}
            seleccionadoId={seleccionadoId}
            onAlternar={() => setAbierto(estaAbierto ? null : g.key)}
            onSeleccionar={onSeleccionar}
          />
        );
      })}
    </>
  );
}

interface GrupoProps {
  g: Grupo;
  abierto: boolean;
  nuevo: boolean;
  seleccionadoId?: number | null;
  onAlternar: () => void;
  onSeleccionar: (r: Reporte, grupo: Reporte[]) => void;
}

function GrupoMarcadores({ g, abierto, nuevo, seleccionadoId, onAlternar, onSeleccionar }: GrupoProps) {
  const n = g.miembros.length;
  const pos = useMemo(() => (abierto ? posiciones(n) : []), [abierto, n]);
  const icono = useMemo(() => iconoGrupo(g, abierto, nuevo && !abierto), [g, abierto, nuevo]);
  const patas = useMemo(() => (abierto ? iconoPatas(pos) : null), [abierto, pos]);
  return (
    <>
      {patas && <Marker position={[g.lat, g.lng]} icon={patas} interactive={false} zIndexOffset={1500} />}
      {abierto &&
        g.miembros.map((r, i) => (
          <PinDesplegado
            key={r.id}
            r={r}
            centro={[g.lat, g.lng]}
            p={pos[i]}
            i={i}
            seleccionado={r.id === seleccionadoId}
            onClick={() => onSeleccionar(r, g.miembros)}
          />
        ))}
      <Marker
        position={[g.lat, g.lng]}
        icon={icono}
        zIndexOffset={abierto ? 3000 : 500}
        eventHandlers={{ click: onAlternar }}
        title={abierto ? 'Cerrar' : `${g.miembros.length} reportes aquí — toca para verlos`}
      />
    </>
  );
}

interface PinProps {
  r: Reporte;
  centro: [number, number];
  p: { x: number; y: number };
  i: number;
  seleccionado: boolean;
  onClick: () => void;
}

/** La animación de salida solo se ve la primera vez (al seleccionar no se repite) */
function PinDesplegado({ r, centro, p, i, seleccionado, onClick }: PinProps) {
  const montado = useRef(false);
  const icono = useMemo(
    () => iconoDesplegado(r, p, i, seleccionado, !montado.current),
    [r, p, i, seleccionado],
  );
  useEffect(() => {
    montado.current = true;
  }, []);
  return (
    <Marker
      position={centro}
      icon={icono}
      zIndexOffset={seleccionado ? 2900 : 2000 + i}
      eventHandlers={{ click: onClick }}
      title={`${r.categoria}: ${r.descripcion}`}
    />
  );
}

/**
 * "Estás aquí": por defecto la etiqueta va arriba del punto. Si un reporte o un grupo
 * queda encima, se pasa abajo; si además el abanico está abierto, se aleja hasta quedar
 * fuera de él, unida al punto con una línea punteada.
 */
function iconoYo(gap: number | null) {
  const abajo = gap != null;
  return L.divIcon({
    className: '',
    html: `<div class="yo ${abajo ? 'yo--abajo' : ''}" style="--gap:${gap ?? 0}px">
             <span class="yo__pulso"></span>
             ${abajo && gap! > 30 ? '<span class="yo__linea"></span>' : ''}
             <span class="yo__punto"></span>
             <span class="yo__tag">Estás aquí</span>
           </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

const CERCA_PX = 52;

/** Zoom + centrar en mí (botones propios; los clics no llegan al mapa) */
function Controles({ onUbicar, ubicando }: { onUbicar: () => void; ubicando: boolean }) {
  const map = useMap();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, []);
  return (
    <div ref={ref} className="controles">
      <div className="controles__zoom">
        <button type="button" onClick={() => map.zoomIn()} aria-label="Acercar"><IonIcon icon={addOutline} /></button>
        <span />
        <button type="button" onClick={() => map.zoomOut()} aria-label="Alejar"><IonIcon icon={removeOutline} /></button>
      </div>
      <button type="button" className="controles__yo" onClick={onUbicar} disabled={ubicando}>
        {ubicando ? <IonSpinner name="crescent" /> : <IonIcon icon={locateOutline} />}
        <span>Ubicarme</span>
      </button>
    </div>
  );
}

interface Props {
  reportes: Reporte[];
  resueltos: Set<number>;
  posicion: Punto | null;
  onUbicar: () => void;
  ubicando: boolean;
  foco: Foco | null;
  seleccionadoId?: number | null;
  nuevoId?: number | null;
  onSeleccionar: (r: Reporte, grupo: Reporte[]) => void;
}

export default function MapaCampus({ reportes, resueltos, posicion, onUbicar, ubicando, foco, seleccionadoId, nuevoId, onSeleccionar }: Props) {
  return (
    <MapContainer center={foco ? [foco.lat, foco.lng] : CENTRO_CAMPUS} zoom={foco?.zoom ?? 17} zoomControl={false} className="mapa">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
        className="tiles"
      />
      <AjustarTamano />
      <VolarA foco={foco} />
      <Controles onUbicar={onUbicar} ubicando={ubicando} />
      {/* Círculo de precisión del GPS */}
      {posicion && (
        <Circle
          center={[posicion.lat, posicion.lng]}
          radius={Math.max(posicion.precision, 4)}
          pathOptions={{ color: '#9cc93a', weight: 1.5, fillColor: '#c8f560', fillOpacity: 0.18, dashArray: '4 5' }}
          interactive={false}
        />
      )}
      <CapaReportes reportes={reportes} resueltos={resueltos} posicion={posicion} seleccionadoId={seleccionadoId} nuevoId={nuevoId} onSeleccionar={onSeleccionar} />
    </MapContainer>
  );
}
