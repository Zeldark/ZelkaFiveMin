const LEVELS = [
  { id: 'facil', label: '🥂 Fácil', hint: 'Relojes un 50 % más largos, pocos élites y sin ambientes' },
  { id: 'normal', label: '🎉 Normal', hint: '3 minutos por planta; ambientes desde la planta 2' },
  { id: 'dificil', label: '🔥 Difícil', hint: 'Relojes un 30 % más cortos, más élites y ambientes en todas las plantas' },
  { id: 'hardcore', label: '💀 Hardcore', hint: 'Relojes casi a la mitad, muchos élites, jefes más duros y eventos de 3,5 s' },
];

export function LobbyOptions({ options, setOptions }) {
  const current = options.difficulty ?? 'normal';
  const practice = options.mode === 'practica';
  return (
    <div className="lobby-options">
      <span className="muted small">Modo</span>
      <div className="segmented" role="radiogroup">
        <button role="radio" aria-checked={practice} className={practice ? 'on' : ''} onClick={() => setOptions({ ...options, mode: 'practica' })}>
          🎓 Práctica
        </button>
        <button role="radio" aria-checked={!practice} className={!practice ? 'on' : ''} onClick={() => setOptions({ ...options, mode: 'normal' })}>
          ⚔️ Partida
        </button>
      </div>
      {practice ? (
        <span className="tiny">Una planta corta para aprender. No se puede perder.</span>
      ) : (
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
