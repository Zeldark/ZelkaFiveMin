import { emitAck } from '../../../hub/client/useHub.js';
import { CardFace, Requirement, Timer } from './components.jsx';

export function HostView({ room, view }) {
  if (!view) return <div className="screen center muted">Preparando la mazmorra…</div>;
  const avatarOf = (id) => room.players.find((p) => p.id === id)?.avatar ?? '❔';
  const { enemy } = view;

  return (
    <div className="nv-host">
      <header className="nv-top">
        <div className="nv-progress">
          <strong>Enemigo {Math.min(view.defeated + 1, view.totalEnemies)}/{view.totalEnemies}</strong>
          <span className="muted"> · quedan {view.remaining} en el mazo</span>
        </div>
        <Timer ms={view.timeLeftMs} total={view.totalTimeMs} big />
      </header>

      <main className="nv-stage">
        {enemy ? (
          <section className={`enemy-card type-${enemy.type}`} key={enemy.id}>
            <div className="enemy-emoji">{enemy.emoji}</div>
            <h2 className="enemy-name">{enemy.name}</h2>
            <Requirement needs={enemy.needs} have={enemy.have} />
            <div className="table">
              {enemy.table.map(({ card, by }) => (
                <span className="played" key={card.id}>
                  <CardFace card={card} small />
                  <span className="by">{avatarOf(by)}</span>
                </span>
              ))}
            </div>
          </section>
        ) : (
          <section className="enemy-card empty">🏁</section>
        )}

        <aside className="nv-side">
          <h3>Equipo</h3>
          <ul className="player-list">
            {view.players.map((p) => {
              const online = room.players.find((r) => r.id === p.id)?.connected !== false;
              return (
                <li key={p.id} className={online ? '' : 'offline'}>
                  <span className="chip">
                    <span className="avatar">{p.avatar}</span>
                    <span className="name">{p.name}</span>
                  </span>
                  <span className="muted small">
                    🃏 {p.handCount} · 📚 {p.deckCount}
                  </span>
                </li>
              );
            })}
          </ul>
          <h3>Crónica</h3>
          <ol className="log">
            {[...view.log].reverse().map((l) => (
              <li key={l.at + l.text} className={`log-${l.kind}`}>
                {l.text}
              </li>
            ))}
          </ol>
        </aside>
      </main>

      {view.status !== 'playing' && <EndOverlay view={view} />}
    </div>
  );
}

function EndOverlay({ view }) {
  const won = view.status === 'won';
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`}>
      <div className="overlay-box">
        <p className="big-emoji">{won ? '🎉' : '💀'}</p>
        <h1 className="title">{won ? '¡Victoria!' : 'Derrota'}</h1>
        <p className="tagline">{view.reason}</p>
        <p className="muted">
          Enemigos derrotados: {view.defeated}/{view.totalEnemies}
        </p>
        <div className="row">
          <button className="btn big" onClick={() => emitAck('host:start')}>Jugar otra vez</button>
          <button className="btn big secondary" onClick={() => emitAck('host:lobby')}>Volver al lobby</button>
        </div>
      </div>
    </div>
  );
}
