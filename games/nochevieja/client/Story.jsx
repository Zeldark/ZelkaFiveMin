// Pantallas del Modo Historia «La Última Noche del Año» (tele y móvil).
import { emitAck } from '../../../hub/client/useHub.js';
import { Sprite, artUrl } from '../../../hub/client/Sprite.jsx';
import { Avatar } from '../../../hub/client/Avatar.jsx';

const hostAction = (a) => emitAck('game:action', a);
const BELL_ART = 'historia/icono-campanada.png';

/** Fila de 12 campanadas: las conseguidas, encendidas. */
export function BellMeter({ bells, total = 12, small = false }) {
  return (
    <span className={`bell-meter ${small ? 'small' : ''}`} title={`${bells} de ${total} campanadas`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < bells ? 'on' : ''}>
          <Sprite art={BELL_ART} fallback="🔔" />
        </span>
      ))}
      <strong>{bells}/{total}</strong>
    </span>
  );
}

export const Wounds = ({ n }) => (n > 0 ? <span className="wounds" title={`${n} ${n === 1 ? 'herida' : 'heridas'}: ${n} carta${n === 1 ? '' : 's'} menos`}>{'🩹'.repeat(n)}</span> : null);

/** Imagen de escena con plan B (emoji grande) mientras no exista el dibujo. */
function SceneArt({ scene, className = '' }) {
  return <Sprite className={`scene-art ${className}`} art={scene?.art} fallback={<span className="scene-emoji">{scene?.emoji ?? '📜'}</span>} />;
}

function StoryHud({ story, players }) {
  return (
    <header className="story-hud">
      <div>
        <div className="story-title">📖 {story.title}</div>
        <div className="muted small">Capítulo {Math.min(story.chapter + 1, story.chapters.length)} de {story.chapters.length}</div>
      </div>
      <BellMeter bells={story.bells} total={story.total} />
      <div className="story-bag">
        {story.items.map((it) => (
          <span key={it.id} className="bag-item" title={`${it.name}: ${it.text}`}>{it.emoji}</span>
        ))}
        {story.upgrades.map((u, i) => (
          <span key={`${u.id}${i}`} className="bag-item up" title={`${u.name}: ${u.text}`}>{u.emoji}</span>
        ))}
      </div>
      <ul className="story-team">
        {players.map((p) => (
          <li key={p.id}>
            <Avatar emoji={p.avatar} /> {p.name} <Wounds n={story.wounds[p.id]} />
            {story.ready.includes(p.id) && <span title="Listo"> ✅</span>}
          </li>
        ))}
      </ul>
    </header>
  );
}

/** Tarjetas de votación en la tele, con los avatares de quién ha votado qué. */
function VoteCards({ vote, players }) {
  return (
    <div className={`story-options n${vote.options.length}`}>
      {vote.options.map((o) => {
        const who = players.filter((p) => vote.votes[p.id] === o.id);
        return (
          <div key={o.id} className={`story-option ${who.length ? 'has-votes' : ''}`}>
            <span className="opt-emoji">{o.emoji}</span>
            <strong>{o.name}</strong>
            <span className="small">{o.text}</span>
            {o.tag && <span className="opt-tag">{o.tag}</span>}
            <span className="offer-votes">{who.map((p) => <Avatar key={p.id} emoji={p.avatar} />)}</span>
          </div>
        );
      })}
    </div>
  );
}

function StoryMap({ story }) {
  return (
    <div className="story-map">
      <Sprite className="map-art" art="historia/mapa.jpg" fallback={<span className="map-placeholder" />} />
      <svg className="map-path" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={story.chapters.map((c) => `${c.map.x},${c.map.y}`).join(' ')} />
      </svg>
      {story.chapters.map((c, i) => (
        <div key={i} className={`map-node ${i < story.chapter ? 'done' : i === story.chapter ? 'here' : ''}`} style={{ left: `${c.map.x}%`, top: `${c.map.y}%` }}>
          <span className="node-dot">{i < story.chapter ? '✔' : i + 1}</span>
          <span className="node-label">{c.title}{c.route ? <span className="block tiny">por {c.route}</span> : null}</span>
        </div>
      ))}
    </div>
  );
}

