import axios from 'axios';
import { useCallback, useRef, useState } from 'react';
import { CATEGORIAS, TODAS, type Categoria, type Palabra } from '../game/palabras';
import {
  bonusRacha,
  calcularPuntos,
  elegirAlAzar,
  evaluar,
  MAX_GIFS,
  MAX_INTENTOS,
  ordenDeLetras,
  RONDAS_POR_PARTIDA,
  type Resultado,
} from '../game/reglas';
import { buscarGifs } from '../services/gifs';
import type { Gif } from '../types';
import { useRecord } from './useRecord';

export type Fase = 'inicio' | 'cargando' | 'jugando' | 'acierto' | 'fallo' | 'fin' | 'error';

export interface IntentoHecho {
  texto: string;
  resultado: Resultado;
}

/**
 * Lógica de "Adivina el GIF".
 * Cada ronda busca la palabra secreta en GIPHY (GET /gifs/search) y muestra GIFs
 * sin título. El jugador tiene 3 intentos y puede pedir pistas a cambio de puntos.
 */
export function useJuego() {
  const { record, registrar } = useRecord();

  const [fase, setFase] = useState<Fase>('inicio');
  const [categoria, setCategoria] = useState<Categoria>(TODAS);
  const [ronda, setRonda] = useState(0);
  const [palabra, setPalabra] = useState<Palabra | null>(null);
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [visibles, setVisibles] = useState(1);
  const [letras, setLetras] = useState<number[]>([]);
  const [intentos, setIntentos] = useState<IntentoHecho[]>([]);
  const [puntos, setPuntos] = useState(0);
  const [ganadoRonda, setGanadoRonda] = useState(0);
  const [racha, setRacha] = useState(0);
  const [mejorRachaPartida, setMejorRachaPartida] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [nuevoRecord, setNuevoRecord] = useState(false);
  const [error, setError] = useState('');

  const pendientes = useRef<Palabra[]>([]);
  const ordenLetras = useRef<number[]>([]);
  const control = useRef<AbortController | null>(null);

  /** Busca la palabra en GIPHY y elige 3 GIFs al azar entre los primeros resultados */
  const cargarRonda = useCallback(async (p: Palabra) => {
    control.current?.abort();
    const c = new AbortController();
    control.current = c;

    setFase('cargando');
    setPalabra(p);
    setGifs([]);
    setVisibles(1);
    setLetras([]);
    setIntentos([]);
    setGanadoRonda(0);
    ordenLetras.current = ordenDeLetras(p.texto);

    try {
      const res = await buscarGifs(p.texto, { rating: 'g', signal: c.signal });
      const elegidos = elegirAlAzar(res.data.slice(0, 18), MAX_GIFS);
      if (elegidos.length === 0) throw new Error('GIPHY no devolvió GIFs para esta ronda.');
      setGifs(elegidos);
      setFase('jugando');
    } catch (e) {
      if (axios.isCancel(e)) return;
      setError((e as Error).message);
      setFase('error');
    }
  }, []);

  const empezar = useCallback(
    (cat: Categoria = TODAS) => {
      setCategoria(cat);
      pendientes.current = elegirAlAzar(cat.palabras, RONDAS_POR_PARTIDA);
      setRonda(1);
      setPuntos(0);
      setRacha(0);
      setMejorRachaPartida(0);
      setAciertos(0);
      setNuevoRecord(false);
      setError('');
      cargarRonda(pendientes.current[0]);
    },
    [cargarRonda],
  );

  const adivinar = useCallback(
    (texto: string): Resultado | null => {
      if (fase !== 'jugando' || !palabra || !texto.trim()) return null;
      const resultado = evaluar(texto, palabra);
      const hechos = [...intentos, { texto: texto.trim(), resultado }];
      setIntentos(hechos);

      if (resultado === 'correcto') {
        const nuevaRacha = racha + 1;
        const ganado = calcularPuntos(hechos.length - 1, visibles - 1, letras.length) + bonusRacha(nuevaRacha);
        setRacha(nuevaRacha);
        setMejorRachaPartida((m) => Math.max(m, nuevaRacha));
        setAciertos((a) => a + 1);
        setPuntos((p) => p + ganado);
        setGanadoRonda(ganado);
        setVisibles(gifs.length);
        setFase('acierto');
      } else if (hechos.length >= MAX_INTENTOS) {
        setRacha(0);
        setVisibles(gifs.length);
        setFase('fallo');
      }
      return resultado;
    },
    [fase, palabra, intentos, racha, visibles, letras.length, gifs.length],
  );

  const pistaGif = useCallback(() => {
    if (fase === 'jugando') setVisibles((v) => Math.min(v + 1, gifs.length));
  }, [fase, gifs.length]);

  const pistaLetra = useCallback(() => {
    if (fase !== 'jugando' || !palabra) return;
    setLetras((l) => {
      // Siempre se deja al menos una letra oculta
      const totalLetras = palabra.texto.replace(/ /g, '').length;
      if (l.length >= totalLetras - 1) return l;
      return [...l, ordenLetras.current[l.length]];
    });
  }, [fase, palabra]);

  const rendirse = useCallback(() => {
    if (fase !== 'jugando') return;
    setRacha(0);
    setVisibles(gifs.length);
    setFase('fallo');
  }, [fase, gifs.length]);

  const siguiente = useCallback(() => {
    if (ronda >= RONDAS_POR_PARTIDA) {
      setNuevoRecord(registrar(puntos, mejorRachaPartida));
      setFase('fin');
      return;
    }
    setRonda((r) => r + 1);
    cargarRonda(pendientes.current[ronda]);
  }, [ronda, puntos, mejorRachaPartida, registrar, cargarRonda]);

  const reintentar = useCallback(() => {
    if (palabra) cargarRonda(palabra);
  }, [palabra, cargarRonda]);

  const salir = useCallback(() => {
    control.current?.abort();
    setFase('inicio');
  }, []);

  return {
    // estado
    fase,
    categoria,
    categorias: [TODAS, ...CATEGORIAS],
    ronda,
    totalRondas: RONDAS_POR_PARTIDA,
    palabra,
    gifs,
    visibles,
    letras,
    intentos,
    intentosRestantes: MAX_INTENTOS - intentos.length,
    puntos,
    ganadoRonda,
    racha,
    mejorRachaPartida,
    aciertos,
    record,
    nuevoRecord,
    error,
    // acciones
    empezar,
    adivinar,
    pistaGif,
    pistaLetra,
    rendirse,
    siguiente,
    reintentar,
    salir,
  };
}
