// Pantalla del móvil: unirse con nombre + avatar, esperar en el lobby y luego la vista del juego.
import { useCallback, useState } from 'react';
import { emitAck, storage, useHub } from './useHub.js';
import { AVATARS, randomAvatar } from './avatars.js';
import { Avatar } from './Avatar.jsx';
import { PlayerChip } from './PlayerChip.jsx';
import { useWakeLock } from './device.js';

export function PlayerScreen({ games, initialCode }) {
  const [code, setCode] = useState((initialCode ?? '').toUpperCase());
  const [me, setMe] = useState(() => (initialCode ? storage.get(`player:${initialCode.toUpperCase()}`) : null));

  const resume = useCallback(async () => {
    const saved = code && storage.get(`player:${code}`);
    if (!saved) return;
    const res = await emitAck('player:resume', { code, ...saved });
    if (!res.ok) {
      storage.set(`player:${code}`, null);
      setMe(null);
    }
  }, [code]);
  const hub = useHub(resume);
  const { room, view, connected, closed } = hub;
  useWakeLock(Boolean(me && room));

  const onJoined = (res) => {
    const session = { playerId: res.playerId, token: res.token };
    storage.set(`player:${res.code}`, session);
    storage.set('profile', { name: res.name, avatar: res.avatar });
    setCode(res.code);
    setMe(session);
    history.replaceState(null, '', `/j/${res.code}`);
  };

  const leave = async () => {
    await emitAck('player:leave');
    storage.set(`player:${code}`, null);
    setMe(null);
    hub.setRoom(null);
  };

  if (closed) {
    return (
      <div className="screen center">
        <p className="big-emoji">👋</p>
        <p>{closed}</p>
        <button className="btn" onClick={() => location.assign('/')}>Volver al inicio</button>
      </div>
    );
  }

  if (!me) return <JoinForm initialCode={code} onJoined={onJoined} />;

  const banner = !connected && <div className="banner">Reconectando…</div>;
  if (!room) return <div className="screen center">{banner}<p className="muted">Entrando en la sala…</p></div>;

  const game = games[room.gameId];
  const myPlayer = room.players.find((p) => p.id === me.playerId);

  if (room.phase === 'playing' && game) {
    return (
      <>
        {banner}
        <game.PlayerView hub={hub} room={room} view={view} me={myPlayer ?? { id: me.playerId }} />
      </>
    );
  }

  return (
    <div className="screen player-lobby">
      {banner}
      <p className="muted">Sala {room.code}</p>
      {myPlayer && <LobbyAvatar player={myPlayer} />}
      <h2>¡Hola, {myPlayer?.name}!</h2>
      <p className="muted">Mira la pantalla grande. La partida empieza cuando el host lo diga.</p>
      {game?.TutorialButton && <game.TutorialButton className="btn big" label="📖 Aprende a jugar (1 min)" compact />}
      <ul className="player-list compact">
        {room.players.map((p) => (
          <li key={p.id}>
            <PlayerChip player={p} size="sm" />
          </li>
        ))}
      </ul>
      <button className="link" onClick={leave}>Salir de la sala</button>
    </div>
  );
}

function JoinForm({ initialCode, onJoined }) {
  const profile = storage.get('profile') ?? {};
  const [code, setCode] = useState(initialCode ?? '');
  const [name, setName] = useState(profile.name ?? '');
  const [avatar, setAvatar] = useState(profile.avatar ?? randomAvatar());
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await emitAck('player:join', { code: code.trim().toUpperCase(), name, avatar });
    setBusy(false);
    if (res.ok) onJoined({ ...res, name, avatar });
    else setError(res.error);
  };

  return (
    <form className="screen join-form" onSubmit={submit}>
      <h1 className="title small">¡A la fiesta!</h1>
      {!initialCode && (
        <label>
          Código de sala
          <input className="code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" required />
        </label>
      )}
      {initialCode && <p className="muted">Sala <strong>{initialCode}</strong></p>}
      <label>
        Tu nombre
        <input value={name} onChange={(e) => setName(e.target.value.slice(0, 16))} placeholder="Ej. Miguel" maxLength={16} required autoFocus />
      </label>
      <AvatarPicker value={avatar} onChange={setAvatar} />
      {error && <p className="error">{error}</p>}
      <button className="btn big" disabled={busy || !name.trim() || code.length !== 4}>
        {busy ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}

function AvatarPicker({ value, onChange }) {
  return (
    <div className="avatar-picker" role="radiogroup" aria-label="Avatar">
      {AVATARS.map((a) => (
        <button type="button" key={a} className={a === value ? 'selected' : ''} onClick={() => onChange(a)} aria-checked={a === value} role="radio">
          <Avatar emoji={a} />
        </button>
      ))}
    </div>
  );
}

/** En la sala de espera: tocar tu avatar permite cambiarlo. */
function LobbyAvatar({ player }) {
  const [open, setOpen] = useState(false);
  const change = async (avatar) => {
    setOpen(false);
    await emitAck('player:update', { avatar });
    storage.set('profile', { ...(storage.get('profile') ?? {}), avatar });
  };
  return (
    <>
      <button className="lobby-avatar" onClick={() => setOpen(!open)} aria-label="Cambiar avatar">
        <span className="big-emoji">
          <Avatar emoji={player.avatar} />
        </span>
        <span className="tiny">{open ? 'Elige uno nuevo' : 'Toca para cambiar de avatar'}</span>
      </button>
      {open && <AvatarPicker value={player.avatar} onChange={change} />}
    </>
  );
}
