export function PlayerView({ hub, view }) {
  return (
    <div className="screen center">
      <p className="muted">Prueba de sincronización</p>
      <button className="btn huge" onClick={() => hub.action({ type: 'tap' })}>¡Pulsa!</button>
      <p className="counter">{view?.mine ?? 0}</p>
    </div>
  );
}
