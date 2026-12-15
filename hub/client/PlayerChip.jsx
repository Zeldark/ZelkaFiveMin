export function PlayerChip({ player, size = 'md' }) {
  return (
    <span className={`chip chip-${size} ${player.connected === false ? 'offline' : ''}`}>
      <span className="avatar">{player.avatar}</span>
      <span className="name">{player.name}</span>
      {player.connected === false && <span className="tiny">(desconectado)</span>}
    </span>
  );
}
