// Nochevieja en la Mazmorra — plugin de servidor.
// Fase 1: solo una prueba de sincronización (cada jugador pulsa y el host lo ve al instante).

export default {
  id: 'nochevieja',
  name: 'Nochevieja en la Mazmorra',
  minPlayers: 2,
  maxPlayers: 6,
  createGame({ players, api }) {
    const taps = Object.fromEntries(players.map((p) => [p.id, 0]));
    return {
      onAction(by, action) {
        if (action.type === 'tap' && by in taps) {
          taps[by]++;
          api.emit('tap', { playerId: by }, 'host');
        }
      },
      getHostView: () => ({ kind: 'sync-test', taps }),
      getPlayerView: (id) => ({ kind: 'sync-test', mine: taps[id] ?? 0 }),
      onPlayerLeft(id) {
        delete taps[id];
      },
    };
  },
};
