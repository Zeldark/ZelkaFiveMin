// Modo Historia: «La Última Noche del Año».
// El Gran Reloj del reino se ha parado a las 23:59 y Don Tictac ha robado las 12 campanadas.
// 5 capítulos; cada uno es una planta con jefe. Entre capítulos: mapa con rutas, botín y decisiones.

export const STORY_TITLE = 'La Última Noche del Año';
export const TOTAL_BELLS = 12;
export const MAX_WOUNDS = 2; // cada herida = 1 carta menos en la mano

/**
 * Objetos: se quedan para el resto de la historia. Cada uno activa una mejora del juego normal
 * (ver UPGRADES en content.js), así que se acumulan con las mejoras votadas.
 */
export const ITEMS = {
  traca: { id: 'traca', emoji: '🧨', name: 'Traca de bolsillo', text: 'El primer evento de cada capítulo se anula solo', upgrade: 'portero' },
  turron: { id: 'turron', emoji: '🍫', name: 'Turrón de la fuerza', text: 'Todos tenéis 1 carta más en la mano', upgrade: 'mano' },
  patines: { id: 'patines', emoji: '⛸️', name: 'Patines de hielo', text: 'Las habilidades se recargan un 30 % más rápido', upgrade: 'recarga' },
  bola: { id: 'bola', emoji: '🪩', name: 'Bola de discoteca', text: 'Cada jugador empieza el capítulo con un Confeti', upgrade: 'confeti' },
  saco: { id: 'saco', emoji: '💰', name: 'Saco de comodines', text: 'Cada mazo recibe 3 comodines más', upgrade: 'comodines' },
  termo: { id: 'termo', emoji: '🍲', name: 'Termo de caldo', text: '+20 segundos en cada capítulo', upgrade: 'reloj' },
};

const boss = (name, art, emoji) => ({ name, art, emoji });

/**
 * Capítulos. Cada uno tiene 2 rutas que se votan en el mapa:
 * una tranquila (cura heridas al acabar) y otra peligrosa (ambiente malo, más élites, pero da un objeto).
 */
