// Pantalla grande (TV/portátil): crea la sala, muestra el QR y luego la vista host del juego.
import { useCallback, useEffect, useState } from 'react';
import { emitAck, storage, useHub } from './useHub.js';
import { QRCode } from './QRCode.jsx';
import { PlayerChip } from './PlayerChip.jsx';
import { useWakeLock } from './device.js';
import { MuteButton } from './MuteButton.jsx';

function useJoinBase() {
  const [base, setBase] = useState(location.origin);
  useEffect(() => {
    fetch('/api/info')
      .then((r) => r.json())
      .then(({ publicUrl, lan }) => {
        if (publicUrl) return setBase(publicUrl.replace(/\/$/, ''));
        const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
        if (local && lan?.length) setBase(`${location.protocol}//${lan[0]}:${location.port}`);
      })
      .catch(() => {});
  }, []);
  return base;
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
  const base = useJoinBase();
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
  if (room.phase === 'playing' && game) {
    return (
      <>
        {!connected && <div className="banner">Reconectando…</div>}
        <MuteButton />
        <game.HostView hub={hub} room={room} view={view} />
      </>
    );
  }

  const joinUrl = `${base}/j/${room.code}`;
  const enough = room.players.length >= room.minPlayers;
  const start = async () => {
    const res = await emitAck('host:start');
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="screen host-lobby">
      {!connected && <div className="banner">Reconectando…</div>}
      <MuteButton />
      <header>
        <h1 className="title">{game?.title ?? room.gameName}</h1>
        {game?.tagline && <p className="tagline">{game.tagline}</p>}
      </header>
      <main className="lobby-grid">
        <section className="join-card">
          <QRCode text={joinUrl} size={300} />
          <p className="muted">Escanea con el móvil o entra en</p>
          <p className="join-url">{joinUrl.replace(/^https?:\/\//, '').replace(/\/j\/.*$/, '')}</p>
          <p className="muted">con el código</p>
          <p className="room-code">{room.code}</p>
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
          <button className="btn big" disabled={!enough} onClick={start}>
            {enough ? '¡Empezar partida!' : `Faltan ${room.minPlayers - room.players.length} jugador(es)`}
          </button>
          <button className="link" onClick={newRoom}>Crear sala nueva</button>
        </section>
      </main>
    </div>
  );
}
