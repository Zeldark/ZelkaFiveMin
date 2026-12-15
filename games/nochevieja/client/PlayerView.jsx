import { useRef, useState } from 'react';
import { CardFace, Requirement, Timer } from './components.jsx';

export function PlayerView({ hub, view }) {
  const [toast, setToast] = useState(null);
  const [pending, setPending] = useState(null);
  const toastTimer = useRef();

  if (!view) return <div className="screen center muted">Cargando tu mano…</div>;
  if (view.spectator) return <div className="screen center muted">Estás mirando esta partida.</div>;

  const say = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1500);
  };

  const send = async (type, card) => {
    if (pending) return;
    setPending(card.id);
    const res = await hub.action({ type, cardId: card.id });
    setPending(null);
    if (!res?.ok) say(res?.error ?? 'No se pudo');
  };

  const { enemy } = view;
  return (
    <div className="nv-player">
      <header className="nv-phone-top">
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} />
        {enemy && (
          <div className="mini-enemy">
            <span className="enemy-emoji small">{enemy.emoji}</span>
            <div>
              <div className="enemy-name small">{enemy.name}</div>
              <Requirement needs={enemy.needs} have={enemy.have} />
            </div>
          </div>
        )}
      </header>

      <main className="hand">
        {view.hand.map((card) => (
          <div key={card.id} className={`hand-card ${card.useful ? 'useful' : 'useless'} ${pending === card.id ? 'pending' : ''}`}>
            <button className="play" onClick={() => send('play', card)} disabled={view.status !== 'playing'}>
              <CardFace card={card} />
            </button>
            {!card.useful && view.status === 'playing' && (
              <button className="discard" onClick={() => send('discard', card)} aria-label="Descartar">
                🗑️
              </button>
            )}
          </div>
        ))}
        {view.hand.length === 0 && <p className="muted">Te has quedado sin cartas.</p>}
      </main>

      <footer className="nv-phone-bottom">
        <span>
          {view.hero.emoji} {view.hero.name}
        </span>
        <span className="muted">📚 {view.deckCount} en el mazo</span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
      {view.status !== 'playing' && (
        <div className={`overlay ${view.status}`}>
          <div className="overlay-box">
            <p className="big-emoji">{view.status === 'won' ? '🎉' : '💀'}</p>
            <h2>{view.status === 'won' ? '¡Victoria!' : 'Derrota'}</h2>
            <p className="muted">{view.reason}</p>
            <p className="muted">Mira la pantalla grande</p>
          </div>
        </div>
      )}
    </div>
  );
}
