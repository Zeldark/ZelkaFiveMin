// Nochevieja en la Mazmorra — plugin de servidor.
import { NocheviejaGame } from './engine.js';
import { PRACTICE_BOSS, PRACTICE_STAGE } from './content.js';

// multiplicador del reloj según la dificultad elegida en el lobby
const DIFFICULTY = { facil: 1.5, normal: 1, dificil: 0.7 };

export default {
  id: 'nochevieja',
  name: 'Nochevieja en la Mazmorra',
  minPlayers: 2,
  maxPlayers: 8,
  createGame: ({ players, api, options }) => {
    // NV_TIME_SCALE=0.2 acorta los relojes para probar rápido
    const scale = Number(process.env.NV_TIME_SCALE) || 1;
    const practice = options?.mode === 'practica';
    const config = practice
      ? { practice: true, stages: [PRACTICE_STAGE], bosses: [PRACTICE_BOSS], monstersPerPlayer: 1, extraSymbolFrom: 99, bossExtraPerPlayers: 2, timeMultiplier: 1.5 * scale }
      : { timeMultiplier: (DIFFICULTY[options?.difficulty] ?? 1) * scale };
    return new NocheviejaGame({ players, api, config: { ...config, ...options?.config } });
  },
};
