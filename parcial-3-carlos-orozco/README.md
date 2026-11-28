<div align="center">

# Parcial 3 — GLADYS

**G**uardianes **L**ocales de **Á**reas **D**añadas **Y** **S**enderos

![Ionic](https://img.shields.io/badge/Ionic-9_+_React-3880FF?logo=ionic&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_+_Postgres-3ECF8E?logo=supabase&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-mapa-199900?logo=leaflet&logoColor=white)
![Open-Meteo](https://img.shields.io/badge/Open--Meteo-clima_+_elevación-FF8F2E)
![Realtime](https://img.shields.io/badge/Supabase-Realtime-3ECF8E?logo=supabase&logoColor=white)

**Carlos Andrés Orozco Caicedo** · Desarrollo de Software para Plataformas Móviles · UAO

</div>

---

**🔗 Demo en vivo:** https://gladys-campus.vercel.app

App móvil en Ionic + React para reportar puntos del campus que necesitan atención (un sendero bloqueado, una zona inundada, una luminaria dañada). Cada reporte guarda la **ubicación del dispositivo**, una **lectura del acelerómetro** y el **clima del punto** (Open-Meteo), y queda en **Supabase** para verlo luego en el mapa.

## Pestañas

| Explorar | Actividad | Mi cuenta |
|---|---|---|
| Mapa a pantalla completa, filtros (Todos · Míos · categorías), clima de tu punto, zoom, centrar en mí, círculo de precisión del GPS e indicador **En vivo** | Lista con buscador (ignora tildes), filtros, orden por **recientes** o **cercanos a mí** (distancia Haversine), deslizar para recargar | Tus estadísticas (reportes, aporte al campus, barras por categoría), tus últimos reportes, editar tu nombre y cerrar sesión |

## Como una app real

- **Tiempo real** (Supabase Realtime, `postgres_changes`): lo que se crea, edita o elimina en un celular aparece en los demás sin recargar. Si otra persona reporta, sale un aviso con botón **Ver**. Al volver a la app se resincroniza.
- **Validación de la comunidad**: cualquiera vota “Sigue ahí” o “Ya se arregló”; con 3 confirmaciones (o la del autor) el reporte pasa a **Resuelto** y se atenúa en el mapa (`hooks/useVotos.ts`, `supabase/migracion-03-validacion-comunidad.sql`).
- **Confirmación** grande y animada al enviar un reporte (con "Ver detalle").
- **Editar y eliminar** tus propios reportes desde el detalle (categoría y descripción; las mediciones no se editan). Eliminar pide confirmación. Las políticas RLS impiden tocar reportes ajenos.
- Si alguien elimina el reporte que estás viendo, el detalle se cierra con aviso; si lo edita, se actualiza solo y muestra **Editado**.
- Estados vacíos, errores con **Reintentar** y avisos (toasts) en cada acción.

## Flujo

1. **Login / Registro** con Supabase Auth. La sesión queda guardada: al cerrar y abrir la app se entra directo al mapa.
2. **Mapa (Leaflet)** con un marcador por cada reporte guardado en Supabase, filtros por categoría y un panel flotante con tu punto.
3. **Ubicarme** → GPS del dispositivo → centra el mapa, pone un marcador temporal ("Estás aquí") y consulta en Open-Meteo la temperatura, la humedad y la elevación de ese punto. Si se vuelve a tocar, se consulta de nuevo para el punto nuevo.
4. **Nuevo reporte** (3 pasos):
   1. **Ubicación**: usa las coordenadas de *Ubicarme* (con clima y elevación).
   2. **Movimiento**: *Capturar movimiento* escucha el acelerómetro **3 segundos**, muestra x, y, z en vivo (barras + valores), guarda la última muestra válida y **quita el listener** al terminar.
   3. **Hallazgo**: categoría de la lista (Obstáculo, Infraestructura, Otro) + descripción breve (5–280 caracteres).
5. **Guardar reporte** solo se habilita con todo completo. Al guardar: confirmación, marcador nuevo en el mapa (con animación) y el mapa se centra en él.
6. **Tocar un marcador** → detalle con categoría, descripción, fecha, temperatura, humedad, elevación, coordenadas y la lectura del acelerómetro.
7. **Reportes en el mismo punto**: se agrupan en una burbuja con el número de reportes y un anillo con los colores de sus categorías. Al tocarla, los pines se despliegan en abanico (en espiral si son más de 8) con animación; desde el detalle se puede pasar al anterior/siguiente del mismo punto.

## Requisitos del parcial

| Requisito | Implementación |
|---|---|
| Login y Registro con Supabase | `pages/Acceso.tsx` + `context/AuthContext.tsx` (`signInWithPassword`, `signUp`, `onAuthStateChange`) |
| Mapa con Leaflet después del ingreso | `components/MapaCampus.tsx` (react-leaflet, rutas protegidas en `components/Guards.tsx`) |
| Cargar reportes de Supabase, un marcador por cada uno | `hooks/useReportes.ts` → `services/reportes.ts` (`select * order by created_at desc`) |
| Al tocar un marcador: categoría, descripción, fecha y temperatura | `components/DetalleReporte.tsx` (hoja inferior `IonModal`) |
| Ubicarme: ubicación, centrar mapa, marcador temporal | `hooks/useUbicacion.ts` (`@capacitor/geolocation`) + `VolarA` y marcador `iconoYo` en `MapaCampus.tsx` |
| Acelerómetro 3 s con x, y, z en vivo; guardar última muestra; detener escucha | `hooks/useAcelerometro.ts` (`@capacitor/motion`, `listener.remove()` al terminar) + `components/LecturaAccel.tsx` |
| Categoría predefinida + descripción | `categorias.ts` + paso 3 de `components/PanelReporte.tsx` |
| Open-Meteo: temperatura °C y humedad % con las coordenadas del dispositivo | `services/openMeteo.ts` → `current.temperature_2m` y `current.relative_humidity_2m` |
| Open-Meteo `/v1/elevation` mostrada en el detalle | `obtenerElevacion()` en `services/openMeteo.ts`; se guarda en `elevacion_m` y se muestra en el detalle |
| Re-consultar el clima al volver a tocar Ubicarme | `ubicarme()` en `pages/Mapa.tsx` llama `clima.consultar()` cada vez (`hooks/useClima.ts` cancela la consulta anterior con `AbortController`) |
| Tabla `reportes` con todos los campos | `supabase/schema.sql` (con RLS) |
| Guardar SOLO con datos completos | `faltantes` en `pages/Mapa.tsx` deshabilita el botón y `guardarReporte()` vuelve a validar. La BD también valida (`not null`, `check`) |
| Confirmación + marcador tras guardar , marcador nuevo animado y el mapa vuela hasta él |
| Reportes persisten al reabrir la app | Sesión en `localStorage` (supabase-js) + recarga desde Supabase al entrar al mapa |
| Mensaje y reintentar: permiso de ubicación negado, clima o guardado fallido | Avisos con botón **Reintentar** en el panel y en el mapa + toasts con **Reintentar** (también si falla la carga de reportes) |
| Varios reportes en el mismo punto | `agrupar()` y `GrupoMarcadores` en `components/MapaCampus.tsx` (agrupación por distancia en pantalla + abanico animado) y navegación en `DetalleReporte.tsx` |
| Tiempo real, editar y eliminar | `hooks/useReportes.ts` (canal Realtime), `services/reportes.ts`, `components/DetalleReporte.tsx`, `supabase/migracion-02-…sql` |
| UI diferente a la de Ionic por defecto | `theme/app.css`: tipografía Instrument Sans + Geist Mono, paleta propia (tinta, papel, lima), HUD flotante, pines por categoría, hojas inferiores, pasos con progreso |

### Tabla `reportes`

| Datos | Campos |
|---|---|
| Identificación | `id`, `created_at`, `user_id` |
| Reporte | `categoria`, `descripcion` |
| Ubicación | `latitud`, `longitud` |
| Acelerómetro | `accel_x`, `accel_y`, `accel_z` |
| Clima | `temperatura_c`, `humedad_pct` |
| Extra | `elevacion_m` (para mostrar la elevación en el detalle) |

Políticas RLS: cualquier usuario con sesión **lee** todos los reportes del campus; cada usuario solo puede **crear, editar y eliminar** los suyos. `updated_at` marca los editados.

## Configurar Supabase

1. [Supabase](https://supabase.com/dashboard) → tu proyecto → **SQL Editor** → pega `supabase/schema.sql` → **Run** (incluye editar, eliminar y tiempo real). Luego corre `supabase/migracion-03-validacion-comunidad.sql` (votos). Si ya habías creado la tabla antes, corre las migraciones 02 y 03.
2. **Authentication → Sign In / Providers → Email**: activado. Para pruebas rápidas puedes desactivar *Confirm email* (si lo dejas activo, al registrarte la app te pide confirmar el correo antes de entrar).
3. **Project Settings → API**: copia la URL y la *publishable key* a `.env` (plantilla en `.env.example`).

## Cómo correrla

```bash
npm install
npm run dev
```

En el navegador del PC funcionan el login, el mapa, *Ubicarme* y Open-Meteo. El acelerómetro necesita un celular.

### Probar en el celular sin instalar

```bash
npm run dev
cloudflared tunnel --url http://localhost:5173
```

Abre la URL `https://xxxx.trycloudflare.com` en el celular (el GPS y el acelerómetro del navegador exigen HTTPS). En iPhone, Safari pide permiso de movimiento al tocar *Capturar movimiento*.

### Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Los permisos de ubicación e internet están en `android/app/src/main/AndroidManifest.xml`.

## Estructura

```text
supabase/schema.sql           → tabla reportes + políticas RLS
src/
├── categorias.ts             → lista predefinida (Obstáculo, Infraestructura, Otro)
├── lib/supabase.ts           → cliente de Supabase (sesión persistente)
├── services/
│   ├── openMeteo.ts          → /v1/forecast (temp + humedad) y /v1/elevation
│   └── reportes.ts           → listar / crear en Supabase + mensajes de error
├── hooks/
│   ├── useUbicacion.ts       → GPS bajo demanda (Ubicarme) y permiso negado
│   ├── useClima.ts           → clima + elevación del punto, reintentar
│   ├── useAcelerometro.ts    → captura de 3 s con @capacitor/motion
│   └── useReportes.ts        → carga y guardado de reportes
├── context/AuthContext.tsx   → sesión, login, registro, logout
├── components/
│   ├── MapaCampus.tsx        → Leaflet, pines por categoría, marcador temporal
│   ├── PanelReporte.tsx      → los 3 pasos del reporte
│   ├── DetalleReporte.tsx    → detalle al tocar un marcador
│   ├── ClimaPunto.tsx        → temperatura · humedad · elevación
│   ├── LecturaAccel.tsx      → barras x, y, z
│   └── Guards.tsx            → rutas privadas / públicas
├── pages/ Acceso (login + registro)  Mapa
└── theme/app.css             → diseño propio
```

## Capturas

| Login | Registro | Mapa con reportes |
|---|---|---|
| ![Login](screenshots/01-login.png) | ![Registro](screenshots/02-registro.png) | ![Mapa](screenshots/03-mapa.png) |

| Ubicarme + clima + reportes agrupados | Acelerómetro en vivo (iPhone) | Movimiento capturado |
|---|---|---|
| ![Ubicarme](screenshots/04-ubicarme.png) | ![Movimiento](screenshots/05-movimiento.png) | ![Capturado](screenshots/06-reporte-completo.png) |

| Guardado | Detalle (navegar reportes del mismo punto) | Tabla en Supabase |
|---|---|---|
| ![Guardado](screenshots/07-guardado.png) | ![Detalle](screenshots/08-detalle.png) | ![Supabase](screenshots/09-supabase.png) |

| Lista de reportes | Perfil | Editar | Editado |
|---|---|---|---|
| ![Lista](screenshots/11-lista.png) | ![Perfil](screenshots/12-perfil.png) | ![Editar](screenshots/13-editar.png) | ![Editado](screenshots/14-editado.png) |

| PC sin acelerómetro: aviso y botón Guardar deshabilitado |
|---|
| ![PC sin sensor](screenshots/10-pc-sin-sensor.png) |

---

<div align="center">

♡ *En memoria de Gladys*

</div>
