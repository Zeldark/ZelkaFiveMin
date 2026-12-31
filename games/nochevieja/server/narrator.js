// Frases del narrador: comentan la partida en la tele con humor de Nochevieja.
// {name} = jugador, {enemy} = enemigo, {symbol} = símbolo, {n} = número.

export const LINES = {
  start: [
    'Bienvenidos a la mazmorra. Abrigos en el guardarropa y móviles en la mano.',
    'Esta noche no se duerme: se lucha.',
    'Que alguien vigile las uvas. Y el reloj. Sobre todo el reloj.',
  ],
  stage: {
    0: ['Planta 1: el guardarropa. Huele a abrigo mojado y a peligro.', 'Primera planta. Calentad esos dedos.'],
    1: ['Planta 2: la pista de baile. Aquí nadie sale sin sudar.', 'Suena el reguetón de la mazmorra. Adelante, valientes.'],
    2: ['Última planta: la azotea. Ya se oyen las campanas a lo lejos…', 'Azotea de las Campanadas. Que no os pille el año nuevo a medias.'],
  },
  boss: [
    '¡Ojo! {enemy} os esperaba con los brazos cruzados.',
    'Ha llegado {enemy}. Todos a la vez, ¡sin miedo!',
    '{enemy} no ha venido a tomarse las uvas tranquilamente.',
  ],
  elite: ['{enemy} viene de élite. Duro, pero si cae os regala tiempo.', 'Cuidado: este {enemy} ha ido al gimnasio.'],
  event: {
    cunado: ['¡El cuñado ha vuelto! Y trae opiniones.', 'Atención: cuñado a la vista. ¿Alguien tiene Confeti?'],
    hielo: ['¡Se acaba el hielo! Esto es una emergencia nacional.', 'Sin hielo no hay fiesta. ¡Confeti, rápido!'],
    apagon: ['¡Apagón! Que nadie suelte el móvil.', 'Se va la luz… ¿quién ha enchufado la freidora?'],
    cambio: ['Cambio de sitio: id despidiéndoos de vuestras cartas.', 'Todo el mundo una silla a la izquierda. Bueno, las cartas.'],
    villancico: ['Otra vez el villancico… El siguiente enemigo se viene arriba.', 'Si suena el villancico una vez más, el monstruo se pone más duro.'],
    bano: ['Cola para el baño. Alguien se va a pasar un rato fuera.', 'El baño está ocupado. Como siempre.'],
    vecino: ['El vecino está golpeando el techo con la escoba…', '¡Que viene el vecino! Adiós a las habilidades.'],
    resaca: ['¡Resaca adelantada! El reloj va a toda pastilla.', 'Alguien se ha pasado con el cava antes de tiempo.'],
    default: ['¡Evento! Quien tenga Confeti, que lo diga ya.'],
  },
  cancelled: ['¡{name} salva la noche con confeti!', 'Evento anulado. {name}, esta ronda la pagas tú… de gratis.', 'Confeti al aire: crisis evitada gracias a {name}.'],
  applied: ['Demasiado tarde. Eso ha dolido.', 'Nadie tenía Confeti… o nadie se enteró.', 'Ay. Lo apuntamos en la lista de cosas que no han pasado.'],
  combo: ['¡Combo x{n}! Sincronía de bailarines profesionales.', '¡Combo x{n}! Así se hace, en equipo.', 'Combo x{n}. Esto ya parece una coreografía.'],
  bossDown: ['¡{enemy} ha caído! Remate de {name}.', '{name} manda a {enemy} a dormir la mona.'],
  warning: ['Quedan 30 segundos. Ni un minuto para pensar.', '¡Medio minuto! Esto se pone interesante.'],
  noOne: ['Quedan {n} segundos y nadie tiene {symbol}…', 'Faltan {symbol} y no los tiene nadie. ¡Tirad cartas a la papelera!'],
  stall: ['¿Hola? ¿Alguien tiene {symbol}?', 'El enemigo se está aburriendo. Faltan {symbol}.', 'Silencio incómodo… ¿Nadie tiene {symbol}?'],
  almost: ['¡Solo falta uno! Un {symbol} y a la calle.', 'Un {symbol} más y {enemy} se va a casa.'],
  upgrade: ['Mejora elegida por votación popular. La democracia funciona.', 'Bien votado. La mazmorra tiembla.'],
  bells: ['¡Las campanadas! Uvas preparadas…', 'Silencio todo el mundo: empiezan las campanadas.'],
  won: ['¡Feliz año nuevo, héroes! La mazmorra es vuestra.', 'Victoria. Que alguien haga una foto, esto no se repite.'],
  lost: ['Derrota… pero la noche es joven. ¿Revancha?', 'Esta vez ganó la mazmorra. ¡Otra!'],
};

