import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { RoomManager } from '../hub/server/RoomManager.js';
import { serverGames } from '../games/registry.server.js';

export async function startHub(games = serverGames) {
  const http = createServer();
  const io = new Server(http);
  const manager = new RoomManager(io, games);
  await new Promise((r) => http.listen(0, r));
  const url = `http://localhost:${http.address().port}`;
  const clients = [];
  const client = () => {
    const s = connect(url, { transports: ['websocket'], forceNew: true });
    clients.push(s);
    s.last = {};
    for (const evt of ['room:state', 'game:view']) s.on(evt, (v) => (s.last[evt] = v));
    s.call = (event, payload) => new Promise((res) => s.emit(event, payload, res));
    return s;
  };
  const close = async () => {
    clients.forEach((c) => c.close());
    clearInterval(manager.gc);
    for (const room of manager.rooms.values()) room.stopGame();
    io.close();
  };
  return { manager, client, close, url };
}

export const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
