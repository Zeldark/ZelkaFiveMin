// Contenido original del juego: héroes, cartas de acción, monstruos, obstáculos, eventos y jefes.

/**
 * Héroes. Cada mazo tiene 40 cartas:
 * símbolos simples, algunos dobles (2 símbolos en una carta), comodines y cartas de acción.
 * La habilidad se recarga con el tiempo (cooldownMs).
 */
export const HEROES = {
  sumiller: {
    id: 'sumiller',
    art: 'heroes/hero-sumiller.png',
    name: 'La Sumiller',
    emoji: '🍾',
    description: 'Magia y escudos. Descorcha una botella y gana tiempo.',
    deck: { magic: 11, shield: 10, sword: 4, arrow: 4, 'magic+shield': 3, wild: 2, brindis: 2, uvas: 2, confeti: 2 },
    ability: { id: 'tiempo', name: 'Descorche', emoji: '⏱️', text: '+10 segundos al reloj', cooldownMs: 45_000 },
  },
  dj: {
    id: 'dj',
    art: 'heroes/hero-dj.png',
    name: 'El DJ Tunante',
    emoji: '🎧',
    description: 'Flechas y magia. Remezcla su mano cuando la pista se atasca.',
    deck: { arrow: 11, magic: 10, sword: 4, shield: 4, 'arrow+magic': 3, wild: 2, brindis: 3, uvas: 1, confeti: 2 },
    ability: { id: 'robar', name: 'Remezcla', emoji: '🔁', text: 'Roba 3 cartas extra', cooldownMs: 30_000 },
  },
  guardarropa: {
    id: 'guardarropa',
    art: 'heroes/hero-guardarropa.png',
    name: 'La Guardarropa',
    emoji: '🧥',
    description: 'Escudos y espadas. Tiene una ficha VIP para todo.',
    deck: { shield: 11, sword: 10, arrow: 4, magic: 4, 'sword+shield': 3, wild: 3, brindis: 2, uvas: 1, confeti: 2 },
    ability: { id: 'comodin', name: 'Pase VIP', emoji: '🎟️', text: 'Cubre un símbolo que falte', cooldownMs: 25_000 },
  },
  pirotecnico: {
    id: 'pirotecnico',
    art: 'heroes/hero-pirotecnico.png',
    name: 'El Pirotécnico',
    emoji: '🎆',
    description: 'Espadas y flechas. Revienta monstruos de un petardazo.',
    deck: { sword: 11, arrow: 10, shield: 4, magic: 4, 'sword+arrow': 3, wild: 2, brindis: 2, uvas: 2, confeti: 2 },
    ability: { id: 'petardo', name: 'Traca', emoji: '🧨', text: 'Elimina un monstruo (no obstáculos ni jefes)', cooldownMs: 60_000 },
  },
  vidente: {
    id: 'vidente',
    art: 'heroes/hero-vidente.png',
    name: 'La Vidente de las Uvas',
    emoji: '🔮',
    description: 'Un poco de todo. Ve venir los problemas y los esquiva.',
    deck: { magic: 8, arrow: 8, sword: 7, shield: 7, wild: 2, brindis: 2, uvas: 2, confeti: 4 },
    ability: { id: 'desviar', name: 'Premonición', emoji: '👁️', text: 'Anula un evento o manda al fondo un enemigo (no jefes)', cooldownMs: 45_000 },
  },
  karaoke: {
    id: 'karaoke',
    art: 'heroes/hero-karaoke.png',
    name: 'La Reina del Karaoke',
    emoji: '🎤',
    description: 'Espadas y magia. Cuando canta, todo el grupo se anima.',
    deck: { sword: 11, magic: 10, shield: 4, arrow: 4, 'sword+magic': 3, wild: 2, brindis: 3, uvas: 1, confeti: 2 },
    ability: { id: 'coro', name: 'Estribillo', emoji: '🎶', text: 'Los demás roban 2 cartas', cooldownMs: 40_000 },
  },
  portero: {
    id: 'portero',
    art: 'heroes/hero-portero.png',
    name: 'El Portero de la Disco',
    emoji: '🕶️',
    description: 'Escudos y flechas. Aquí no entra cualquiera.',
    deck: { shield: 11, arrow: 10, sword: 4, magic: 4, 'shield+arrow': 3, wild: 2, brindis: 2, uvas: 1, confeti: 3 },
    ability: { id: 'portero', name: 'Lista VIP', emoji: '📋', text: 'El próximo evento se anula solo', cooldownMs: 50_000 },
  },
  tahur: {
    id: 'tahur',
    art: 'heroes/hero-tahur.png',
    name: 'La Tahúr del Cotillón',
    emoji: '🎲',
    description: 'Un poco de todo y muchos comodines. Le encanta apostar.',
    deck: { sword: 7, shield: 7, arrow: 7, magic: 7, wild: 5, brindis: 2, uvas: 3, confeti: 2 },
    ability: { id: 'doble', name: 'Doble o nada', emoji: '🎲', text: 'Tu próxima carta cuenta doble', cooldownMs: 30_000 },
  },
};

