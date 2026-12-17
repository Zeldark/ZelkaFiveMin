// Nochevieja en la Mazmorra — plugin de servidor.
import { NocheviejaGame } from './engine.js';
import { PRACTICE_BOSS, PRACTICE_STAGE } from './content.js';
import { createRecordsStore } from './records.js';

const records = createRecordsStore();

// Dificultad elegida en el lobby: reloj, élites, ambientes de planta y dureza de jefes.
const DIFFICULTY = {
  facil: { timeMultiplier: 1.5, eliteChance: 0.1, curseFrom: null },
  normal: { timeMultiplier: 1, eliteChance: 0.2, curseFrom: 1 },
  dificil: { timeMultiplier: 0.65, eliteChance: 0.3, curseFrom: 0 },
  hardcore: { timeMultiplier: 0.5, eliteChance: 0.4, curseFrom: 0, bossExtra: 1, eventCountdownMs: 3500 },
};

export default {
  id: 'nochevieja',
  name: 'Nochevieja en la Mazmorra',
  minPlayers: 2,
  maxPlayers: 8,
  getRecords: () => records.get(),
  createGame: ({ players, api, options }) => {
    // NV_TIME_SCALE=0.2 acorta los relojes para probar rápido
    const scale = Number(process.env.NV_TIME_SCALE) || 1;
    const practice = options?.mode === 'practica';
    const config = practice
      ? { practice: true, stages: [PRACTICE_STAGE], bosses: [[PRACTICE_BOSS]], monstersPerPlayer: 1, extraSymbolFrom: 99, bossExtraPerPlayers: 2, timeMultiplier: 1.5 * scale, eliteChance: 0, curseFrom: null, bossPowers: false, guided: true, narrator: false, eventCountdownMs: 10_000 }
      : (() => {
          const d = DIFFICULTY[options?.difficulty] ?? DIFFICULTY.normal;
          return { ...d, timeMultiplier: d.timeMultiplier * scale, difficulty: options?.difficulty ?? 'normal', records };
        })();
    return new NocheviejaGame({ players, api, config: { ...config, ...options?.config } });
  },
};