export function fill(text, vars = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

/** Pasos de la práctica guiada. `until` indica qué hace avanzar al siguiente paso. */
export const GUIDE = [
  { id: 'hola', text: '👋 Mirad vuestro móvil: esas son vuestras cartas. El monstruo de la tele pide unos símbolos.', until: 'time', ms: 6000 },
  { id: 'jugar', text: '👉 Tocad en el móvil las cartas que BRILLAN. Entre todos, completad lo que pide el monstruo.', until: 'defeated' },
  { id: 'papelera', text: '🗑️ ¿Una carta no sirve? Tocad la papelera de encima para cambiarla por otra.', until: 'discard', ms: 15000 },
  { id: 'habilidad', text: '✨ En el móvil, debajo de lo que pide el enemigo, está la habilidad de vuestro héroe. Cuando brilla, ¡usadla!', until: 'ability', ms: 15000 },
  { id: 'pedir', text: '📣 Si falta algo, usad los botones «Pedir» del móvil: a quien lo tenga le vibrará.', until: 'defeated' },
  { id: 'evento', text: '⚡ ¡EVENTO! Si no se hace nada, pasa algo malo. Quien tenga CONFETI 🎊, ¡que lo toque ya!', until: 'event-done' },
  { id: 'combo', text: '⚡ Truco: si dos tiráis el MISMO símbolo a la vez, cuenta uno extra. ¡Contad 3, 2, 1!', until: 'defeated' },
  { id: 'jefe', text: '👑 ¡El jefe! Pide muchos símbolos: todos a la vez y hablando. ¡A por él!', until: 'boss-down' },
];

/** Jefes con frase grabada propia (archivo narr-jefe-<id>.mp3). */
const BOSS_VOICE = {
  'El Rey del Turrón Duro': 'rey-turron', 'La Reina de las Serpentinas': 'reina-serpentinas', 'La Bruja del Cava Caliente': 'bruja-cava',
  'El Dragón de la Traca': 'dragon-traca', 'El Último Segundo del Año': 'ultimo-segundo', 'El Gran Cotillón Viviente': 'gran-cotillon',
  'El Portero de Prácticas': 'portero-practicas', 'La Araña Reina de la Guirnalda': 'arana-reina', 'El Gran Yeti de la Nevera': 'gran-yeti',
  'Don Tictac, el Ladrón de Campanadas': 'don-tictac',
};
const SIMPLE = {
  start: 'narr-start', elite: 'narr-elite', cancelled: 'narr-evento-anulado', applied: 'narr-evento-tarde', combo: 'narr-combo',
  bossDown: 'narr-jefe-cae', warning: 'narr-aviso30', upgrade: 'narr-mejora', bells: 'narr-campanadas', won: 'narr-victoria', lost: 'narr-derrota',
};
const PLURAL_ID = { espadas: 'espadas', escudos: 'escudos', flechas: 'flechas', magia: 'magia', espada: 'espadas', escudo: 'escudos', flecha: 'flechas' };

/** Nombre del audio grabado (sin .mp3) para una frase del narrador; null si no hay grabación. */
export function voiceId(key, index, vars = {}) {
  if (SIMPLE[key]) return `${SIMPLE[key]}-${index + 1}`;
  if (key.startsWith('stage.')) return `narr-planta${Number(key.split('.')[1]) + 1}-${index + 1}`;
  if (key.startsWith('event.')) return `narr-evento-${key.slice(6)}-${index + 1}`;
  if (key === 'boss') return BOSS_VOICE[vars.enemy] ? `narr-jefe-${BOSS_VOICE[vars.enemy]}` : `narr-jefe-${(index % 2) + 1}`;
  const sym = PLURAL_ID[vars.symbol];
  if (key === 'noOne' && sym) return `narr-nadie-${sym}`;
  if (key === 'stall' && sym) return `narr-parado-${sym}`;
  if (key === 'almost' && sym) return `narr-falta1-${sym}`;
  return null;
}
