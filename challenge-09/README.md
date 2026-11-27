<div align="center">

# Challenge 09 — GifScout: Adivina el GIF

![Ionic](https://img.shields.io/badge/Ionic-9-3880FF?logo=ionic&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-5A29E4?logo=axios&logoColor=white)
![GIPHY](https://img.shields.io/badge/GIPHY_API-000000?logo=giphy&logoColor=white)

</div>

---

Juego en Ionic React construido sobre la **API de búsqueda de GIPHY**: la app busca una palabra secreta, te muestra el GIF y tienes que escribir cuál es. Incluye además un modo **Explorar** para buscar GIFs libremente y una pestaña de **Favoritos**.

## Requisitos del challenge

| Requisito | Implementación |
|---|---|
| Cuenta y App en developers.giphy.com | API key en `.env` (ver abajo) |
| Buscar escribiendo en un input y mostrar los GIFs | **Explorar** (`pages/Buscar.tsx`): `IonSearchbar` + grilla de resultados. **Jugar** (`pages/Jugar.tsx`): `IonInput` para escribir la respuesta |
| API key en variables de entorno | `VITE_GIPHY_API_KEY` en `.env`, leída en `lib/giphy.ts` |
| Usar la API de búsqueda de GIPHY | `services/gifs.ts` → `GET /v1/gifs/search` (cada ronda del juego y el buscador) |
| Fetch / Axios para llamar la API | Instancia `axios.create` con interceptores en `lib/giphy.ts` |

## Cómo se juega

1. Eliges una categoría: Animales, Emociones, Deportes, Comida, Acciones o todo mezclado.
2. En cada ronda la app busca la palabra secreta en GIPHY y muestra un GIF, sin título para no delatar la respuesta.
3. Tienes **3 intentos** para escribirla. Las tildes no importan, se acepta un error de tipeo en palabras largas y también sinónimos (*michi*, *crispetas*, *tinto*…).
4. Si estás a una o dos letras, la app te dice **"¡Casi!"**.
5. Puedes pedir pistas: **otro GIF** de la misma búsqueda (−15) o **una letra** (−20).
6. Al terminar las **8 rondas** ves tu puntaje, aciertos y racha. El récord queda guardado.

| Puntaje | |
|---|---|
| Acierto en el 1.º / 2.º / 3.º intento | 100 / 60 / 30 |
| Pista de GIF / de letra | −15 / −20 |
| Racha | +10 extra por cada acierto seguido |
| Mínimo por acierto | 10 |

## Temas de la clase aplicados

- **Instancia de Axios** (`axios.create`): una sola para GIPHY, con `baseURL`, `timeout` y `headers`.
- **Interceptor de petición**: agrega `api_key` y `lang` a todas las llamadas.
- **Interceptor de respuesta**: convierte `401/403`, `429`, `5xx` y el timeout en mensajes claros.
- **Cancelación con `AbortController`**: si sales de la partida o cambias la búsqueda, la petición pendiente se cancela.
- **Custom hooks**: `useJuego` (lógica de la partida), `useGifs` (búsqueda con paginación, como el `useFetch` de la clase), `useDebounce`, `useRecord`.
- **Context + localStorage** para favoritos y récords.

## Funcionalidades

**Jugar**
- 6 categorías con más de 50 palabras y sus sinónimos.
- Comparación tolerante: sin tildes, con sinónimos y con distancia de Levenshtein para errores de tipeo.
- Pistas de GIF y de letra, vidas, racha 🔥, barra de progreso y marcador.
- Guardar en favoritos el GIF de la ronda.
- Pantalla final con veredicto y aviso de nuevo récord.

**Explorar**
- Búsqueda en vivo con debounce, tendencias cuando el buscador está vacío y chips con las búsquedas populares de GIPHY.
- Filtro G / PG / PG-13, scroll infinito, pull to refresh y detalle en modal (copiar enlace, compartir, abrir en GIPHY).

**Favoritos**
- Grilla con los GIFs guardados, que siguen ahí al cerrar la app.

## Diseño

Paleta creada con el **Ionic Color Generator** (clase de Diseño UI): verde lima `#C8FF2E` como `primary` y magenta `#FF3D7F` como `secondary`, sobre fondo grafito. Tipografías *Space Grotesk* y *JetBrains Mono*. Las casillas de la palabra, las vidas y las animaciones de acierto y error le dan feedback inmediato al jugador.

## Configurar la API key

1. Entra a <https://developers.giphy.com/> → **Create an Account**.
2. En el **Dashboard** → **Create an App** → elige **API** → ponle nombre y descripción.
3. Copia la **API Key**.
4. Copia `.env.example` como `.env` y pega la key:

```env
VITE_GIPHY_API_KEY=tu_api_key
```

> El `.env` está en el `.gitignore`, así que la key no se sube al repositorio.

## Cómo correrla

```bash
npm install
npm run dev
```

Si cambias el `.env`, reinicia `npm run dev` para que Vite lo lea.

Para Android:

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

## Estructura

```text
src/
├── lib/giphy.ts               → instancia de Axios + interceptores (api_key, errores)
├── services/gifs.ts           → buscarGifs, gifsTendencia, busquedasPopulares
├── game/
│   ├── palabras.ts            → categorías, palabras y sinónimos
│   └── reglas.ts              → puntaje, normalizar, Levenshtein, evaluar intento
├── hooks/
│   ├── useJuego.ts            → estado de la partida: rondas, intentos, pistas, racha
│   ├── useRecord.ts           → récords en localStorage
│   ├── useGifs.ts             → búsqueda con paginación y cancelación (Explorar)
│   ├── useDebounce.ts         → espera a que el usuario deje de escribir
│   ├── useSugerencias.ts      → búsquedas populares para los chips
│   └── useFavoritos.ts        → acceso al contexto de favoritos
├── context/FavoritosContext.tsx
├── components/
│   ├── juego/ PantallaInicio  Marcador  GifsRonda  PistaPalabra  PantallaFin
│   └── GifGrid  GifCard  GifModal  Sugerencias  EstadoVacio
├── pages/ Jugar  Buscar (Explorar)  Favoritos
└── theme/ variables.css (Color Generator)  app.css  juego.css
```

<div align="center">

**Powered by GIPHY**

Carlos Orozco · Desarrollo de Software para Plataformas Móviles · UAO

</div>
