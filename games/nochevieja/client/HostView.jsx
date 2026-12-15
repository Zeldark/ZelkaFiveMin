import { emitAck } from '../../../hub/client/useHub.js';
import { CardFace, EventCountdown, Requirement, Timer } from './components.jsx';

const hostAction = (a) => emitAck('game:action', a);

export function HostView({ room, view }) {
  if (!view) return <div className="screen center muted">Preparando la mazmorra…</div>;
  if (view.status === 'heroes') return <HeroSelect room={room} view={view} />;

  const avatarOf = (id) => room.players.find((p) => p.id === id)?.avatar ?? '❔';
  const heroOf = (id) => view.heroes.find((h) => h.id === id);
  const { enemy } = view;

  return (
    <div className="nv-host">
      <header className="nv-top">
        <div className="nv-progress">
          <div className="stage-name">{view.stage?.name}</div>
          <span className="muted">
            Carta {Math.min(view.defeatedInStage + 1, view.totalEnemies)} de {view.totalEnemies} · quedan {view.remaining}
          </span>
        </div>
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} frozenMs={view.frozenMs} big />
      </header>

      <main className="nv-stage">
        {enemy ? (
          <section className={`enemy-card type-${enemy.type}`} key={enemy.id}>
            {enemy.type !== 'monster' && <div className="enemy-type">{{ boss: '👑 Jefe', obstacle: '🚧 Obstáculo', event: '⚡ Evento' }[enemy.type]}</div>}
            <div className="enemy-emoji">{enemy.emoji}</div>
            <h2 className="enemy-name">{enemy.name}</h2>
            {enemy.type === 'event' ? (
              <>
                <p className="event-text">{enemy.text}</p>
                <EventCountdown ms={enemy.msLeft} total={enemy.totalMs} />
                <p className="muted">¡Rápido! Jugad un Confeti 🎊 para anularlo</p>
              </>
            ) : (
              <>
                <Requirement needs={enemy.needs} have={enemy.have} />
                <div className="table">
                  {enemy.table.map(({ card, by }) => (
                    <span className="played" key={card.id}>
                      <CardFace card={card} small />
                      <span className="by">{avatarOf(by)}</span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="enemy-card empty">🏁</section>
        )}

        <aside className="nv-side">
          <h3>Equipo</h3>
          <ul className="player-list">
            {view.players.map((p) => {
              const online = room.players.find((r) => r.id === p.id)?.connected !== false;
              const hero = heroOf(p.heroId);
              return (
                <li key={p.id} className={online ? '' : 'offline'}>
                  <span className="chip">
                    <span className="avatar">{p.avatar}</span>
                    <span>
                      <span className="name">{p.name}</span>
                      <span className="tiny block">
                        {hero?.emoji} {hero?.name}
                      </span>
                    </span>
                  </span>
                  <span className="muted small right">
                    🃏 {p.handCount} · 📚 {p.deckCount}
                    <span className="block">{p.cooldownMs > 0 ? `${hero?.ability.emoji} ${Math.ceil(p.cooldownMs / 1000)} s` : `${hero?.ability.emoji} lista`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <h3>Crónica</h3>
          <ol className="log">
            {[...view.log].reverse().map((l) => (
              <li key={l.id} className={`log-${l.kind}`}>
                {l.text}
              </li>
            ))}
          </ol>
        </aside>
      </main>

      {view.status === 'interlude' && <Interlude view={view} />}
      {(view.status === 'won' || view.status === 'lost') && <EndOverlay view={view} />}
    </div>
  );
}

function HeroSelect({ room, view }) {
  const pickedBy = (heroId) => room.players.filter((p) => view.picks[p.id] === heroId);
  const waiting = room.players.filter((p) => !view.picks[p.id]);
  return (
    <div className="screen hero-select">
      <h1 className="title">Elegid vuestros héroes</h1>
      <p className="tagline">Cada uno elige en su móvil. Se pueden repetir, pero mejor variar.</p>
      <div className="hero-grid">
        {view.heroes.map((h) => (
          <div className={`hero-card ${pickedBy(h.id).length ? 'picked' : ''}`} key={h.id}>
            <div className="hero-emoji">{h.emoji}</div>
            <h3>{h.name}</h3>
            <p className="muted small">{h.description}</p>
            <p className="ability">
              {h.ability.emoji} <strong>{h.ability.name}</strong>: {h.ability.text}
            </p>
            <div className="pickers">{pickedBy(h.id).map((p) => <span key={p.id} title={p.name}>{p.avatar}</span>)}</div>
          </div>
        ))}
      </div>
      <p className="muted">{waiting.length ? `Esperando a: ${waiting.map((p) => p.name).join(', ')}` : '¡Todos listos!'}</p>
      <button className="btn big center-self" onClick={() => hostAction({ type: 'begin' })}>
        {waiting.length ? 'Empezar (héroe al azar para el resto)' : '¡A la mazmorra!'}
      </button>
    </div>
  );
}

function Interlude({ view }) {
  return (
    <div className="overlay won">
      <div className="overlay-box">
        <p className="big-emoji">🍾</p>
        <h1 className="title">¡{view.stage?.name} superada!</h1>
        <p className="tagline">Os quedaban {Math.ceil(view.timeLeftMs / 1000)} segundos.</p>
        <p className="muted">Respirad, rellenad las copas… La siguiente planta es más dura.</p>
        <button className="btn big" onClick={() => hostAction({ type: 'continue' })}>
          Subir a la planta {view.stage.index + 2}
        </button>
      </div>
    </div>
  );
}

function EndOverlay({ view }) {
  const won = view.status === 'won';
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`}>
      <div className="overlay-box">
        <p className="big-emoji">{won ? '🎆' : '💀'}</p>
        <h1 className="title">{won ? '¡Feliz Año Nuevo!' : 'Derrota'}</h1>
        <p className="tagline">{view.reason}</p>
        <ul className="stats">
          <li>
            <strong>{view.stage ? view.stage.index + (won ? 1 : 0) : 0}</strong> plantas superadas
          </li>
          <li>
            <strong>{view.stats.defeated}</strong> enemigos derrotados
          </li>
          <li>
            <strong>{view.stats.eventsCancelled}</strong> eventos anulados
          </li>
          <li>
            <strong>{view.stats.cardsPlayed}</strong> cartas jugadas
          </li>
        </ul>
        <div className="row">
          <button className="btn big" onClick={() => emitAck('host:start')}>Jugar otra vez</button>
          <button className="btn big secondary" onClick={() => emitAck('host:lobby')}>Volver al lobby</button>
        </div>
      </div>
    </div>
  );
}