export const CHAPTERS = [
  {
    title: 'La Plaza del Reloj Parado',
    text: 'Los secuaces de Don Tictac huyen de la plaza por dos caminos. Uno huele a pólvora; el otro, a churros. ¿Por dónde vais?',
    bells: 2,
    stage: { monsters: 4, obstacles: 0, events: 1, timeMs: 3 * 60_000 },
    bossNeeds: { sword: 3, shield: 3, arrow: 2 },
    map: { x: 14, y: 72 },
    routes: [
      {
        id: 'mercadillo', name: 'Mercadillo de Navidad', emoji: '🎄', calm: true,
        text: 'Puestos de turrón y gente con prisa. Hay happy hour.',
        curse: 'happy', bg: 'fondos/bg-lobby.jpg',
        pool: ['duende-garrafon', 'cangrejo', 'momia-regalo', 'limo-polvoron', 'gelatina-chupito', 'rata-confeti'],
        boss: boss('La Reina de las Serpentinas', 'jefes/boss-reina-serpentinas.png', '👸'),
      },
      {
        id: 'petardos', name: 'Callejón de los Petardos', emoji: '🧨', reward: 'traca',
        text: 'Todo explota y la música está a tope. Al fondo brilla algo.',
        curse: 'eco', bg: 'fondos/bg-planta2.jpg', elite: 0.1,
        pool: ['diablillo-petardo', 'goblin-matasuegras', 'rata-confeti', 'murcielago', 'esqueleto-bailongo'],
        boss: boss('El Dragón de la Traca', 'jefes/boss-dragon-traca.png', '🐉'),
      },
    ],
  },
  {
    title: 'Las Profundidades',
    text: 'Bajo la ciudad hay túneles que huelen a turrón… y a cava. Las pisadas de Don Tictac se pierden en la oscuridad.',
    bells: 2,
    stage: { monsters: 5, obstacles: 1, events: 2, timeMs: 3 * 60_000 },
    bossNeeds: { magic: 4, arrow: 3, shield: 2, sword: 2 },
    map: { x: 32, y: 48 },
    routes: [
      {
        id: 'cava', name: 'Bodega del Cava', emoji: '🍾', calm: true,
        text: 'Barricas, burbujas y un suelo que se mueve solo.',
        curse: null, bg: 'fondos/bg-bodega-cava.jpg',
        pool: ['gelatina-chupito', 'duende-garrafon', 'fantasma-karaoke', 'pulpo-ensaladilla', 'zombi-cotillon'],
        boss: boss('La Bruja del Cava Caliente', 'jefes/boss-bruja-cava-caliente.png', '🧙‍♀️'),
      },
      {
        id: 'turron', name: 'Cueva del Turrón', emoji: '🍫', reward: 'turron',
        text: 'Paredes de turrón duro y un suelo muy pegajoso.',
        curse: 'resbalon', bg: 'fondos/bg-cueva-turron.jpg', elite: 0.1,
        pool: ['golem-mazapan', 'limo-polvoron', 'trol-ropero', 'gargola', 'mimo'],
        boss: boss('El Rey del Turrón Duro', 'jefes/boss-rey-turron-duro.png', '🤴'),
      },
    ],
  },
  {
    title: 'El Camino Helado',
    text: 'Fuera hace un frío que pela. Dicen que en lo alto del camino duerme un gigante abrazado a una campanada.',
    bells: 2,
    stage: { monsters: 5, obstacles: 1, events: 2, timeMs: 3.25 * 60_000 },
    bossNeeds: { sword: 4, shield: 3, arrow: 3, magic: 2 },
    map: { x: 52, y: 66 },
    routes: [
      {
        id: 'guirnaldas', name: 'Bosque de Guirnaldas', emoji: '🌲', calm: true,
        text: 'Árboles llenos de luces de colores… y de telarañas.',
        curse: null, bg: 'fondos/bg-planta3.jpg',
        pool: ['arana-guirnalda', 'buho-insomne', 'zombi-cotillon', 'esqueleto-bailongo', 'mimo'],
        boss: boss('La Araña Reina de la Guirnalda', 'monstruos/monster-arana-guirnalda.png', '🕷️'),
      },
      {
        id: 'lago', name: 'Lago Helado', emoji: '🧊', reward: 'patines',
        text: 'Una niebla espesa tapa el hielo. No veréis qué cartas sirven.',
        curse: 'niebla', bg: 'fondos/bg-planta1.jpg', elite: 0.1,
        pool: ['yeti-nevera', 'buho-insomne', 'gargola', 'murcielago', 'cangrejo'],
        boss: boss('El Gran Yeti de la Nevera', 'monstruos/monster-yeti-nevera.png', '🥶'),
      },
    ],
  },
  {
    title: 'La Discoteca Abandonada',
    text: 'La guarida de los secuaces: una discoteca cerrada desde 1999. La bola de espejos aún gira.',
    bells: 2,
    stage: { monsters: 5, obstacles: 2, events: 3, timeMs: 3.5 * 60_000 },
    bossNeeds: { sword: 4, shield: 4, arrow: 3, magic: 3 },
    map: { x: 70, y: 40 },
    routes: [
      {
        id: 'abrigos', name: 'Guardarropa Infinito', emoji: '🧥', calm: true,
        text: 'Montañas de abrigos olvidados. Algo se mueve dentro.',
        curse: null, bg: 'fondos/bg-planta1.jpg',
        pool: ['trol-ropero', 'momia-regalo', 'rata-confeti', 'duende-garrafon', 'arana-guirnalda'],
        boss: boss('El Último Segundo del Año', 'jefes/boss-ultimo-segundo.png', '⌛'),
      },
      {
        id: 'pista', name: 'Pista de Baile Embrujada', emoji: '💃', reward: 'bola',
        text: 'Fantasmas bailando reguetón. Aquí no hay cobertura.',
        curse: 'cobertura', bg: 'fondos/bg-planta2.jpg', elite: 0.1,
        pool: ['esqueleto-bailongo', 'fantasma-karaoke', 'mimo', 'zombi-cotillon', 'murcielago'],
        boss: boss('El Gran Cotillón Viviente', 'jefes/boss-gran-cotillon.png', '🎭'),
      },
    ],
  },
  {
    title: 'La Torre del Gran Reloj',
    text: 'Arriba del todo, Don Tictac os espera sentado en su saco de campanadas. Son las 23:59:59… desde hace horas.',
    bells: 1,
    stage: { monsters: 6, obstacles: 2, events: 3, timeMs: 3.75 * 60_000 },
    bossNeeds: { sword: 4, shield: 4, arrow: 4, magic: 4 },
    map: { x: 87, y: 16 },
    routes: [
      {
        id: 'escalera', name: 'Escalera de Caracol', emoji: '🌀', calm: true,
        text: '1.000 escalones: más enemigos, pero 45 segundos más de reloj.',
        curse: null, bg: 'fondos/bg-planta3.jpg', monstersDelta: 3, timeDeltaMs: 45_000,
        pool: null,
        boss: boss('Don Tictac, el Ladrón de Campanadas', 'jefes/boss-don-tictac.png', '🕰️'),
      },
      {
        id: 'montacargas', name: 'Montacargas Oxidado', emoji: '🛗',
        text: 'Directo arriba: menos enemigos, pero 30 segundos menos y música a tope.',
        curse: 'eco', bg: 'fondos/bg-planta3.jpg', monstersDelta: -3, timeDeltaMs: -30_000,
        pool: null,
        boss: boss('Don Tictac, el Ladrón de Campanadas', 'jefes/boss-don-tictac.png', '🕰️'),
      },
    ],
  },
];

