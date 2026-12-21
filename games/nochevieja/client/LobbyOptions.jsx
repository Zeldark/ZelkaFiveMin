import { useEffect, useState } from 'react';

const LEVELS = [
  { id: 'facil', label: '🥂 Fácil', hint: 'Relojes un 50 % más largos, pocos élites y sin ambientes' },
  { id: 'normal', label: '🎉 Normal', hint: '3 minutos por planta; ambientes desde la planta 2' },
  { id: 'dificil', label: '🔥 Difícil', hint: 'Relojes un 35 % más cortos, más élites y ambientes en todas las plantas' },
  { id: 'hardcore', label: '💀 Hardcore', hint: 'Relojes a la mitad, muchos élites, jefes más duros y eventos de 3,5 s' },
];
const MODES = [
  { id: 'practica', label: '🎓 Práctica' },
  { id: 'normal', label: '⚔️ Partida' },
  { id: 'historia', label: '📖 Historia' },
];

/** Partida guardada del Modo Historia (se lee del portátil). */
function useStorySave(active) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!active) return;
    fetch('/api/save/nochevieja')
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ save: null, endings: [] }));
  }, [active]);
  return data;
}

function StoryOptions({ options, setOptions }) {
  const data = useStorySave(true);
  const save = data?.save;
  const choice = save ? options.story ?? 'continuar' : 'nueva';
  useEffect(() => {
    if (data && options.story !== choice) setOptions({ ...options, story: choice });
  }, [data, choice]);
  return (
    <>
      <span className="tiny">«La Última Noche del Año»: 5 capítulos con jefe, decisiones y 3 finales. Unos 30-40 minutos. Se guarda sola para seguir otro día.</span>
      {save && (
        <div className="segmented" role="radiogroup">
          <button role="radio" aria-checked={choice === 'continuar'} className={choice === 'continuar' ? 'on' : ''} onClick={() => setOptions({ ...options, story: 'continuar' })}>
            ▶ Continuar
          </button>
          <button role="radio" aria-checked={choice === 'nueva'} className={choice === 'nueva' ? 'on' : ''} onClick={() => setOptions({ ...options, story: 'nueva' })}>
            ✨ Nueva
          </button>
        </div>
      )}
      {save && choice === 'continuar' && (
        <span className="tiny">
          Capítulo {save.chapter + 1} · {save.chapterTitle} · 🔔 {save.bells}/{save.total}
          {save.names?.length ? ` · ${save.names.join(', ')}` : ''}
        </span>
      )}
      {save && choice === 'nueva' && <span className="tiny">⚠️ Empezar de nuevo borra la historia guardada.</span>}
      {data?.endings?.length > 0 && (
        <span className="tiny">
          Finales descubiertos: {data.allEndings.map((e) => (data.endings.includes(e.id) ? `${e.emoji} ${e.title}` : '❔')).join(' · ')}
        </span>
      )}
    </>
  );
}

export function LobbyOptions({ options, setOptions }) {
  const current = options.difficulty ?? 'normal';
  const mode = options.mode ?? 'normal';
  const continuing = mode === 'historia' && options.story === 'continuar';
  return (
    <div className="lobby-options">
      <span className="muted small">Modo</span>
      <div className="segmented" role="radiogroup">
        {MODES.map((m) => (
          <button key={m.id} role="radio" aria-checked={mode === m.id} className={mode === m.id ? 'on' : ''} onClick={() => setOptions({ ...options, mode: m.id })}>
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'historia' && <StoryOptions options={options} setOptions={setOptions} />}
      {mode === 'practica' ? (
        <span className="tiny">Una planta corta para aprender. No se puede perder.</span>
      ) : continuing ? null : (
        <>
          <span className="muted small">Dificultad</span>
          <div className="segmented" role="radiogroup">
            {LEVELS.map((l) => (
              <button key={l.id} role="radio" aria-checked={current === l.id} className={current === l.id ? 'on' : ''} onClick={() => setOptions({ ...options, difficulty: l.id })} title={l.hint}>
                {l.label}
              </button>
            ))}
          </div>
          <span className="tiny">{LEVELS.find((l) => l.id === current).hint}</span>
        </>
      )}
    </div>
  );
}