/** Cartas de acción. */
export const ACTIONS = {
  brindis: { art: 'acciones/action-brindis.png', name: 'Brindis', emoji: '🥂', color: '#ffd86b', text: 'Todo el grupo roba 2 cartas' },
  uvas: { art: 'acciones/action-uvas.png', name: 'Uvas', emoji: '🍇', color: '#a66bff', text: 'Para el reloj 5 segundos' },
  confeti: { art: 'acciones/action-confeti.png', name: 'Confeti', emoji: '🎊', color: '#ff7ad9', text: 'Anula el evento en curso' },
};

export const MONSTERS = [
  { name: 'Duende del Garrafón', art: 'monstruos/monster-duende-garrafon.png', emoji: '👺', needs: { sword: 2, shield: 1 } },
  { name: 'Murciélago Trasnochador', art: 'monstruos/monster-murcielago-trasnochador.png', emoji: '🦇', needs: { arrow: 2 } },
  { name: 'Gelatina de Chupito', art: 'monstruos/monster-gelatina-chupito.png', emoji: '🟢', needs: { magic: 1, sword: 1 } },
  { name: 'Esqueleto Bailongo', art: 'monstruos/monster-esqueleto-bailongo.png', emoji: '💀', needs: { sword: 1, arrow: 1, shield: 1 } },
  { name: 'Goblin del Matasuegras', art: 'monstruos/monster-goblin-matasuegras.png', emoji: '👹', needs: { arrow: 1, sword: 2 } },
  { name: 'Fantasma del Karaoke', art: 'monstruos/monster-fantasma-karaoke.png', emoji: '👻', needs: { magic: 2 } },
  { name: 'Trol del Ropero', art: 'monstruos/monster-trol-ropero.png', emoji: '🧌', needs: { shield: 2, sword: 1 } },
  { name: 'Limo de Polvorón', art: 'monstruos/monster-limo-polvoron.png', emoji: '🟤', needs: { shield: 1, magic: 1 } },
  { name: 'Rata del Confeti Mojado', art: 'monstruos/monster-rata-confeti-mojado.png', emoji: '🐀', needs: { arrow: 1, shield: 1 } },
  { name: 'Gárgola del Balcón', art: 'monstruos/monster-gargola-balcon.png', emoji: '🗿', needs: { shield: 2, arrow: 1 } },
  { name: 'Mimo Ojeroso', art: 'monstruos/monster-mimo-ojeroso.png', emoji: '🤡', needs: { magic: 1, arrow: 1, sword: 1 } },
  { name: 'Cangrejo de la Gamba Pasada', art: 'monstruos/monster-cangrejo-gamba-pasada.png', emoji: '🦀', needs: { sword: 1, shield: 1 } },
  { name: 'Araña de la Guirnalda', art: 'monstruos/monster-arana-guirnalda.png', emoji: '🕷️', needs: { arrow: 2, magic: 1 } },
  { name: 'Zombi del Cotillón', art: 'monstruos/monster-zombi-cotillon.png', emoji: '🧟', needs: { sword: 2, magic: 1 } },
  { name: 'Pulpo de la Ensaladilla', art: 'monstruos/monster-pulpo-ensaladilla.png', emoji: '🐙', needs: { magic: 1, arrow: 2 } },
  { name: 'Yeti de la Nevera', art: 'monstruos/monster-yeti-nevera.png', emoji: '🥶', needs: { shield: 2, magic: 1 } },
  { name: 'Diablillo del Petardo', art: 'monstruos/monster-diablillo-petardo.png', emoji: '😈', needs: { sword: 2, arrow: 1 } },
  { name: 'Momia del Papel de Regalo', art: 'monstruos/monster-momia-regalo.png', emoji: '🎁', needs: { shield: 1, sword: 1, magic: 1 } },
  { name: 'Búho Insomne', art: 'monstruos/monster-buho-insomne.png', emoji: '🦉', needs: { arrow: 2, shield: 1 } },
  { name: 'Gólem de Mazapán', art: 'monstruos/monster-golem-mazapan.png', emoji: '🧱', needs: { sword: 1, shield: 2 } },
];

