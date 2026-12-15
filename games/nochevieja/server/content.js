// Contenido original del juego: héroes, cartas de acción, monstruos, obstáculos, eventos y jefes.

/**
 * Héroes. Cada mazo tiene 40 cartas:
 * símbolos simples, algunos dobles (2 símbolos en una carta), comodines y cartas de acción.
 * La habilidad se recarga con el tiempo (cooldownMs).
 */
export const HEROES = {
  sumiller: {
    id: 'sumiller',
    name: 'La Sumiller',
    emoji: '🍾',
    description: 'Magia y escudos. Descorcha una botella y gana tiempo.',
    deck: { magic: 11, shield: 10, sword: 4, arrow: 4, 'magic+shield': 3, wild: 2, brindis: 2, uvas: 2, confeti: 2 },
    ability: { id: 'tiempo', name: 'Descorche', emoji: '⏱️', text: '+10 segundos al reloj', cooldownMs: 45_000 },
  },
  dj: {
    id: 'dj',
    name: 'El DJ Tunante',
    emoji: '🎧',
    description: 'Flechas y magia. Remezcla su mano cuando la pista se atasca.',
    deck: { arrow: 11, magic: 10, sword: 4, shield: 4, 'arrow+magic': 3, wild: 2, brindis: 3, uvas: 1, confeti: 2 },
    ability: { id: 'robar', name: 'Remezcla', emoji: '🔁', text: 'Roba 3 cartas extra', cooldownMs: 30_000 },
  },
  guardarropa: {
    id: 'guardarropa',
    name: 'La Guardarropa',
    emoji: '🧥',
    description: 'Escudos y espadas. Tiene una ficha VIP para todo.',
    deck: { shield: 11, sword: 10, arrow: 4, magic: 4, 'sword+shield': 3, wild: 3, brindis: 2, uvas: 1, confeti: 2 },
    ability: { id: 'comodin', name: 'Pase VIP', emoji: '🎟️', text: 'Cubre un símbolo que falte', cooldownMs: 25_000 },
  },
  pirotecnico: {
    id: 'pirotecnico',
    name: 'El Pirotécnico',
    emoji: '🎆',
    description: 'Espadas y flechas. Revienta monstruos de un petardazo.',
    deck: { sword: 11, arrow: 10, shield: 4, magic: 4, 'sword+arrow': 3, wild: 2, brindis: 2, uvas: 2, confeti: 2 },
    ability: { id: 'petardo', name: 'Traca', emoji: '🧨', text: 'Elimina un monstruo (no obstáculos ni jefes)', cooldownMs: 60_000 },
  },
  vidente: {
    id: 'vidente',
    name: 'La Vidente de las Uvas',
    emoji: '🔮',
    description: 'Un poco de todo. Ve venir los problemas y los esquiva.',
    deck: { magic: 8, arrow: 8, sword: 7, shield: 7, wild: 2, brindis: 2, uvas: 2, confeti: 4 },
    ability: { id: 'desviar', name: 'Premonición', emoji: '👁️', text: 'Anula un evento o manda al fondo un enemigo (no jefes)', cooldownMs: 45_000 },
  },
};

/** Cartas de acción. */
export const ACTIONS = {
  brindis: { name: 'Brindis', emoji: '🥂', color: '#ffd86b', text: 'Todo el grupo roba 2 cartas' },
  uvas: { name: 'Uvas', emoji: '🍇', color: '#a66bff', text: 'Para el reloj 5 segundos' },
  confeti: { name: 'Confeti', emoji: '🎊', color: '#ff7ad9', text: 'Anula el evento en curso' },
};

