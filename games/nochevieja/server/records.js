// Récords y logros de "Nochevieja en la Mazmorra", guardados en el portátil (data/records-nochevieja.json).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACHIEVEMENTS } from './content.js';

const DEFAULT_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data/records-nochevieja.json');

const empty = () => ({ played: 0, wins: 0, best: {}, maxCombo: 0, achievements: {} });

export function createRecordsStore(file = process.env.NV_RECORDS_FILE || DEFAULT_FILE) {
  const load = () => {
    try {
      return existsSync(file) ? { ...empty(), ...JSON.parse(readFileSync(file, 'utf8')) } : empty();
    } catch {
      return empty();
    }
  };
  const save = (data) => {
    mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2));
    renameSync(tmp, file);
  };

  return {
    get() {
      const data = load();
      return { ...data, catalog: ACHIEVEMENTS };
    },
    /** Guarda una partida. Devuelve qué logros son nuevos y si es récord. */
    submit(sum) {
      const data = load();
      const date = new Date().toISOString().slice(0, 10);
      data.played++;
      let newRecord = false;
      if (sum.result === 'won') {
        data.wins++;
        const prev = data.best[sum.difficulty];
        if (!prev || sum.usedMs < prev.usedMs) {
          newRecord = true;
          data.best[sum.difficulty] = { usedMs: sum.usedMs, players: sum.players, date };
        }
      }
      const comboRecord = sum.maxCombo > data.maxCombo && sum.maxCombo >= 2;
      if (comboRecord) data.maxCombo = sum.maxCombo;
      const unlocked = (sum.achievements ?? []).filter((id) => !data.achievements[id]);
      for (const id of unlocked) data.achievements[id] = date;
      try {
        save(data);
      } catch (e) {
        console.error('[nochevieja] no se pudieron guardar los récords:', e.message);
      }
      return {
        newRecord,
        comboRecord,
        best: data.best[sum.difficulty] ?? null,
        unlocked: unlocked.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean),
        totals: { played: data.played, wins: data.wins, achievements: Object.keys(data.achievements).length, of: ACHIEVEMENTS.length },
      };
    },
  };
}