/** Monstruos de élite: piden más símbolos y al caer dan tiempo extra. */
export const ELITE = { extraSymbols: 2, rewardMs: 6000 }; // la recompensa baja con muchos jugadores (hay más élites)

export const OBSTACLES = [
  { name: 'Baño Eternamente Ocupado', art: 'obstaculos/obstacle-bano-ocupado.png', emoji: '🚽', needs: { shield: 3, magic: 1 } },
  { name: 'Montaña de Abrigos', art: 'obstaculos/obstacle-montana-abrigos.png', emoji: '🧥', needs: { sword: 3, arrow: 1 } },
  { name: 'Cola del Guardarropa', art: 'obstaculos/obstacle-cola-guardarropa.png', emoji: '🚶', needs: { arrow: 2, shield: 2 } },
  { name: 'Escalera sin Barandilla', art: 'obstaculos/obstacle-escalera-sin-barandilla.png', emoji: '🪜', needs: { magic: 2, arrow: 2 } },
  { name: 'Mesa de los Turrones', art: 'obstaculos/obstacle-mesa-turrones.png', emoji: '🍫', needs: { sword: 2, magic: 2 } },
];

/** Eventos: se resuelven solos al acabar la cuenta atrás, salvo que alguien los anule. */
export const EVENTS = [
  { id: 'hielo', name: '¡Se acabó el hielo!', art: 'eventos/event-hielo.png', emoji: '🧊', text: 'Perdéis 15 segundos' },
  { id: 'cunado', name: 'El cuñado opina', art: 'eventos/event-cunado.png', emoji: '🗣️', text: 'Cada uno tira 2 cartas al azar' },
  { id: 'apagon', name: 'Apagón', art: 'eventos/event-apagon.png', emoji: '🔌', text: 'Las manos vuelven al mazo y se roba de nuevo' },
  { id: 'cambio', name: 'Cambio de sitio', art: 'eventos/event-cambio.png', emoji: '🔄', text: 'Pasáis la mano al jugador de la izquierda' },
  { id: 'villancico', name: 'Villancico en bucle', art: 'eventos/event-villancico.png', emoji: '🔔', text: 'El próximo enemigo pide 2 símbolos más' },
  { id: 'bano', name: 'Cola para el baño', art: 'eventos/event-cola-bano.png', emoji: '🚻', text: 'Un jugador al azar no puede jugar durante 10 segundos' },
  { id: 'vecino', name: 'El vecino se queja', art: 'eventos/event-vecino.png', emoji: '📢', text: 'Todas las habilidades se recargan desde cero' },
  { id: 'resaca', name: 'Resaca adelantada', art: 'eventos/event-resaca.png', emoji: '🤢', text: 'El reloj corre el doble de rápido 10 segundos' },
];