/** Escenas de texto en la tele. {boss}, {bells}, {missing} se rellenan solos. */
export const SCENES = {
  intro: {
    art: 'historia/escena-intro.jpg',
    emoji: '🕰️',
    title: STORY_TITLE,
    text: 'Es 31 de diciembre en el Reino de Villaturrón y todo el mundo tiene las uvas en la mano… pero el Gran Reloj de la plaza se ha parado a las 23:59. Don Tictac, el Relojero Avaro, ha robado las 12 campanadas para que el año no acabe nunca (y así no pagar las deudas de este). Sin campanadas no hay Año Nuevo. ¡Recuperadlas antes de que la noche se vuelva eterna!',
  },
  resume: {
    art: 'historia/mapa.jpg',
    emoji: '📖',
    title: 'Seguimos la historia',
    text: 'Donde lo dejamos: lleváis {bells} de 12 campanadas. Don Tictac sigue escondido y el reloj sigue parado. ¡En marcha!',
  },
  ayuda: {
    art: 'historia/escena-ayuda.jpg',
    emoji: '🤝',
    title: 'Nico cumple su promesa',
    text: 'En la puerta de la discoteca os espera Nico, el aprendiz que liberasteis… ¡con una campanada! «Se la quité del bolsillo a Don Tictac. Y os he dejado abierta la puerta de atrás». 🔔 +1 campanada, y el primer evento de este capítulo se anula solo.',
  },
  traicion: {
    art: 'historia/escena-traicion.jpg',
    emoji: '🐍',
    title: 'La venganza de Nico',
    text: 'En la puerta de la discoteca os espera Nico… al lado de Don Tictac. «Estos son los que me dejaron en la jaula», dice. Don Tictac se ríe y esconde otra campanada en su chaleco. 🔔 −1 campanada, y el jefe de este capítulo viene reforzado.',
  },
  torre: {
    art: 'historia/escena-torre.jpg',
    emoji: '🗼',
    title: 'La Torre del Gran Reloj',
    text: 'Habéis llegado a la torre. Arriba, Don Tictac cuenta sus campanadas como si fueran monedas. Tenéis {bells} de 12. Ya no hay vuelta atrás.',
  },
  gigante: {
    art: 'historia/escena-gigante.jpg',
    emoji: '🧱',
    title: 'Mazapán viene a la fiesta',
    text: 'La tierra tiembla: es Mazapán, el gigante. «¡Yo sujeto la puerta de la torre!». Gracias a él, este capítulo tenéis 30 segundos más.',
  },
};

