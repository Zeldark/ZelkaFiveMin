// Contenido original del juego: héroes, mazmorra y monstruos.

/** Héroe único de la fase 2. Mazo de 40 cartas. */
export const HEROES = {
  juerguista: {
    id: 'juerguista',
    name: 'El Juerguista',
    emoji: '🕺',
    description: 'Aventurero todoterreno con un poco de todo.',
    deck: { sword: 9, shield: 9, arrow: 9, magic: 9, wild: 4 },
  },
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

export const HAND_SIZE = { 2: 6, 3: 5, 4: 5, 5: 4, 6: 4 };
