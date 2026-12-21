// Guardado del Modo Historia en el portátil (data/historia-nochevieja.json), para seguir otro día.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data/historia-nochevieja.json');

const empty = () => ({ save: null, endings: {}, finished: 0 });

export function createStoryStore(file = process.env.NV_STORY_FILE || DEFAULT_FILE) {
  const load = () => {
    try {
      return existsSync(file) ? { ...empty(), ...JSON.parse(readFileSync(file, 'utf8')) } : empty();
    } catch {
      return empty();
    }
  };
  const persist = (data) => {
    mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2));
    renameSync(tmp, file);
  };
  return {
    get: load,
    /** Campaña en curso, o null. */
    current: () => load().save,
    write(save) {
      const data = load();
      data.save = save;
      persist(data);
    },
    clear() {
      const data = load();
      data.save = null;
      persist(data);
    },
    /** Apunta un final descubierto. */
    ending(id) {
      const data = load();
      data.endings[id] ??= new Date().toISOString().slice(0, 10);
      data.finished++;
      persist(data);
    },
  };
}
