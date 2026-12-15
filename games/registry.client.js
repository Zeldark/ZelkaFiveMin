// Registro de juegos del hub (lado cliente): vistas de host y de jugador de cada juego.
import nochevieja from './nochevieja/client/index.js';

export const clientGames = Object.fromEntries([nochevieja].map((g) => [g.id, g]));
export const defaultGameId = nochevieja.id;
