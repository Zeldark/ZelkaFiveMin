// Pantalla grande (TV/portátil): crea la sala, muestra el QR y luego la vista host del juego.
import { useCallback, useEffect, useState } from 'react';
import { emitAck, storage, useHub } from './useHub.js';
import { QRCode } from './QRCode.jsx';
import { PlayerChip } from './PlayerChip.jsx';
import { useWakeLock } from './device.js';
import { MuteButton } from './MuteButton.jsx';
import { Sprite, artUrl } from './Sprite.jsx';

function useJoinBase() {
  const [base, setBase] = useState(location.origin);
  const [choices, setChoices] = useState([]);
  useEffect(() => {
    fetch('/api/info')
      .then((r) => r.json())
      .then(({ publicUrl, lan }) => {
        if (publicUrl) return setBase(publicUrl.replace(/\/$/, ''));
        const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
        if (local && lan?.length) {
          const urls = lan.map((ip) => `${location.protocol}//${ip}:${location.port}`);
          setChoices(urls);
          setBase(urls[0]);
        }
      })
      .catch(() => {});
  }, []);
  return [base, choices, setBase];
}

export function HostScreen({ games, defaultGameId }) {
  const [error, setError] = useState(null);
  const resume = useCallback(async () => {
    const saved = storage.get('host');
    if (saved) {
      const res = await emitAck('host:resume', saved);
      if (res.ok) return;
    }
    const res = await emitAck('host:create', { gameId: defaultGameId });
    if (res.ok) storage.set('host', { code: res.code, hostToken: res.hostToken });
    else setError(res.error);
  }, [defaultGameId]);
  const hub = useHub(resume);
  const [base, lanChoices, setBase] = useJoinBase();
  const [options, setOptions] = useState(() => storage.get('options') ?? {});
  const { room, view, connected } = hub;
  useWakeLock(Boolean(room));

  const newRoom = async () => {
    await emitAck('host:close');
    storage.set('host', null);
    location.reload();
  };

  if (error) return <div className="screen center"><p className="error">{error}</p></div>;
  if (!room) return <div className="screen center"><p className="muted">{connected ? 'Creando sala…' : 'Conectando con el servidor…'}</p></div>;

  const game = games[room.gameId];
  const joinUrl = `${base}/j/${room.code}`;
  if (room.phase === 'playing' && game) {
    return (
      <>
        {!connected && <div className="banner">Reconectando…</div>}
        <MuteButton />
        <game.HostView hub={hub} room={room} view={view} joinUrl={joinUrl} />
      </>
    );
  }

  const enough = room.players.length >= room.minPlayers;
  const start = async () => {
    storage.set('options', options);
    const res = await emitAck('host:start', options);
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="screen host-lobby with-bg" style={{ '--bg-art': artUrl(game?.lobbyBg) }}>
      {!connected && <div className="banner">Reconectando…</div>}
      <MuteButton />
      <header>
        <h1 className="title">
          <Sprite className="logo-img" art={game?.logo} fallback={game?.title ?? room.gameName} alt={game?.title} />
        </h1>
        {game?.tagline && <p className="tagline">{game.tagline}</p>}
      </header>
      <main className="lobby-grid">
        <section className="join-card">
          <QRCode text={joinUrl} size={300} />
          <p className="muted">Escanea con el móvil o entra en</p>
          <p className="join-url">{joinUrl.replace(/^https?:\/\//, '').replace(/\/j\/.*$/, '')}</p>
          <p className="muted">con el código</p>
          <p className="room-code">{room.code}</p>
          {lanChoices.length > 1 && (
            <label className="tiny lan-pick">
              ¿Los móviles no conectan? Prueba otra red:{' '}
              <select value={base} onChange={(e) => setBase(e.target.value)}>
                {lanChoices.map((url) => (
                  <option key={url} value={url}>
                    {url.replace(/^https?:\/\//, '')}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>
        <section className="players-card">
          <h2>
            Jugadores <span className="muted">{room.players.length}/{room.maxPlayers}</span>
          </h2>
          <ul className="player-list">
            {room.players.map((p) => (
              <li key={p.id}>
                <PlayerChip player={p} />
                <button className="link" onClick={() => emitAck('host:kick', { playerId: p.id })} title="Sacar de la sala">✕</button>
              </li>
            ))}
            {room.players.length === 0 && <li className="muted">Esperando a que entre alguien…</li>}
          </ul>
          {game?.LobbyOptions && <game.LobbyOptions options={options} setOptions={setOptions} />}
          <button className="btn big" disabled={!enough} onClick={start}>
            {enough ? '¡Empezar partida!' : `Faltan ${room.minPlayers - room.players.length} jugador(es)`}
          </button>
          <div className="row lobby-extra">
            {game?.TutorialButton && <game.TutorialButton />}
            {game?.RecordsButton && <game.RecordsButton />}
          </div>
          <button className="link" onClick={newRoom}>Crear sala nueva</button>
        </section>
      </main>
    </div>
  );
}
