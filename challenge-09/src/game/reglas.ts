import type { Palabra } from './palabras';

export const RONDAS_POR_PARTIDA = 8;
export const MAX_INTENTOS = 3;
export const MAX_GIFS = 3;

/** Puntos según el intento en que se acierta */
export const PUNTOS_POR_INTENTO = [100, 60, 30];
export const COSTO_PISTA_GIF = 15;
export const COSTO_PISTA_LETRA = 20;
export const PUNTOS_MINIMOS = 10;

/** Minúsculas, sin tildes ni espacios extra: "Fútbol " → "futbol" */
export function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zñ0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Distancia de Levenshtein: cuántas letras hay que cambiar para pasar de a a b */
export function distancia(a: string, b: string) {
  const fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = temp;
    }
  }
  return fila[b.length];
}

export type Resultado = 'correcto' | 'casi' | 'incorrecto';

/**
 * Compara el intento con la palabra secreta y sus alias.
 * Acepta un error de tipeo en palabras de 5 letras o más.
 * Si está a 2 letras, avisa que estuvo cerca.
 */
export function evaluar(intento: string, palabra: Palabra): Resultado {
  const t = normalizar(intento);
  if (!t) return 'incorrecto';
  const validas = [palabra.texto, ...(palabra.alias ?? [])].map(normalizar);

  let mejor = Infinity;
  for (const v of validas) {
    if (t === v) return 'correcto';
    const d = distancia(t, v);
    if (d === 1 && v.length >= 5) return 'correcto';
    mejor = Math.min(mejor, d);
  }
  return mejor <= 2 ? 'casi' : 'incorrecto';
}

/** Puntos que gana la ronda según el intento y las pistas usadas */
export function calcularPuntos(intento: number, gifsExtra: number, letras: number) {
  const base = PUNTOS_POR_INTENTO[intento] ?? 0;
  return Math.max(PUNTOS_MINIMOS, base - gifsExtra * COSTO_PISTA_GIF - letras * COSTO_PISTA_LETRA);
}

/** Bonus por racha: +10 por cada acierto seguido desde el segundo */
export function bonusRacha(racha: number) {
  return racha >= 2 ? (racha - 1) * 10 : 0;
}

/** Elige `n` elementos al azar sin repetir */
export function elegirAlAzar<T>(lista: T[], n: number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}

/**
 * Orden en que se revelan las letras: primero la inicial, luego las demás al azar.
 * Los espacios no cuentan como letra.
 */
export function ordenDeLetras(palabra: string) {
  const indices = [...palabra].map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i > 0);
  return [0, ...elegirAlAzar(indices, indices.length)];
}
