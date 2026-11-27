<div align="center">

# Challenge 10 — Rastro: mapas + sensores

![Ionic](https://img.shields.io/badge/Ionic-9-3880FF?logo=ionic&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?logo=leaflet&logoColor=white)
![OpenCage](https://img.shields.io/badge/OpenCage-Geocoding-FF6B2C)
![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?logo=openstreetmap&logoColor=white)

</div>

---

App de mapas en Ionic React que registra tus recorridos con el GPS y combina **ocho sensores y APIs** para que el tracking sea inteligente: se pausa solo cuando te quedas quieto, avisa si vas rápido o te quedas sin conexión, se detiene con batería baja y guarda cada recorrido en un **archivo JSON por día**.

> En la diapositiva de la Clase 10 (*APIs & Maps*) este reto aparece como **"Challenge 08"**. Como el Challenge 08 de este repositorio es el de Supabase (Clase 09), este se entrega como **Challenge 10**.

## Requisitos del challenge

El enunciado pide completar la app de mapas usando distintos sensores, con varios ejemplos. Estos son los que se implementaron:

| Ejemplo del enunciado | Implementación |
|---|---|
| Revisar si hay wifi para obtener la dirección actual y mostrar el mapa | `useRed` (`@capacitor/network`) + `useDireccion`: consulta OpenCage solo con conexión (opcional: solo con wifi) |
| Detectar si el celular se mueve para iniciar / detener el tracking | `useMovimiento` (`@capacitor/motion`, acelerómetro): **pausa automática** al quedarte quieto y **reanuda** al moverte |
| Guardar el tracking en un archivo JSON y una página de historial por día | `services/almacenamiento.ts` (`@capacitor/filesystem`): `recorridos/AAAA-MM-DD.json` + página **Historial** |
| Tomar una foto y ponerle la ubicación como marca de agua | `useCamara` (`@capacitor/camera`) + `helpers/marcaDeAgua.ts` (canvas): coordenadas, dirección y fecha |
| Vibrar al iniciar el tracking | `useVibracion` (`@capacitor/haptics`) |
| Detener el tracking con batería baja | `useBateria` (`@capacitor/device`): se detiene y guarda al 15 % (configurable) si no está cargando |
| Notificaciones inteligentes: mucho tiempo sin moverse, sin conexión, movimiento rápido | `useNotificaciones` (`@capacitor/local-notifications`) + reglas en `TrackingContext` |
| Mostrar lugares cercanos | Página **Cerca**: dirección con OpenCage + lugares por categoría con OpenStreetMap (Overpass API) |

Además: `useUbicacion` con `getCurrentPosition` + `watchPosition` (como el hook `useGeolocation` de la clase) y mapa con `react-leaflet`.

## Funcionalidades

**Ruta**
- Mapa en vivo con tu posición, círculo de precisión y la línea del recorrido.
- Fila de sensores: precisión del GPS, wifi / datos / sin red, en movimiento / quieto y batería.
- Dirección actual (calle, barrio, ciudad) con OpenCage. Solo se vuelve a consultar si te mueves más de 60 m, para cuidar el límite de la API.
- Iniciar, pausar, reanudar y terminar, con tiempo, distancia, velocidad y fotos en vivo.
- Foto con ubicación: se guarda en el dispositivo con la marca de agua y aparece como 📷 en el mapa.
- Lista de avisos recientes y autoguardado cada 30 s, para no perder el recorrido si se cierra la app.
- Ajustes: pausa automática, dirección solo con wifi, minutos quieto, velocidad máxima y batería mínima.

**Cerca**
- Lugares a menos de 800 m por categoría: comida, salud, cajeros, tiendas y transporte.
- Numerados en el mapa y en la lista, ordenados por distancia, con botón para abrir la ruta a pie.

**Historial**
- Navega entre los días que tienen archivo (`recorridos/2026-11-27.json`).
- Resumen del día, miniatura del mapa de cada recorrido y motivo de cierre (por ejemplo *batería baja*).
- Detalle con el mapa completo (inicio en verde, fin en naranja), fotos con marca de agua y opción de eliminar.
- Botón para **ver el JSON del día** tal como quedó guardado.

## Reglas inteligentes

| Situación | Qué hace la app |
|---|---|
| Inicias un recorrido | Vibra y envía una notificación |
| Llevas *N* minutos sin moverte (acelerómetro + GPS) | Notifica y, si la pausa automática está activa, pausa |
| Vuelves a moverte (acelerómetro o te alejas 25 m) | Reanuda sola |
| Vas por encima de la velocidad configurada | Notifica "Vas rápido" (máx. una vez cada 2 min) |
| Te quedas sin conexión | Notifica; el tracking sigue guardando en el celular |
| La batería baja del mínimo y no está cargando | Detiene el tracking, guarda el recorrido y notifica |

## Formato del archivo JSON

```json
[
  {
    "id": "mwziz3i4g7998",
    "dia": "2026-11-27",
    "inicio": 1795813200000,
    "fin": 1795813257000,
    "distancia": 269.4,
    "motivo": "manual",
    "puntos": [{ "lat": 3.3756, "lng": -76.533, "t": 1795813200000, "precision": 12, "velocidad": null }],
    "fotos": [{ "id": "…", "t": 1795813230000, "lat": 3.37776, "lng": -76.53257, "direccion": "Calle 25 # 115-85, Valle del Lili, Cali", "archivo": "fotos/….jpg" }]
  }
]
```

## Configurar la API key de OpenCage

1. Entra a <https://opencagedata.com/> → **Sign up** (plan gratuito: 2.500 consultas al día).
2. En el **Dashboard** → **Geocoding API** → copia la **API key**.
3. Copia `.env.example` como `.env` y pega la key:

```env
VITE_OPENCAGE_KEY=tu_api_key
```

Los lugares cercanos usan la Overpass API de OpenStreetMap, que no necesita key.

## Cómo correrla

```bash
npm install
npm run dev
```

En el navegador, el GPS, la red, la batería, las notificaciones, la cámara y el almacenamiento funcionan. El **acelerómetro** solo da datos en el celular. Para probarla en el celular sin instalarla, puedes abrirla con un túnel (`cloudflared tunnel --url http://localhost:5173`).

Para Android:

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

## Diseño

Estética de **mapa topográfico**: fondo papel `#F6F1E7`, verde bosque `#1F6F4A` como `primary` y naranja señal `#FF6B2C` como `secondary` (paleta del **Ionic Color Generator**). Tipografías *Sora* e *IBM Plex Mono*. El mapa ocupa toda la pantalla y los controles viven en un panel inferior. En pantallas anchas el panel flota a la derecha.

## Estructura

```text
src/
├── context/TrackingContext.tsx   → estado del recorrido + reglas inteligentes
├── hooks/
│   ├── useUbicacion.ts           → GPS (getCurrentPosition + watchPosition)
│   ├── useRed.ts                 → wifi / datos / sin conexión
│   ├── useMovimiento.ts          → acelerómetro: ¿en movimiento o quieto?
│   ├── useBateria.ts             → nivel y carga
│   ├── useVibracion.ts           → haptics
│   ├── useNotificaciones.ts      → notificaciones locales
│   ├── useCamara.ts              → foto
│   ├── useDireccion.ts           → dirección con OpenCage (cuida el límite)
│   ├── useAjustes.ts             → ajustes en localStorage
│   └── useTracking.ts            → acceso al contexto
├── services/
│   ├── opencage.ts               → geocodificación inversa (fetch)
│   ├── lugares.ts                → lugares cercanos (Overpass / OSM)
│   └── almacenamiento.ts         → JSON por día y fotos con Filesystem
├── helpers/ geo.ts (Haversine, velocidad)  formato.ts  marcaDeAgua.ts (canvas)
├── components/ Mapa  Sensores  FotoVisor  Ajustes
├── pages/ Ruta  Cerca  Historial
└── theme/ variables.css (Color Generator)  app.css
```

<div align="center">

Mapas © OpenStreetMap · Geocoding por OpenCage

Carlos Orozco · Desarrollo de Software para Plataformas Móviles · UAO

</div>