/** Decisiones después de los capítulos 1, 2 y 3. Cada opción tiene su consecuencia. */
export const DECISIONS = [
  {
    after: 0,
    id: 'nico',
    art: 'historia/escena-aprendiz.jpg',
    emoji: '🔒',
    title: 'El aprendiz en la jaula',
    text: 'Tras vencer a {boss} encontráis una jaula colgada de una farola. Dentro tirita Nico, el aprendiz de Don Tictac, en pijama: «¡Me encerró por intentar devolver una campanada! Sacadme y os ayudaré». Al lado hay un cofre abierto… y suena a comodines.',
    options: [
      { id: 'liberar', emoji: '🔓', name: 'Liberar a Nico', text: 'Promete devolveros el favor más adelante', result: 'Nico sale corriendo por los tejados: «¡Nos vemos en la discoteca!». No sabéis si fiaros… pero os ha guiñado un ojo.' },
      { id: 'cofre', emoji: '💰', name: 'Quedarse el cofre', text: 'Objeto: Saco de comodines. Nico se queda en la jaula', item: 'saco', result: 'El saco tintinea de lo lindo. Nico os mira fijamente mientras os alejáis. «Esto no se me olvida», murmura.' },
    ],
  },
  {
    after: 1,
    id: 'abuela',
    art: 'historia/escena-abuela.jpg',
    emoji: '👵',
    title: 'La Abuela Castañera',
    text: 'A la salida de los túneles, la Abuela Castañera se ha quedado sin carbón y tirita. «Tomaos mi caldo, que venís heridos. Aunque… si me dejáis vuestras mantas, os doy una cosa brillante que encontré en la cueva».',
    options: [
      { id: 'mantas', emoji: '🧣', name: 'Darle las mantas', text: 'Os dará «algo brillante». No curáis heridas', bells: 1, result: 'La abuela sonríe y os da… ¡una campanada! La usaba para calentar castañas. 🔔 +1 campanada.' },
      { id: 'caldo', emoji: '🍲', name: 'Tomaros el caldo', text: 'Curáis todas las heridas y os quedáis el Termo (+20 s por capítulo)', item: 'termo', heal: 99, result: 'El caldo os resucita. La abuela se queda tiritando, pero dice que no pasa nada. Pasa un poco.' },
    ],
  },
  {
    after: 2,
    id: 'mazapan',
    art: 'historia/escena-gigante.jpg',
    emoji: '😴',
    title: 'El gigante dormido',
    text: 'En lo alto del camino duerme Mazapán, el Gigante, abrazado a una campanada como si fuera un peluche. Ronca tan fuerte que se caen las guirnaldas.',
    options: [
      { id: 'invitar', emoji: '🎉', name: 'Invitarle a la fiesta', text: 'Hay que regalarle vuestra última mejora, pero os ayudará en la torre', bells: 1, loseUpgrade: true, result: 'Mazapán bosteza y os da la campanada: «¿Una fiesta? ¡Llevo 300 años sin ir a una!». Vendrá a la torre a echar una mano. 🔔 +1 campanada.' },
      { id: 'robar', emoji: '🤫', name: 'Robársela sin despertarle', text: 'Gratis… si no se despierta', bells: 1, result: 'Conseguís la campanada… pero alguien pisa una guirnalda. ¡CRAC! Mazapán se despierta furioso y os persigue: a partir de ahora tendréis un 15 % menos de reloj. 🔔 +1 campanada.' },
    ],
  },
];

/** Finales: dependen de cuántas campanadas recuperáis. */
export const ENDINGS = {
  bueno: {
    id: 'bueno',
    art: 'historia/final-bueno.jpg',
    emoji: '🎆',
    title: '¡Feliz Año Nuevo!',
    text: 'Las 12 campanadas vuelven a la torre y el Gran Reloj, por fin, da la medianoche. Don Tictac acaba comiéndose las uvas con vosotros, Nico es el nuevo relojero, la Abuela tiene mantas nuevas y Mazapán baila en la plaza. ¡Feliz Año Nuevo, héroes!',
  },
  agridulce: {
    id: 'agridulce',
    art: 'historia/final-agridulce.jpg',
    emoji: '🕐',
    title: 'Un año nuevo con retraso',
    text: 'Recuperasteis {bells} de 12 campanadas. El reloj suena… pero se queda corto. El año nuevo llega cojo: en Villaturrón los relojes irán {missing} minutos tarde para siempre. Todo el mundo llegará tarde a todo. Bueno, como siempre.',
  },
  malo: {
    id: 'malo',
    art: 'historia/final-malo.jpg',
    emoji: '🌑',
    title: 'La Nochevieja eterna',
    text: 'Solo teníais {bells} campanadas. No bastan: el reloj se queda clavado en las 23:59 y Don Tictac huye con el resto. El reino vivirá un 31 de diciembre eterno. Lo bueno: turrón infinito. Lo malo: el cuñado, también. (Pista: quizá la próxima vez convenga ser más generosos…)',
  },
};

export function endingFor(bells) {
  if (bells >= TOTAL_BELLS) return 'bueno';
  if (bells >= 10) return 'agridulce';
  return 'malo';
}

export function fillStory(text, vars = {}) {
  return String(text).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
