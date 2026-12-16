import { useRef, useState } from 'react';
import { useEffectListener } from '../../../hub/client/useHub.js';
import { vibrate } from '../../../hub/client/device.js';
import { Sprite } from '../../../hub/client/Sprite.jsx';
import { TutorialButton } from './Tutorial.jsx';
import { AbilityIcon, CardFace, DeckIcon, EventCountdown, Requirement, Timer } from './components.jsx';

export function PlayerView({ hub, view, me }) {
  const [toast, setToast] = useState(null);
  const [pending, setPending] = useState(null);
  const toastTimer = useRef();
  const [flash, setFlash] = useState(null);

  useEffectListener(hub, (e) => {
    const mine = e.by === me.id;
    const pattern = {
      event: [200, 100, 200],
      boss: [400],
      'event-applied': [80, 40, 80],
      'event-cancelled': [30],
      defeated: mine ? [60] : [20],
      'boss-defeated': [100, 50, 100, 50, 300],
      'stage-clear': [100, 50, 100],
      'time-warning': [150, 100, 150],
      victory: [100, 50, 100, 50, 100, 50, 500],
      'defeat-game': [700],
    }[e.type];
    if (pattern) vibrate(pattern);
    if (e.type === 'event' || e.type === 'event-applied' || e.type === 'defeat-game') setFlash('bad');
    else if (e.type === 'defeated' || e.type === 'boss-defeated' || e.type === 'event-cancelled') setFlash('good');
    else return;
    setTimeout(() => setFlash(null), 500);
  });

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
    if (action.type === 'play') vibrate(12);
    const res = await hub.action(action);
    setPending(null);
    if (!res?.ok) {
      vibrate([40, 40, 40]);
      say(res?.error ?? 'No se pudo');
    }
    return res;
  };

  if (view.status === 'heroes') {
    const mine = view.picks[me.id];
    return (
      <div className="screen hero-pick">
        <TutorialButton className="help-btn" label="❓" compact />
        <h2>Elige tu héroe</h2>
        {view.heroes.map((h) => (
          <button key={h.id} className={`hero-option ${mine === h.id ? 'selected' : ''}`} onClick={() => send({ type: 'pickHero', heroId: h.id }, h.id)}>
            <Sprite className="hero-emoji small" art={h.art} fallback={h.emoji} />
            <span>
              <strong>{h.name}</strong>
              <span className="block muted small">{h.description}</span>
              <span className="block small">
                <AbilityIcon ability={h.ability} /> {h.ability.name}: {h.ability.text}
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
  const isEvent = enemy?.type === 'event';
  const hasConfeti = view.hand.some((c) => c.action === 'confeti');
  const hint = !playing || view.paused
    ? null
    : isEvent
      ? hasConfeti
        ? '¡Juega tu Confeti 🎊 ya para anular el evento!'
        : 'Evento ⚡: si alguien tiene Confeti 🎊, ¡que lo juegue!'
      : view.hand.length > 0 && !view.hand.some((c) => c.useful)
        ? 'Ninguna carta sirve: tira una con 🗑️ para robar otra'
        : null;

  return (
    <div className={`nv-player ${enemy?.type === 'event' ? 'under-event' : ''} ${flash ? `flash-${flash}` : ''}`}>
      <header className="nv-phone-top">
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} frozenMs={view.frozenMs} />
        {enemy && (
          <div className="mini-enemy">
            <Sprite className="enemy-emoji small" art={enemy.art} fallback={enemy.emoji} />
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

      {hint && <div className="nv-hint">{hint}</div>}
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
            <AbilityIcon ability={ability} /> {view.doubleNext ? '¡Apuesta puesta!' : ability.name}
            <span className="small">{cd > 0 ? ` · ${Math.ceil(cd / 1000)} s` : ''}</span>
          </button>
        )}
        <TutorialButton className="help-btn inline" label="❓" compact />
        <span className="muted small">
          <Sprite className="hero-mini" art={view.hero?.art} fallback={view.hero?.emoji} /> <DeckIcon /> {view.deckCount}
        </span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
      {view.paused && view.status === 'playing' && (
        <div className="overlay">
          <div className="overlay-box">
            <p className="big-emoji">⏸</p>
            <h2>Partida en pausa</h2>
            <p className="muted">Mirad la pantalla grande.</p>
          </div>
        </div>
      )}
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
