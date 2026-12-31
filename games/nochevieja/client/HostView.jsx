import { useEffect, useState } from 'react';
import { emitAck, storage, useEffectListener } from '../../../hub/client/useHub.js';
import { sfx } from '../../../hub/client/sfx.js';
import { AbilityIcon, CardFace, DeckIcon, EventCountdown, Requirement, AskIcon, Timer } from './components.jsx';
import { Confetti, useFloaters } from './fx.jsx';
import { Sprite, artUrl } from '../../../hub/client/Sprite.jsx';
import { QRCode } from '../../../hub/client/QRCode.jsx';
import { Avatar } from '../../../hub/client/Avatar.jsx';
import { useMusic } from '../../../hub/client/music.js';
import { TutorialButton } from './Tutorial.jsx';
import { setVoiceEnabled, speak, voiceEnabled } from '../../../hub/client/voice.js';
import { StoryBattleTag, StoryHost } from './Story.jsx';

const hostAction = (a) => emitAck('game:action', a);

const SOUND_FOR = {
  'hero-picked': 'click',
  'stage-start': 'stage',
  reveal: 'reveal',
  boss: 'boss',
  event: 'event',
  played: 'play',
  'action-card': 'power',
  ability: 'power',
  'event-cancelled': 'cancel',
  'event-applied': 'error',
  defeated: 'defeat',
  'boss-defeated': 'bossDown',
  'stage-clear': 'victory',
  'time-warning': 'warning',
  victory: 'victory',
  'defeat-game': 'lose',
  request: 'click',
  combo: 'combo',
  bell: 'bell',
  vote: 'vote',
  upgrade: 'power',
  'bells-start': 'stage',
  'boss-power': 'error',
  armor: 'cancel',
  blocked: 'error',
  'story-scene': 'stage',
  'story-voted': 'power',
  wound: 'error',
};

