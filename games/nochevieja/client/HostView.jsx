import { emitAck } from '../../../hub/client/useHub.js';
import { PlayerChip } from '../../../hub/client/PlayerChip.jsx';

// Fase 1: prueba de sincronización. Se sustituye por la partida real en la fase 2.
export function HostView({ room, view }) {
  return (
    <div className="screen center">
      <h1 className="title">Prueba de sincronización</h1>
      <p className="muted">Pulsad el botón en el móvil: los contadores deben subir al instante.</p>
      <ul className="player-list">
        {room.players.map((p) => (
          <li key={p.id}>
            <PlayerChip player={p} />
            <strong className="counter">{view?.taps?.[p.id] ?? 0}</strong>
          </li>
        ))}
      </ul>
      <button className="link" onClick={() => emitAck('host:lobby')}>Volver al lobby</button>
    </div>
  );
}
