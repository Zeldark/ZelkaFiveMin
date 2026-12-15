// Nochevieja en la Mazmorra — plugin de servidor.
import { NocheviejaGame } from './engine.js';

export default {
  id: 'nochevieja',
  name: 'Nochevieja en la Mazmorra',
  minPlayers: 2,
  maxPlayers: 6,
  createGame: ({ players, api, options }) => new NocheviejaGame({ players, api, config: options?.config }),
};