export function HostView({ hub, room, view, joinUrl }) {
  const [floaters, float] = useFloaters();
  const [burst, setBurst] = useState(0);
  const [flash, setFlash] = useState(null);

  const nameOf = (id) => room.players.find((p) => p.id === id);
  useEffectListener(hub, (e) => {
    sfx(SOUND_FOR[e.type]);
    const who = nameOf(e.by);
    switch (e.type) {
      case 'stage-start':
        float({ art: 'banner' in e ? e.banner : `carteles/banner-planta${e.stage + 1}.png`, emoji: '🚪', text: e.name, kind: 'stage-banner' }, 2800);
        if (e.curse) setTimeout(() => float({ emoji: e.curse.emoji, text: `${e.curse.name}: ${e.curse.text}`, kind: 'bad big' }, 2600), 2900);
        break;
      case 'boss-power':
        float({ emoji: e.emoji, text: e.name, kind: 'bad' });
        setFlash('bad');
        break;
      case 'armor':
        float({ emoji: '🛡️', text: e.left ? `¡Rebota! Coraza: ${e.left}` : '¡Coraza rota!', kind: e.left ? 'bad' : 'good' });
        break;
      case 'wound':
        float({ emoji: '🩹', text: `${who?.name ?? ''} sale herido: 1 carta menos el próximo capítulo`, kind: 'bad' }, 2000);
        break;
      case 'story-voted':
        if (e.kind === 'route') break; // el cartel del capítulo ya dice el camino
        float({ emoji: e.option.emoji, text: `Decidido: ${e.option.name}`, kind: 'good big' }, 1800);
        break;
      case 'blocked':
        float({ emoji: '🚻', text: `${who?.name ?? ''} se va a la cola del baño`, kind: 'bad' }, 1800);
        break;
      case 'defeated':
        float({ emoji: '💥', text: `¡${e.enemy.name} derrotado!`, kind: 'good' });
        break;
      case 'boss-defeated':
        float({ emoji: '👑💥', text: `¡${e.enemy.name} cae!`, kind: 'good big' }, 2200);
        setBurst((b) => b + 1);
        break;
      case 'event-cancelled':
        float({ emoji: '🎊', text: `${who?.name ?? ''} lo anula`, kind: 'good' });
        setBurst((b) => b + 1);
        break;
      case 'event-applied':
        float({ emoji: e.enemy.emoji, text: e.enemy.text, kind: 'bad' }, 1800);
        setFlash('bad');
        break;
      case 'action-card':
        float({ emoji: { brindis: '🥂', uvas: '🍇', confeti: '🎊' }[e.action], text: `${who?.name ?? ''}: ${{ brindis: '¡Brindis!', uvas: '¡Uvas!', confeti: '¡Confeti!' }[e.action]}` });
        break;
      case 'ability': {
        const hero = view?.heroes.find((h) => h.id === view.picks[e.by]);
        float({ art: hero && `habilidades/ability-${hero.ability.id}.png`, emoji: hero?.ability.emoji, text: `${who?.name ?? ''}: ${hero?.ability.name}` });
        break;
      }
      case 'narrator':
      case 'guide':
        speak(e.text, { audio: e.audio });
        break;
      case 'combo':
        float({ emoji: '⚡', text: `¡COMBO x${e.x}! ${nameOf(e.with)?.name ?? ''} + ${who?.name ?? ''}`, kind: `combo good ${e.x >= 3 ? 'big' : ''}` }, 1500);
        if (e.x >= 3) setBurst((b) => b + 1);
        break;
      case 'upgrade':
        float({ emoji: e.upgrade.emoji, text: `Mejora: ${e.upgrade.name}`, kind: 'good big' }, 2200);
        break;
      case 'bell':
        setFlash('bell');
        break;
      case 'request':
        float({ emoji: '📣', text: `${who?.name ?? ''} pide ${e.symbol === 'confeti' ? 'Confeti 🎊' : ''}`, kind: 'request', symbol: e.symbol }, 1600);
        break;
      case 'boss':
        setFlash('boss');
        break;
      case 'stage-clear':
      case 'victory':
        setBurst((b) => b + 1);
        break;
      case 'defeat-game':
        setFlash('bad');
        break;
    }
  });

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 700);
    return () => clearTimeout(t);
  }, [flash]);

  // tic-tac en los últimos 10 segundos
  const secs = Math.ceil((view?.timeLeftMs ?? 0) / 1000);
  useEffect(() => {
    if (view?.status === 'playing' && secs <= 10 && secs > 0 && !(view.frozenMs > 0)) sfx('tick');
  }, [secs, view?.status]);

  const [menu, setMenu] = useState(false);
  const status = view?.status;
  const track = !view || view.paused || status === 'won' || status === 'lost' || status === 'bells' ? null : status === 'playing' ? (view.enemy?.type === 'boss' ? 'boss' : 'battle') : 'lobby';
  useMusic(track, status === 'playing' && view.timeLeftMs <= 30_000);

  const openMenu = () => {
    setMenu(true);
    if (status === 'playing' && !view.paused) hostAction({ type: 'pause' });
  };
  const closeMenu = () => {
    setMenu(false);
    if (view?.paused) hostAction({ type: 'resume' });
  };
  const menuUi = (
    <>
      <button className="menu-btn" onClick={openMenu} title="Menú (pausa)">⏸ Menú</button>
      {room.players.some((p) => !p.connected) && !menu && !view?.paused && (
        <button className="lost-banner" onClick={openMenu}>
          📵 Sin conexión: {room.players.filter((p) => !p.connected).map((p) => p.name).join(', ')} · toca aquí para ver el QR
        </button>
      )}
      {(menu || view?.paused) && <PauseMenu onClose={closeMenu} story={view?.story} battle={status === 'playing'} room={room} joinUrl={joinUrl} />}
    </>
  );

  if (!view) return <div className="screen center muted">Preparando la mazmorra…</div>;
  if (view.status === 'heroes') return <>{menuUi}<HeroSelect room={room} view={view} /></>;
  if (view.status === 'story') return <>{menuUi}<VoiceToggle /><StoryHost view={view} /></>;

  const avatarOf = (id) => room.players.find((p) => p.id === id)?.avatar ?? '❔';
  const heroOf = (id) => view.heroes.find((h) => h.id === id);
  const { enemy } = view;

  return (
    <div style={{ '--bg-art': artUrl(view.stage?.bg) }} className={`nv-host with-bg ${flash ? `flash-${flash}` : ''} ${secs <= 10 && view.status === 'playing' ? 'hurry' : ''}`}>
      {floaters}
      {menuUi}
      <VoiceToggle />
      {view.guide && view.status === 'playing' && (
        <div className="guide-banner" key={view.guide.step}>
          <span className="guide-step">🎓 Paso {view.guide.step + 1}/{view.guide.total}</span>
          <span>{view.guide.text}</span>
        </div>
      )}
      {!view.guide && view.narration && view.status === 'playing' && (
        <div className="narrator" key={view.narration.id}>
          🎙️ {view.narration.text}
        </div>
      )}
      <Confetti burst={burst} continuous={view.status === 'won'} />
      <header className="nv-top">
        <div className="nv-progress">
          <div className="stage-name">{view.practice && <span className="practice-tag">🎓 PRÁCTICA</span>} {view.stage?.name}</div>
          {view.story && <StoryBattleTag story={view.story} />}
          {view.curse && (
            <div className="curse-tag" title={view.curse.text}>
              {view.curse.emoji} {view.curse.name}: <span className="muted">{view.curse.text}</span>
            </div>
          )}
          <span className="muted">
            Carta {Math.min(view.defeatedInStage + 1, view.totalEnemies)} de {view.totalEnemies} · quedan {view.remaining}
          </span>
        </div>
        <div className="timer-wrap">
          {(view.fastMs > 0 || enemy?.power?.id === 'prisa') && <span className="fast-tag">⏩ {view.fastMs > 0 ? '×2' : '×1,5'}</span>}
          <Timer ms={view.timeLeftMs} total={view.totalTimeMs} frozenMs={view.frozenMs} big />
        </div>
      </header>

      <main className="nv-stage">
        {enemy ? (
          <section className={`enemy-card type-${enemy.type}`} key={enemy.id}>
            {enemy.type !== 'monster' && <div className="enemy-type">{{ boss: '👑 Jefe', obstacle: '🚧 Obstáculo', event: '⚡ Evento' }[enemy.type]}</div>}
            {enemy.elite && <div className="enemy-type elite">⭐ Élite · al caer da +{view.eliteRewardSec} s</div>}
            <div className={`enemy-frame frame-${enemy.type}`}>
              <div className="enemy-emoji" key={enemy.table?.length ?? 0}>
                <Sprite art={enemy.art} fallback={enemy.emoji} />
              </div>
            </div>
            <h2 className="enemy-name">{enemy.name}</h2>
            {enemy.power && (
              <p className="boss-power">
                {enemy.power.emoji} <strong>{enemy.power.name}</strong>: {enemy.power.text}
                {enemy.armor > 0 && <span className="armor"> · quedan {enemy.armor} 🛡️</span>}
              </p>
            )}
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
                      <span className="by">
                        <Avatar emoji={avatarOf(by)} />
                      </span>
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
              const req = view.requests?.find((r) => r.by === p.id);
              const online = room.players.find((r) => r.id === p.id)?.connected !== false;
              const hero = heroOf(p.heroId);
              return (
                <li key={p.id} className={online ? '' : 'offline'}>
                  <span className="chip">
                    <span className="avatar">
                      <Avatar emoji={p.avatar} />
                    </span>
                    <span>
                      <span className="name">{p.name}</span>
                      {req && (
                        <span className="req-badge">
                          📣 <AskIcon symbol={req.symbol} />
                        </span>
                      )}
                      <span className="tiny block">
                        {hero?.emoji} {hero?.name}
                      </span>
                    </span>
                  </span>
                  <span className="muted small right">
                    🃏 {p.handCount} · <DeckIcon /> {p.deckCount}
                    <span className="block">
                      <AbilityIcon ability={hero?.ability} /> {p.cooldownMs > 0 ? `${Math.ceil(p.cooldownMs / 1000)} s` : 'lista'}
                    </span>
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
      {view.status === 'bells' && <Bells view={view} />}
      {(view.status === 'won' || view.status === 'lost') && (view.story ? <ChapterOver view={view} /> : <EndOverlay view={view} />)}
    </div>
  );
}

function VoiceToggle() {
  const [on, setOn] = useState(voiceEnabled());
  return (
    <button
      className="voice-btn"
      title={on ? 'Silenciar al narrador' : 'Activar la voz del narrador'}
      onClick={() => {
        setVoiceEnabled(!on);
        setOn(!on);
      }}
    >
      {on ? '🎙️' : '🤐'}
    </button>
  );
}

/** Fin de un capítulo del Modo Historia: unos segundos antes de la siguiente escena. */
function ChapterOver({ view }) {
  const won = view.status === 'won';
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`}>
      <div className="overlay-box">
        <p className="big-emoji">{won ? '🔔' : '💀'}</p>
        <h1 className="title">{won ? '¡Capítulo superado!' : 'Capítulo perdido'}</h1>
        <p className="tagline">{won ? 'Recuperáis campanadas…' : `${view.reason ?? ''}. Se repite el capítulo.`}</p>
      </div>
    </div>
  );
}

function PauseMenu({ onClose, story, battle, room, joinUrl }) {
  const lost = room?.players.filter((p) => !p.connected) ?? [];
  const [confirm, setConfirm] = useState(null);
  const go = async (event) => {
    await emitAck(event);
  };
  return (
    <div className="overlay pause-menu">
      <div className="overlay-box">
        <p className="big-emoji">⏸</p>
        <h1 className="title">Pausa</h1>
        <p className="muted">El reloj está parado. Los móviles no pueden jugar hasta seguir.</p>
        {confirm ? (
          <>
            <p className="tagline">
              {confirm === 'retry' ? '¿Repetir este capítulo desde el mapa?' : confirm === 'host:start' ? '¿Empezar la partida de cero?' : story ? '¿Salir al lobby? La historia está guardada: podréis seguir desde este capítulo.' : '¿Salir al lobby? Se pierde la partida.'}
            </p>
            <button className="btn big" onClick={() => (confirm === 'retry' ? hostAction({ type: 'story-retry' }).then(onClose) : go(confirm))}>Sí</button>
            <button className="btn big secondary" onClick={() => setConfirm(null)}>No</button>
          </>
        ) : (
          <>
            <button className="btn big" onClick={onClose}>▶ Seguir jugando</button>
            <TutorialButton className="btn big secondary" />
            {!story && <button className="btn big secondary" onClick={() => setConfirm('host:start')}>🔄 Reiniciar partida</button>}
            {story && battle && <button className="btn big secondary" onClick={() => setConfirm('retry')}>🔁 Repetir capítulo</button>}
            <button className="btn big secondary" onClick={() => setConfirm('host:lobby')}>🏠 Volver al lobby</button>
          </>
        )}
        {joinUrl && (
          <div className="rejoin">
            <QRCode text={joinUrl} size={170} />
            <div>
              <strong>¿Se le ha cerrado a alguien?</strong>
              <p>Que escanee el QR y escriba <b>el mismo nombre</b> que tenía. Vuelve con sus cartas.</p>
              <p className="room-code-small">Sala {room.code}</p>
              {lost.length > 0 && <p className="lost-list">📵 Sin conexión: {lost.map((p) => p.name).join(', ')}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function HeroSelect({ room, view }) {
  const pickedBy = (heroId) => room.players.filter((p) => view.picks[p.id] === heroId);
  const waiting = room.players.filter((p) => !view.picks[p.id]);
  return (
    <div className="screen hero-select with-bg" style={{ '--bg-art': artUrl('fondos/bg-lobby.jpg') }}>
      {view.story && <p className="story-title center">📖 Modo Historia · {view.story.title}</p>}
      <h1 className="title">Elegid vuestros héroes</h1>
      <p className="tagline">Cada uno elige en su móvil. Se pueden repetir, pero mejor variar.</p>
      <div className="hero-grid">
        {view.heroes.map((h) => (
          <div className={`hero-card ${pickedBy(h.id).length ? 'picked' : ''}`} key={h.id}>
            <div className="hero-emoji">
              <Sprite art={h.art} fallback={h.emoji} />
            </div>
            <h3>{h.name}</h3>
            <p className="muted small">{h.description}</p>
            <p className="ability">
              <AbilityIcon ability={h.ability} /> <strong>{h.ability.name}</strong>: {h.ability.text}
            </p>
            <div className="pickers">{pickedBy(h.id).map((p) => <span key={p.id} title={p.name}>
                  <Avatar emoji={p.avatar} />
                </span>)}</div>
          </div>
        ))}
      </div>
      <p className="muted">{waiting.length ? `Esperando a: ${waiting.map((p) => p.name).join(', ')}` : '¡Todos listos!'}</p>
      <TutorialButton className="btn secondary center-self" label="📖 Cómo se juega (para los nuevos)" />
      <button className="btn big center-self" onClick={() => hostAction({ type: 'begin' })}>
        {waiting.length ? 'Empezar (héroe al azar para el resto)' : view.story ? '📖 ¡Que empiece la historia!' : '¡A la mazmorra!'}
      </button>
    </div>
  );
}

function Interlude({ view }) {
  const voted = Object.keys(view.votes ?? {}).length;
  return (
    <div className="overlay won">
      <div className="overlay-box wide">
        <p className="big-emoji">🍾</p>
        <h1 className="title">¡{view.stage?.name} superada!</h1>
        <p className="tagline">Os quedaban {Math.ceil(view.timeLeftMs / 1000)} segundos.</p>
        {view.offers?.length > 0 ? (
          <>
            <p className="muted">Votad en el móvil una mejora para el resto de la partida ({voted}/{view.players.length} votos)</p>
            <div className="offers">
              {view.offers.map((u) => (
                <div key={u.id} className="offer">
                  <span className="offer-emoji">{u.emoji}</span>
                  <strong>{u.name}</strong>
                  <span className="small muted">{u.text}</span>
                  <span className="offer-votes">
                    {view.players.filter((p) => view.votes[p.id] === u.id).map((p) => (
                      <Avatar key={p.id} emoji={p.avatar} />
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="muted">Respirad, rellenad las copas… La siguiente planta es más dura.</p>
        )}
        <button className="btn big" onClick={() => hostAction({ type: 'continue' })}>
          Subir a la planta {view.stage.index + 2}
        </button>
      </div>
    </div>
  );
}

function Bells({ view }) {
  const { rung, count, nextInMs } = view.bells;
  return (
    <div className="overlay bells">
      <div className="bells-box">
        <h1 className="title">{rung === 0 ? '¡Preparad las uvas!' : `🔔 ${rung}`}</h1>
        <div className={`bell-clock ${rung > 0 ? 'ring' : ''}`} key={rung}>
          🕛
        </div>
        <div className="bell-dots">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className={i < rung ? 'on' : ''}>🍇</span>
          ))}
        </div>
        <p className="tagline">{rung === 0 ? `Toca la uva del móvil con cada campanada · ${Math.ceil(nextInMs / 1000)}…` : 'Toca la uva con cada campanada'}</p>
        <ul className="bell-players">
          {view.players.map((p) => (
            <li key={p.id}>
              <Avatar emoji={p.avatar} /> {p.name} <strong>{p.grapes}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Replay({ highlights, onDone }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (i >= highlights.length) return onDone();
    sfx(highlights[i].kind === 'boss' ? 'bossDown' : 'reveal');
    const t = setTimeout(() => setI(i + 1), 2600);
    return () => clearTimeout(t);
  }, [i]);
  const h = highlights[i];
  if (!h) return null;
  return (
    <div className="overlay replay" onClick={onDone}>
      <div className="replay-box" key={i}>
        <p className="muted small">🎬 Lo mejor de la partida · {i + 1}/{highlights.length}</p>
        {h.art ? <Sprite className="replay-art" art={h.art} fallback={h.emoji} /> : <span className="replay-emoji">{h.emoji}</span>}
        <h2 className="title">{h.text}</h2>
        <p className="muted">Planta {h.stage + 1}{h.secs != null ? ` · quedaban ${h.secs} s` : ''}</p>
        <button className="btn secondary" onClick={onDone}>Saltar ⏭</button>
      </div>
    </div>
  );
}

function RecordBox({ record }) {
  if (!record) return null;
  const { newRecord, comboRecord, best, unlocked = [], totals } = record;
  if (!newRecord && !comboRecord && !unlocked.length && !totals) return null;
  return (
    <div className="record-box">
      {newRecord && best && <p className="record-new">🏆 ¡Nuevo récord! {fmtSecs(best.usedMs)} en total</p>}
      {comboRecord && <p className="record-new">⚡ ¡Nuevo récord de combo!</p>}
      {unlocked.map((a) => (
        <p key={a.id} className="unlocked">
          {a.emoji} <strong>Logro desbloqueado: {a.name}</strong> <span className="muted small">· {a.text}</span>
        </p>
      ))}
      {totals && <p className="tiny">Logros: {totals.achievements}/{totals.of} · Partidas: {totals.played} · Victorias: {totals.wins}</p>}
    </div>
  );
}

const fmtSecs = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;

function startReal() {
  const options = { ...(storage.get('options') ?? {}), mode: 'normal' };
  storage.set('options', options);
  emitAck('host:start', options);
}

function Awards({ awards, players }) {
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return (
    <ul className="awards">
      {awards.map((a, i) => {
        const p = byId[a.playerId];
        if (!p) return null;
        return (
          <li key={a.playerId} style={{ animationDelay: `${0.4 + i * 0.35}s` }}>
            <span className="award-emoji">{a.emoji}</span>
            <span className="avatar">
              <Avatar emoji={p.avatar} />
            </span>
            <span>
              <strong className="block">{a.title}</strong>
              <span className="block">{p.name}</span>
              <span className="tiny block">{a.text}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function EndOverlay({ view }) {
  const won = view.status === 'won';
  const [replayDone, setReplayDone] = useState(!view.highlights?.length);
  if (!replayDone) return <Replay highlights={view.highlights} onDone={() => setReplayDone(true)} />;
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`}>
      <div className="overlay-box">
        <Sprite className="big-emoji end-art" art={won ? 'pantallas/victory.jpg' : 'pantallas/defeat.jpg'} fallback={won ? '🎆' : '💀'} />
        <h1 className="title">{won ? (view.practice ? '¡Práctica superada!' : '¡Feliz Año Nuevo!') : 'Derrota'}</h1>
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
        <RecordBox record={view.record} />
        {view.awards?.length > 0 && <Awards awards={view.awards} players={view.players} />}
        <div className="row">
          {view.practice && <button className="btn big" onClick={startReal}>⚔️ ¡Partida de verdad!</button>}
          <button className={`btn big ${view.practice ? 'secondary' : ''}`} onClick={() => emitAck('host:start')}>{view.practice ? 'Repetir práctica' : 'Jugar otra vez'}</button>
          <button className="btn big secondary" onClick={() => emitAck('host:lobby')}>Volver al lobby</button>
        </div>
      </div>
    </div>
  );
}