/** Tele: todo lo que no es combate. */
export function StoryHost({ view }) {
  const { story } = view;
  const { scene, vote } = story;
  const players = view.players ?? [];
  const connected = players.length;
  const readyN = story.ready.length;
  const voted = vote ? Object.keys(vote.votes).length : 0;
  const phaseClass = `phase-${story.phase}`;
  // de fondo, la ilustración de la escena (solo las de 16:9, no los jefes)
  const bg = story.phase !== 'map' && scene?.art?.endsWith('.jpg') ? scene.art : null;

  return (
    <div className={`story-host ${phaseClass}`} style={{ '--scene-bg': artUrl(bg) }}>
      <StoryHud story={story} players={players} />
      <main className="story-main">
        {story.phase === 'map' ? (
          <section className="story-map-wrap">
            <StoryMap story={story} />
            <div className="story-box">
              <h1 className="title">{scene.title}</h1>
              <p className="story-text">{scene.text}</p>
            </div>
          </section>
        ) : (
          <section className={`story-scene ${story.phase === 'ending' ? `ending-${story.ending?.id}` : ''}`} key={scene?.title}>
            <SceneArt scene={scene} />
            <div className="story-box">
              <h1 className="title">{scene?.title}</h1>
              <p className="story-text">{scene?.text}</p>
              {story.lastWin && (
                <p className="win-line">
                  🔔 +{story.lastWin.bells} · ⏳ os sobraron {story.lastWin.timeLeftSec} s
                  {story.lastWin.healed > 0 && ' · 🩹 heridas curadas'}
                  {story.lastWin.item && ` · 🎁 ${story.lastWin.item.emoji} ${story.lastWin.item.name}: ${story.lastWin.item.text}`}
                </p>
              )}
            </div>
          </section>
        )}

        {vote && (
          <section className="story-vote">
            <h2>{vote.title} <span className="muted small">· votad en el móvil ({voted}/{connected})</span></h2>
            <VoteCards vote={vote} players={players} />
          </section>
        )}
      </main>

      <footer className="story-foot">
        {story.phase === 'ending' ? (
          <>
            <EndingRecap story={story} />
            <div className="row">
              <button className="btn big" onClick={() => emitAck('host:lobby')}>🏠 Volver al lobby</button>
            </div>
          </>
        ) : vote ? (
          <button className="btn secondary" onClick={() => hostAction({ type: 'story-next' })}>{vote.settling ? '¡Decidido!' : '⏭ Decidir ya con los votos que hay'}</button>
        ) : story.canAdvance ? (
          <>
            <span className="muted">Tocad «Seguir» en el móvil ({readyN}/{connected})</span>
            <button className="btn big" onClick={() => hostAction({ type: 'story-next' })}>{story.phase === 'lost' ? '🔁 Repetir capítulo' : 'Seguir ▶'}</button>
          </>
        ) : null}
      </footer>
    </div>
  );
}

const CHOICE_TEXT = {
  nico: { liberar: '🔓 Liberasteis a Nico', cofre: '💰 Os quedasteis el cofre' },
  abuela: { mantas: '🧣 Disteis las mantas a la Abuela', caldo: '🍲 Os tomasteis el caldo' },
  mazapan: { invitar: '🎉 Invitasteis a Mazapán', robar: '🤫 Robasteis a Mazapán' },
};

function EndingRecap({ story }) {
  return (
    <ul className="ending-recap">
      {story.choices.map((c) => (
        <li key={c.decision}>{CHOICE_TEXT[c.decision]?.[c.option] ?? c.option}</li>
      ))}
      <li>🔔 {story.bells} de {story.total} campanadas</li>
    </ul>
  );
}

/** Banda de historia encima de la partida normal (tele). */
export function StoryBattleTag({ story }) {
  return (
    <div className="story-battle-tag">
      📖 <BellMeter bells={story.bells} total={story.total} small />
      {story.items.map((it) => (
        <span key={it.id} title={`${it.name}: ${it.text}`}>{it.emoji}</span>
      ))}
    </div>
  );
}

/** Móvil: escenas, votos y finales. */
export function StoryPhone({ view, send, me }) {
  const { story } = view;
  const { scene, vote } = story;
  const myWounds = story.wounds[me.id] ?? 0;
  return (
    <div className="screen story-phone">
      <header className="story-phone-top">
        <span className="small">📖 Cap. {Math.min(story.chapter + 1, story.chapters.length)}/{story.chapters.length}</span>
        <BellMeter bells={story.bells} total={story.total} small />
      </header>
      {myWounds > 0 && <p className="small wounds-line">🩹 Tienes {myWounds} {myWounds === 1 ? 'herida' : 'heridas'}: {myWounds} carta{myWounds === 1 ? '' : 's'} menos en la mano</p>}
      <h2 className="center">{scene?.emoji} {scene?.title}</h2>
      {vote ? (
        <>
          <p className="muted center">{vote.title}</p>
          <div className="vote-list">
            {vote.options.map((o) => (
              <button key={o.id} className={`vote-btn ${view.myVote === o.id ? 'on' : ''}`} onClick={() => send({ type: 'story-vote', option: o.id }, `sv-${o.id}`)}>
                <span className="offer-emoji">{o.emoji}</span>
                <span>
                  <strong className="block">{o.name}</strong>
                  <span className="small">{o.text}</span>
                  {o.tag && <span className="tiny block">{o.tag}</span>}
                </span>
                <span className="vote-count">{vote.tally?.[o.id] ?? 0}</span>
              </button>
            ))}
          </div>
          <p className="tiny center">{view.myVote ? 'Voto hecho. Puedes cambiarlo hasta que voten todos.' : 'Vota: gana la mayoría (empate = sorteo)'}</p>
        </>
      ) : story.phase === 'ending' ? (
        <>
          <p className="big-emoji center">{scene?.emoji}</p>
          <p className="center">{scene?.text}</p>
          <p className="muted center">Mira la pantalla grande</p>
        </>
      ) : (
        <>
          <p className="muted center">📺 Leed la historia en la tele</p>
          {story.canAdvance && (
            <button className={`btn big ${view.imReady ? 'secondary' : ''}`} disabled={view.imReady} onClick={() => send({ type: 'story-ready' }, 'ready')}>
              {view.imReady ? '✅ Esperando al resto…' : story.phase === 'lost' ? '🔁 ¡Otra vez!' : 'Seguir ▶'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
