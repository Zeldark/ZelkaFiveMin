import { useRef, useState } from 'react';
import { useEffectListener } from '../../../hub/client/useHub.js';
import { vibrate } from '../../../hub/client/device.js';
import { Sprite } from '../../../hub/client/Sprite.jsx';
import { TutorialButton } from './Tutorial.jsx';
import { StoryPhone, Wounds } from './Story.jsx';
import { AbilityIcon, CardFace, DeckIcon, EventCountdown, Requirement, AskIcon, Timer, cardMatches } from './components.jsx';

export function PlayerView({ hub, view, me }) {
  const [toast, setToast] = useState(null);
  const [pending, setPending] = useState(null);
  const toastTimer = useRef();
  const [flash, setFlash] = useState(null);
  const [combo, setCombo] = useState(null);
  const comboTimer = useRef();
  const viewRef = useRef(view);
  viewRef.current = view;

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
      wound: mine ? [200, 80, 200] : null,
      'story-voted': [60],
    }[e.type];
    if (e.type === 'bell') {
      vibrate(120);
      return;
    }
    if (e.type === 'combo' && (e.by === me.id || e.with === me.id)) {
      vibrate([40, 30, 40]);
      setCombo(e.x);
      clearTimeout(comboTimer.current);
      comboTimer.current = setTimeout(() => setCombo(null), 1200);
      return;
    }
    if (e.type === 'request' && e.by !== me.id) {
      const v = viewRef.current;
      if (v?.hand?.some((c) => cardMatches(c, e.symbol))) vibrate([60, 60, 60]);
      return;
    }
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

  if (view.status === 'story')
    return (
      <>
        <StoryPhone view={view} send={send} me={me} />
        {toast && <div className="toast">{toast}</div>}
      </>
    );

  const { enemy } = view;
  const myAward = view.awards?.find((a) => a.playerId === me.id);
  const playing = view.status === 'playing';
  const ability = view.hero?.ability;
  const cd = view.abilityCooldownMs;
  const isEvent = enemy?.type === 'event';
  const hasConfeti = view.hand.some((c) => c.action === 'confeti');
  const asks = (view.requests ?? []).filter((r) => r.by !== me.id && view.hand.some((c) => cardMatches(c, r.symbol)));
  const asked = new Set(asks.map((r) => r.symbol));
  const nameOf = (id) => view.names?.[id] ?? 'Alguien';
  const askable = isEvent ? ['confeti'] : Object.entries(enemy?.needs ?? {}).filter(([s, n]) => (enemy.have?.[s] ?? 0) < n).map(([s]) => s);
  const fog = view.hand.some((c) => c.useful === null);
  const hint = !playing || view.paused
    ? null
    : view.guide
      ? view.guide.text
    : view.blockedMs > 0
      ? `🚻 Estás en la cola del baño: ${Math.ceil(view.blockedMs / 1000)} s sin jugar`
    : asks.length
      ? (
          <>
            📣 {nameOf(asks[0].by)} pide <AskIcon symbol={asks[0].symbol} />: ¡tú lo tienes!
          </>
        )
    : isEvent && hasConfeti
      ? '¡Juega tu Confeti 🎊 ya para anular el evento!'
      : isEvent
        ? 'Evento ⚡: si alguien tiene Confeti 🎊, ¡que lo juegue!'
        : !fog && view.hand.length > 0 && !view.hand.some((c) => c.useful)
          ? 'Ninguna carta sirve: tira una con 🗑️ para robar otra'
          : null;

  return (
    <div className={`nv-player ${enemy?.type === 'event' ? 'under-event' : ''} ${flash ? `flash-${flash}` : ''}`}>
      <header className="nv-phone-top">
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} frozenMs={view.frozenMs} />
        {view.curse && <div className="tiny curse-line">{view.curse.emoji} {view.curse.name}: {view.curse.text}</div>}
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
        {ability && (
          <button className={`btn ability top ${playing && cd <= 0 && !view.doubleNext ? 'ready' : ''}`} disabled={!playing || cd > 0} onClick={() => send({ type: 'ability' }, 'ability')}>
            <AbilityIcon ability={ability} />
            <span className="ability-label">
              <strong>{view.doubleNext ? '¡Apuesta puesta!' : ability.name}</strong>
              <span className="tiny">{cd > 0 ? `Recargando… ${Math.ceil(cd / 1000)} s` : ability.text}</span>
            </span>
          </button>
        )}
      </header>

      {hint && <div className={`nv-hint ${asks.length ? 'ask' : ''} ${view.guide ? 'guide' : ''}`} key={view.guide?.step}>{hint}</div>}
      {playing && !view.paused && askable.length > 0 && (
        <div className="ask-row">
          <span className="small muted">Pedir:</span>
          {askable.map((s) => (
            <button key={s} className="ask-btn" onClick={() => send({ type: 'request', symbol: s }, `ask-${s}`).then((r) => r?.ok && say('📣 Pedido'))}>
              <AskIcon symbol={s} />
            </button>
          ))}
        </div>
      )}
      <main className="hand">
        {view.hand.map((card) => (
          <div key={card.id} className={`hand-card ${card.useful === null ? 'fog' : card.useful ? 'useful' : 'useless'} ${pending === card.id ? 'pending' : ''} ${card.useful && [...asked].some((s) => cardMatches(card, s)) ? 'asked' : ''}`}>
            <button className="play" onClick={() => send({ type: 'play', cardId: card.id }, card.id)} disabled={!playing}>
              <CardFace card={card} />
            </button>
            {card.useful !== true && playing && enemy?.type !== 'event' && (
              <button className="discard" onClick={() => send({ type: 'discard', cardId: card.id }, card.id)} aria-label="Descartar">
                🗑️
              </button>
            )}
          </div>
        ))}
        {view.hand.length === 0 && <p className="muted">Te has quedado sin cartas.</p>}
      </main>

      <footer className="nv-phone-bottom">
        <TutorialButton className="help-btn inline" label="❓" compact />
        <span className="muted small">
          <Sprite className="hero-mini" art={view.hero?.art} fallback={view.hero?.emoji} /> <DeckIcon /> {view.deckCount}
          {view.story && <Wounds n={view.story.wounds[me.id]} />}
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
      {combo && <div className="phone-combo">⚡ COMBO x{combo}</div>}
      {view.status === 'interlude' && (
        <div className="overlay won">
          <div className="overlay-box">
            <p className="big-emoji">🍾</p>
            <h2>¡Planta superada!</h2>
            {view.offers?.length > 0 ? (
              <>
                <p className="muted">Vota una mejora para el grupo:</p>
                <div className="vote-list">
                  {view.offers.map((u) => (
                    <button key={u.id} className={`vote-btn ${view.myVote === u.id ? 'on' : ''}`} onClick={() => send({ type: 'vote', upgrade: u.id }, `v-${u.id}`)}>
                      <span className="offer-emoji">{u.emoji}</span>
                      <span>
                        <strong className="block">{u.name}</strong>
                        <span className="small">{u.text}</span>
                      </span>
                      <span className="vote-count">{view.tally?.[u.id] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="muted">Mira la pantalla grande</p>
            )}
          </div>
        </div>
      )}
      {view.status === 'bells' && <GrapeButton view={view} send={send} />}
      {(view.status === 'won' || view.status === 'lost') && (
        <div className={`overlay ${view.status}`}>
          <div className="overlay-box">
            <p className="big-emoji">{view.status === 'won' ? '🎆' : '💀'}</p>
            <h2>{view.story ? (view.status === 'won' ? '¡Capítulo superado!' : 'Capítulo perdido') : view.status === 'won' ? (view.practice ? '¡Práctica superada!' : '¡Feliz Año Nuevo!') : 'Derrota'}</h2>
            <p className="muted">{view.reason}</p>
            {myAward && (
              <div className="my-award">
                <span className="award-emoji">{myAward.emoji}</span>
                <strong>{myAward.title}</strong>
                <span className="small">{myAward.text}</span>
              </div>
            )}
            <p className="muted">Mira la pantalla grande</p>
          </div>
        </div>
      )}
    </div>
  );
}

function GrapeButton({ view, send }) {
  const [pop, setPop] = useState(0);
  const tap = async () => {
    const res = await send({ type: 'grape' }, null);
    if (res?.hit) {
      vibrate(25);
      setPop((n) => n + 1);
    }
  };
  return (
    <div className="overlay bells phone">
      <div className="grape-box">
        <h2>{view.bells.rung === 0 ? '¡Prepárate!' : `🔔 ${view.bells.rung} / ${view.bells.count}`}</h2>
        <button className="grape-btn" key={pop} onPointerDown={tap}>
          🍇
        </button>
        <p className="big-count">{view.myGrapes} / {view.bells.count}</p>
        <p className="muted small">Toca la uva justo cuando suene cada campanada</p>
      </div>
    </div>
  );
}
