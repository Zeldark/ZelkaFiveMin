// Nochevieja en la Mazmorra — plugin de servidor.
import { NocheviejaGame } from './engine.js';

// multiplicador del reloj según la dificultad elegida en el lobby
const DIFFICULTY = { facil: 1.5, normal: 1, dificil: 0.7 };

export default {
  id: 'nochevieja',
  name: 'Nochevieja en la Mazmorra',
  minPlayers: 2,
  maxPlayers: 8,
  createGame: ({ players, api, options }) =>
    new NocheviejaGame({
      players,
      api,
      // NV_TIME_SCALE=0.2 acorta los relojes para probar rápido
      config: { timeMultiplier: (DIFFICULTY[options?.difficulty] ?? 1) * (Number(process.env.NV_TIME_SCALE) || 1), ...options?.config },
    }),
};
