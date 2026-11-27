/** Banco de palabras del juego. `alias` son respuestas que también se aceptan. */
export interface Palabra {
  texto: string;
  alias?: string[];
}

export interface Categoria {
  id: string;
  nombre: string;
  emoji: string;
  palabras: Palabra[];
}

export const CATEGORIAS: Categoria[] = [
  {
    id: 'animales',
    nombre: 'Animales',
    emoji: '🐾',
    palabras: [
      { texto: 'gato', alias: ['gatito', 'michi', 'cat'] },
      { texto: 'perro', alias: ['perrito', 'dog'] },
      { texto: 'pato', alias: ['duck'] },
      { texto: 'panda' },
      { texto: 'mono', alias: ['chango', 'monkey'] },
      { texto: 'caballo', alias: ['horse'] },
      { texto: 'pingüino', alias: ['penguin'] },
      { texto: 'tortuga', alias: ['turtle'] },
      { texto: 'conejo', alias: ['bunny', 'rabbit'] },
      { texto: 'león', alias: ['lion'] },
      { texto: 'tiburón', alias: ['shark'] },
      { texto: 'búho', alias: ['lechuza', 'owl'] },
    ],
  },
  {
    id: 'emociones',
    nombre: 'Emociones',
    emoji: '🎭',
    palabras: [
      { texto: 'feliz', alias: ['felicidad', 'alegre', 'alegría', 'happy'] },
      { texto: 'triste', alias: ['tristeza', 'sad'] },
      { texto: 'enojado', alias: ['enojo', 'bravo', 'furioso', 'angry'] },
      { texto: 'sorpresa', alias: ['sorprendido', 'wow', 'surprised'] },
      { texto: 'miedo', alias: ['asustado', 'susto', 'scared'] },
      { texto: 'risa', alias: ['reír', 'carcajada', 'laugh'] },
      { texto: 'llorar', alias: ['llanto', 'cry'] },
      { texto: 'amor', alias: ['enamorado', 'love'] },
      { texto: 'aburrido', alias: ['aburrimiento', 'bored'] },
      { texto: 'confundido', alias: ['confusión', 'confused'] },
    ],
  },
  {
    id: 'deportes',
    nombre: 'Deportes',
    emoji: '⚽',
    palabras: [
      { texto: 'fútbol', alias: ['soccer', 'football'] },
      { texto: 'baloncesto', alias: ['basketball', 'basket', 'básquet'] },
      { texto: 'tenis', alias: ['tennis'] },
      { texto: 'natación', alias: ['nadar', 'swimming'] },
      { texto: 'boxeo', alias: ['boxing'] },
      { texto: 'ciclismo', alias: ['bicicleta', 'cycling'] },
      { texto: 'golf' },
      { texto: 'surf', alias: ['surfear', 'surfing'] },
      { texto: 'béisbol', alias: ['baseball'] },
      { texto: 'patinaje', alias: ['patinar', 'skate', 'skateboarding'] },
    ],
  },
  {
    id: 'comida',
    nombre: 'Comida',
    emoji: '🍕',
    palabras: [
      { texto: 'pizza' },
      { texto: 'hamburguesa', alias: ['burger', 'hamburger'] },
      { texto: 'helado', alias: ['ice cream'] },
      { texto: 'café', alias: ['coffee', 'tinto'] },
      { texto: 'tacos', alias: ['taco'] },
      { texto: 'sushi' },
      { texto: 'chocolate' },
      { texto: 'pastel', alias: ['torta', 'cake', 'ponqué'] },
      { texto: 'palomitas', alias: ['crispetas', 'popcorn', 'cotufas'] },
      { texto: 'donas', alias: ['dona', 'donut', 'donuts'] },
    ],
  },
  {
    id: 'acciones',
    nombre: 'Acciones',
    emoji: '🕺',
    palabras: [
      { texto: 'bailar', alias: ['baile', 'dance'] },
      { texto: 'dormir', alias: ['sueño', 'dormido', 'sleep'] },
      { texto: 'correr', alias: ['run', 'running'] },
      { texto: 'cocinar', alias: ['cocina', 'cooking'] },
      { texto: 'aplaudir', alias: ['aplausos', 'aplauso', 'clap'] },
      { texto: 'saltar', alias: ['salto', 'jump'] },
      { texto: 'cantar', alias: ['canto', 'sing'] },
      { texto: 'comer', alias: ['eat', 'eating'] },
      { texto: 'gritar', alias: ['grito', 'scream'] },
      { texto: 'abrazar', alias: ['abrazo', 'hug'] },
    ],
  },
];

/** Mezcla todas las categorías */
export const TODAS: Categoria = {
  id: 'todas',
  nombre: 'Todo mezclado',
  emoji: '🎲',
  palabras: CATEGORIAS.flatMap((c) => c.palabras),
};