/** Ambiente de cada planta: se sortea uno (casi todos son malos). */
export const CURSES = [
  { id: 'niebla', name: 'Niebla de hielo seco', emoji: '🌫️', text: 'Los móviles no marcan qué cartas sirven' },
  { id: 'resbalon', name: 'Suelo pegajoso', emoji: '🧃', text: 'Manos de 1 carta menos' },
  { id: 'cobertura', name: 'Sin cobertura', emoji: '📵', text: 'Las habilidades tardan el doble en recargarse' },
  { id: 'eco', name: 'Música a tope', emoji: '🔊', text: 'Los eventos explotan en 3 segundos' },
  { id: 'tacanos', name: 'Barra libre cerrada', emoji: '💸', text: 'Tirar una carta cuesta 2 segundos de reloj' },
  { id: 'happy', name: 'Happy hour', emoji: '🍹', text: '¡Buena suerte! Manos de 1 carta más' },
];

/** Poderes de jefe: se sortea uno por jefe en cada partida. */
export const BOSS_POWERS = [
  { id: 'regenera', name: 'Se regenera', emoji: '💚', text: 'Cada 15 s recupera un símbolo', everyMs: 15_000 },
  { id: 'coraza', name: 'Coraza', emoji: '🛡️', text: 'Las primeras cartas rebotan' },
  { id: 'grito', name: 'Grito ensordecedor', emoji: '😱', text: 'Cada 20 s todos pierden 1 carta', everyMs: 20_000 },
  { id: 'prisa', name: 'Prisas', emoji: '⏩', text: 'Mientras vive, el reloj corre 1,5 veces más rápido' },
];

/** Jefes: cada planta sortea uno de su lista. */
export const BOSS_POOLS = [
  [
    { name: 'El Rey del Turrón Duro', art: 'jefes/boss-rey-turron-duro.png', emoji: '🤴', needs: { sword: 3, shield: 3, arrow: 2 } },
    { name: 'La Reina de las Serpentinas', art: 'jefes/boss-reina-serpentinas.png', emoji: '👸', needs: { arrow: 3, magic: 3, shield: 2 } },
  ],
  [
    { name: 'La Bruja del Cava Caliente', art: 'jefes/boss-bruja-cava-caliente.png', emoji: '🧙‍♀️', needs: { magic: 4, arrow: 3, shield: 2, sword: 2 } },
    { name: 'El Dragón de la Traca', art: 'jefes/boss-dragon-traca.png', emoji: '🐉', needs: { sword: 4, arrow: 3, magic: 2, shield: 2 } },
  ],
  [
    { name: 'El Último Segundo del Año', art: 'jefes/boss-ultimo-segundo.png', emoji: '⌛', needs: { sword: 4, shield: 4, arrow: 4, magic: 4 } },
    { name: 'El Gran Cotillón Viviente', art: 'jefes/boss-gran-cotillon.png', emoji: '🎭', needs: { sword: 4, shield: 4, arrow: 4, magic: 4 } },
  ],
];
export const BOSSES = BOSS_POOLS.map((pool) => pool[0]);

/** Plantas de la mazmorra, de menos a más difícil. */
export const STAGES = [
  { name: 'Planta 1 · El Guardarropa', bg: 'fondos/bg-planta1.jpg', monsters: 4, obstacles: 0, events: 1, timeMs: 3 * 60_000 },
  { name: 'Planta 2 · La Pista de Baile', bg: 'fondos/bg-planta2.jpg', monsters: 5, obstacles: 1, events: 2, timeMs: 3 * 60_000 },
  { name: 'Planta 3 · La Azotea de las Campanadas', bg: 'fondos/bg-planta3.jpg', monsters: 5, obstacles: 2, events: 3, timeMs: 3.5 * 60_000 },
];

/** Planta de práctica: corta, con un evento y un jefe pequeño. No se puede perder. */
export const PRACTICE_STAGE = { name: 'Práctica · El Recibidor', bg: 'fondos/bg-planta1.jpg', monsters: 2, obstacles: 1, events: 1, timeMs: 3 * 60_000 };
export const PRACTICE_BOSS = { name: 'El Portero de Prácticas', art: 'jefes/boss-rey-turron-duro.png', emoji: '🤴', needs: { sword: 2, shield: 2, magic: 1 } };

