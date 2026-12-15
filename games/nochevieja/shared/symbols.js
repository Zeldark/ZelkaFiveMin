// Símbolos del juego (compartido entre servidor y cliente).
export const SYMBOLS = {
  sword: { art: 'simbolos/symbol-sword.png', emoji: '⚔️', name: 'Espada', color: '#ff6b6b' },
  shield: { art: 'simbolos/symbol-shield.png', emoji: '🛡️', name: 'Escudo', color: '#4dabff' },
  arrow: { art: 'simbolos/symbol-arrow.png', emoji: '🏹', name: 'Flecha', color: '#5cf28a' },
  magic: { art: 'simbolos/symbol-magic.png', emoji: '✨', name: 'Magia', color: '#c77dff' },
};
export const SYMBOL_KEYS = Object.keys(SYMBOLS);
export const WILD = { art: 'simbolos/symbol-wild.png', emoji: '🌟', name: 'Comodín', color: '#ffcc4d' };
