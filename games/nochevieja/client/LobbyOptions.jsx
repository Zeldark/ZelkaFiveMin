const LEVELS = [
  { id: 'facil', label: '🥂 Fácil', hint: 'Relojes un 50 % más largos' },
  { id: 'normal', label: '🎉 Normal', hint: '3 minutos por planta' },
  { id: 'dificil', label: '🔥 Difícil', hint: 'Relojes un 30 % más cortos' },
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
