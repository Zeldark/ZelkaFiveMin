import { useRef, useState } from 'react';
import { CardFace, EventCountdown, Requirement, Timer } from './components.jsx';

export function PlayerView({ hub, view, me }) {
  const [toast, setToast] = useState(null);
  const [pending, setPending] = useState(null);
  const toastTimer = useRef();

  if (!view) return <div className="screen center muted">Cargando tu mano…</div>;
  if (view.spectator) return <div className="screen center muted">Estás mirando esta partida.</div>;

  const say = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1600);
  };

  const send = async (action, key) => {
    if (pending) return;
    setPending(key);
    const res = await hub.action(action);
    setPending(null);
    if (!res?.ok) say(res?.error ?? 'No se pudo');
    return res;
  };

  if (view.status === 'heroes') {
    const mine = view.picks[me.id];
    return (
      <div className="screen hero-pick">
        <h2>Elige tu héroe</h2>
        {view.heroes.map((h) => (
          <button key={h.id} className={`hero-option ${mine === h.id ? 'selected' : ''}`} onClick={() => send({ type: 'pickHero', heroId: h.id }, h.id)}>
            <span className="hero-emoji small">{h.emoji}</span>
            <span>
              <strong>{h.name}</strong>
              <span className="block muted small">{h.description}</span>
              <span className="block small">
                {h.ability.emoji} {h.ability.name}: {h.ability.text}
              </span>
            </span>
          </button>
        ))}
        <p className="muted center">{mine ? '¡Hecho! Esperando a que empiece la partida…' : 'Toca un héroe'}</p>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const { enemy } = view;
  const playing = view.status === 'playing';
  const ability = view.hero?.ability;
  const cd = view.abilityCooldownMs;

  return (
    <div className={`nv-player ${enemy?.type === 'event' ? 'under-event' : ''}`}>
      <header className="nv-phone-top">
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} frozenMs={view.frozenMs} />
        {enemy && (
          <div className="mini-enemy">
            <span className="enemy-emoji small">{enemy.emoji}</span>
            <div className="grow">
              <div className="enemy-name small">{enemy.name}</div>
              {enemy.type === 'event' ? (
                <>
                  <div className="small">{enemy.text}</div>
                  <EventCountdown ms={enemy.msLeft} total={enemy.totalMs} />
                </>
              ) : (
                <Requirement needs={enemy.needs} have={enemy.have} />
              )}
            </div>
          </div>
        )}
      </header>

      <main className="hand">
        {view.hand.map((card) => (
          <div key={card.id} className={`hand-card ${card.useful ? 'useful' : 'useless'} ${pending === card.id ? 'pending' : ''}`}>
            <button className="play" onClick={() => send({ type: 'play', cardId: card.id }, card.id)} disabled={!playing}>
              <CardFace card={card} />
            </button>
            {!card.useful && playing && enemy?.type !== 'event' && (
              <button className="discard" onClick={() => send({ type: 'discard', cardId: card.id }, card.id)} aria-label="Descartar">
                🗑️
              </button>
            )}
          </div>
        ))}
        {view.hand.length === 0 && <p className="muted">Te has quedado sin cartas.</p>}
      </main>

      <footer className="nv-phone-bottom">
        {ability && (
          <button className="btn ability" disabled={!playing || cd > 0} onClick={() => send({ type: 'ability' }, 'ability')}>
            {ability.emoji} {ability.name}
            <span className="small">{cd > 0 ? ` · ${Math.ceil(cd / 1000)} s` : ''}</span>
          </button>
        )}
        <span className="muted small">
          {view.hero?.emoji} 📚 {view.deckCount}
        </span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
      {view.status === 'interlude' && (
        <div className="overlay won">
          <div className="overlay-box">
            <p className="big-emoji">🍾</p>
            <h2>¡Planta superada!</h2>
            <p className="muted">Mira la pantalla grande</p>
          </div>
        </div>
      )}
      {(view.status === 'won' || view.status === 'lost') && (
        <div className={`overlay ${view.status}`}>
          <div className="overlay-box">
            <p className="big-emoji">{view.status === 'won' ? '🎆' : '💀'}</p>
            <h2>{view.status === 'won' ? '¡Feliz Año Nuevo!' : 'Derrota'}</h2>
            <p className="muted">{view.reason}</p>
            <p className="muted">Mira la pantalla grande</p>
          </div>
        </div>
      )}
    </div>
  );
}
