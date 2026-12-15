// Registro de juegos del hub (lado servidor). Para añadir un juego, importa su plugin aquí.
import nochevieja from './nochevieja/server/index.js';

export const serverGames = Object.fromEntries([nochevieja].map((g) => [g.id, g]));