export const HAND_SIZE = { 1: 8, 2: 8, 3: 7, 4: 6, 5: 5, 6: 5, 7: 5, 8: 5 };

/**
 * Ajuste del reloj según el número de jugadores (calibrado con simulaciones a ~3 s por jugada):
 * con pocos jugadores cuesta más tener el símbolo justo; con muchos, el grupo va más rápido.
 */
export const PLAYER_TIME = { 1: 1.3, 2: 1.3, 3: 0.85, 4: 0.85, 5: 0.78, 6: 0.72, 7: 0.7, 8: 0.66 };
export const EVENT_COUNTDOWN_MS = 5_000;

/** Combos: dos jugadores distintos lanzan el mismo símbolo en menos de este tiempo. */
export const COMBO_WINDOW_MS = 1000;

/** Mejoras que el grupo vota entre plantas. Se acumulan. */
export const UPGRADES = [
  { id: 'mano', emoji: '🖐️', name: 'Manos grandes', text: 'Todos tenéis 1 carta más en la mano' },
  { id: 'reloj', emoji: '⏳', name: 'Reloj de arena extra', text: '+20 segundos en cada planta' },
  { id: 'recarga', emoji: '🔋', name: 'Batería externa', text: 'Las habilidades se recargan un 30 % más rápido' },
  { id: 'comodines', emoji: '🌟', name: 'Lluvia de comodines', text: 'Cada mazo recibe 3 comodines más' },
  { id: 'confeti', emoji: '🎊', name: 'Confeti de reserva', text: 'Cada jugador empieza la planta con un Confeti' },
  { id: 'portero', emoji: '📋', name: 'Lista VIP', text: 'El primer evento de cada planta se anula solo' },
  { id: 'combo', emoji: '⚡', name: 'Sincronía', text: 'Los combos tienen el doble de margen de tiempo' },
  { id: 'elite', emoji: '⭐', name: 'Cazarrecompensas', text: 'Los élites dan el doble de tiempo' },
];

/** Campanadas finales. */
export const BELLS = { count: 12, introMs: 3500, everyMs: 1600, earlyMs: 250, lateMs: 900 };

/** Logros: se guardan en el portátil. */
export const ACHIEVEMENTS = [
  { id: 'primera', emoji: '🥂', name: 'Primer brindis', text: 'Ganar una partida' },
  { id: 'dificil', emoji: '🔥', name: 'Sin miedo', text: 'Ganar en Difícil' },
  { id: 'hardcore', emoji: '💀', name: 'Leyenda de la mazmorra', text: 'Ganar en Hardcore' },
  { id: 'impecable', emoji: '🛡️', name: 'Impecable', text: 'Ganar sin que se aplique ningún evento' },
  { id: 'uvas', emoji: '🍇', name: 'Año de suerte', text: 'Que alguien coma las 12 uvas' },
  { id: 'todos-uvas', emoji: '🍾', name: 'Todos a una', text: 'Que todo el grupo coma las 12 uvas' },
  { id: 'combo5', emoji: '⚡', name: 'Sincronía perfecta', text: 'Hacer un combo de x5' },
  { id: 'sobrado', emoji: '⏱️', name: 'Sobrados', text: 'Acabar la última planta con más de 60 s' },
  { id: 'fiestón', emoji: '🎉', name: 'Fiestón', text: 'Ganar con 7 o más jugadores' },
  { id: 'duo', emoji: '💞', name: 'Dúo dinámico', text: 'Ganar con 2 jugadores en Normal o más' },
  { id: 'cazador', emoji: '⭐', name: 'Cazador de élites', text: 'Derrotar 8 élites en una partida' },
  { id: 'por-los-pelos', emoji: '😅', name: 'Por los pelos', text: 'Superar una planta con menos de 5 s' },
];