export const MONSTERS = [
  { name: 'Duende del Garrafón', emoji: '👺', needs: { sword: 2, shield: 1 } },
  { name: 'Murciélago Trasnochador', emoji: '🦇', needs: { arrow: 2 } },
  { name: 'Gelatina de Chupito', emoji: '🟢', needs: { magic: 1, sword: 1 } },
  { name: 'Esqueleto Bailongo', emoji: '💀', needs: { sword: 1, arrow: 1, shield: 1 } },
  { name: 'Goblin del Matasuegras', emoji: '👹', needs: { arrow: 1, sword: 2 } },
  { name: 'Fantasma del Karaoke', emoji: '👻', needs: { magic: 2 } },
  { name: 'Trol del Ropero', emoji: '🧌', needs: { shield: 2, sword: 1 } },
  { name: 'Limo de Polvorón', emoji: '🟤', needs: { shield: 1, magic: 1 } },
  { name: 'Rata del Confeti Mojado', emoji: '🐀', needs: { arrow: 1, shield: 1 } },
  { name: 'Gárgola del Balcón', emoji: '🗿', needs: { shield: 2, arrow: 1 } },
  { name: 'Mimo Ojeroso', emoji: '🤡', needs: { magic: 1, arrow: 1, sword: 1 } },
  { name: 'Cangrejo de la Gamba Pasada', emoji: '🦀', needs: { sword: 1, shield: 1 } },
  { name: 'Araña de la Guirnalda', emoji: '🕷️', needs: { arrow: 2, magic: 1 } },
  { name: 'Zombi del Cotillón', emoji: '🧟', needs: { sword: 2, magic: 1 } },
];

export const OBSTACLES = [
  { name: 'Baño Eternamente Ocupado', emoji: '🚽', needs: { shield: 3, magic: 1 } },
  { name: 'Montaña de Abrigos', emoji: '🧥', needs: { sword: 3, arrow: 1 } },
  { name: 'Cola del Guardarropa', emoji: '🚶', needs: { arrow: 2, shield: 2 } },
  { name: 'Escalera sin Barandilla', emoji: '🪜', needs: { magic: 2, arrow: 2 } },
  { name: 'Mesa de los Turrones', emoji: '🍫', needs: { sword: 2, magic: 2 } },
];

/** Eventos: se resuelven solos al acabar la cuenta atrás, salvo que alguien los anule. */
export const EVENTS = [
  { id: 'hielo', name: '¡Se acabó el hielo!', emoji: '🧊', text: 'Perdéis 15 segundos' },
  { id: 'cunado', name: 'El cuñado opina', emoji: '🗣️', text: 'Cada uno tira 2 cartas al azar' },
  { id: 'apagon', name: 'Apagón', emoji: '🔌', text: 'Las manos vuelven al mazo y se roba de nuevo' },
  { id: 'cambio', name: 'Cambio de sitio', emoji: '🔄', text: 'Pasáis la mano al jugador de la izquierda' },
  { id: 'villancico', name: 'Villancico en bucle', emoji: '🔔', text: 'El próximo enemigo pide 2 símbolos más' },
];

/** Jefes, uno por planta. */
export const BOSSES = [
  { name: 'El Rey del Turrón Duro', emoji: '🤴', needs: { sword: 3, shield: 3, arrow: 2 } },
  { name: 'La Bruja del Cava Caliente', emoji: '🧙‍♀️', needs: { magic: 4, arrow: 3, shield: 2, sword: 2 } },
  { name: 'El Último Segundo del Año', emoji: '⌛', needs: { sword: 4, shield: 4, arrow: 4, magic: 4 } },
];

/** Plantas de la mazmorra, de menos a más difícil. */
export const STAGES = [
  { name: 'Planta 1 · El Guardarropa', monsters: 4, obstacles: 0, events: 1, timeMs: 3 * 60_000 },
  { name: 'Planta 2 · La Pista de Baile', monsters: 5, obstacles: 1, events: 2, timeMs: 3 * 60_000 },
  { name: 'Planta 3 · La Azotea de las Campanadas', monsters: 5, obstacles: 2, events: 3, timeMs: 3.5 * 60_000 },
];

export const HAND_SIZE = { 1: 8, 2: 8, 3: 7, 4: 6, 5: 5, 6: 5, 7: 5, 8: 5 };

/**
 * Ajuste del reloj según el número de jugadores (calibrado con simulaciones a ~3 s por jugada):
 * con pocos jugadores cuesta más tener el símbolo justo; con muchos, el grupo va más rápido.
 */
export const PLAYER_TIME = { 1: 1.3, 2: 1.3, 3: 0.85, 4: 0.85, 5: 0.78, 6: 0.72, 7: 0.7, 8: 0.66 };
export const EVENT_COUNTDOWN_MS = 5_000;
