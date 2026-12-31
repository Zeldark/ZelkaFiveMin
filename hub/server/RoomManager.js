// Núcleo reutilizable del hub: salas, jugadores, reconexión y sincronización.
// No sabe nada de ningún juego concreto: cada juego es un plugin (ver hub/server/README del plugin en games/).
import { randomBytes, randomUUID } from 'node:crypto';

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O para no confundir
const ROOM_TTL_MS = 3 * 60 * 60 * 1000; // una sala inactiva 3 h se borra
const TICK_MS = 250;
const MAX_NAME = 16;

const token = () => randomBytes(16).toString('hex');

export class RoomManager {
  /**
   * @param {import('socket.io').Server} io
   * @param {Record<string, GamePlugin>} games plugins de juego por id
   */
  constructor(io, games) {
    this.io = io;
    this.games = games;
    /** @type {Map<string, Room>} */
    this.rooms = new Map();
    io.on('connection', (socket) => this.#bind(socket));
    this.gc = setInterval(() => this.#collectGarbage(), 10 * 60 * 1000);
    this.gc.unref?.();
  }

  #newCode() {
    for (let i = 0; i < 1000; i++) {
      let code = '';
      for (let j = 0; j < 4; j++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('No quedan códigos libres');
  }

  #bind(socket) {
    const on = (event, handler) =>
      socket.on(event, (payload = {}, ack = () => {}) => {
        if (typeof payload === 'function') [payload, ack] = [{}, payload];
        try {
          const res = handler(payload ?? {});
          if (typeof ack === 'function') ack(res ?? { ok: true });
        } catch (err) {
          console.error(`[hub] ${event}:`, err);
          if (typeof ack === 'function') ack({ ok: false, error: err.publicMessage ?? 'Error inesperado' });
        }
      });

    // ---------- Host ----------
    on('host:create', ({ gameId }) => {
      const plugin = this.games[gameId] ?? Object.values(this.games)[0];
      const room = new Room(this, this.#newCode(), plugin);
      this.rooms.set(room.code, room);
      room.attachHost(socket);
      console.log(`[hub] sala ${room.code} creada (${plugin.id})`);
      return { ok: true, code: room.code, hostToken: room.hostToken };
    });

    on('host:resume', ({ code, hostToken }) => {
      const room = this.rooms.get(String(code).toUpperCase());
      if (!room || room.hostToken !== hostToken) return { ok: false, error: 'Sala no encontrada' };
      room.attachHost(socket);
      return { ok: true, code: room.code, hostToken: room.hostToken };
    });

    // ---------- Jugador ----------
    on('player:join', ({ code, name, avatar }) => {
      const room = this.rooms.get(String(code ?? '').toUpperCase().trim());
      if (!room) return { ok: false, error: 'No existe ninguna sala con ese código' };
      return room.addPlayer(socket, name, avatar);
    });

    on('player:resume', ({ code, playerId, token: t }) => {
      const room = this.rooms.get(String(code ?? '').toUpperCase());
      const player = room?.players.get(playerId);
      if (!player || player.token !== t) return { ok: false, error: 'Sesión caducada' };
      room.attachPlayer(socket, player);
      return { ok: true, playerId: player.id, token: player.token, code: room.code };
    });

    // ---------- Acciones dentro de una sala ----------
    const ctx = () => socket.data; // { code, role: 'host'|'player', playerId }
    const roomOf = () => this.rooms.get(ctx().code);
    const asHost = (fn) => (p) => {
      const room = roomOf();
      if (!room || ctx().role !== 'host') return { ok: false, error: 'Solo la pantalla host puede hacer eso' };
      return fn(room, p);
    };

    on('host:start', asHost((room, opts) => room.startGame(opts)));
    on('host:lobby', asHost((room) => room.backToLobby()));
    on('host:kick', asHost((room, { playerId }) => room.removePlayer(playerId)));
    on('host:close', asHost((room) => this.closeRoom(room.code)));

    on('player:leave', () => {
      const room = roomOf();
      if (room && ctx().role === 'player') room.removePlayer(ctx().playerId);
      socket.data = {};
    });

    on('player:update', ({ name, avatar }) => {
      const room = roomOf();
      const player = room?.players.get(ctx().playerId);
      if (!player) return { ok: false };
      if (name) player.name = cleanName(name);
      if (avatar) player.avatar = String(avatar).slice(0, 8);
      room.syncAll();
    });

    on('game:action', (action) => {
      const room = roomOf();
      if (!room?.game) return { ok: false, error: 'No hay partida en curso' };
      const by = ctx().role === 'host' ? 'host' : ctx().playerId;
      if (!by) return { ok: false };
      return room.gameAction(by, action);
    });

    socket.on('disconnect', () => {
      const room = roomOf();
      if (!room) return;
      if (ctx().role === 'host' && room.hostSocketId === socket.id) room.hostSocketId = null;
      if (ctx().role === 'player') {
        const p = room.players.get(ctx().playerId);
        if (p && p.socketId === socket.id) {
          p.socketId = null;
          room.game?.onPlayerConnection?.(p.id, false);
        }
      }
      room.syncAll();
    });
  }

  closeRoom(code) {
    const room = this.rooms.get(code);
    if (!room) return;
    room.stopGame();
    this.io.to(room.channel).emit('room:closed');
    this.io.in(room.channel).socketsLeave(room.channel);
    this.rooms.delete(code);
  }

  #collectGarbage() {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (now - room.lastActivity > ROOM_TTL_MS) this.closeRoom(room.code);
    }
  }
}

class PublicError extends Error {
  constructor(msg) {
    super(msg);
    this.publicMessage = msg;
  }
}

const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

export class Room {
  constructor(manager, code, plugin) {
    this.manager = manager;
    this.io = manager.io;
    this.code = code;
    this.channel = `room:${code}`;
    this.plugin = plugin;
    this.hostToken = token();
    this.hostSocketId = null;
    /** @type {Map<string, {id,name,avatar,token,socketId,joinedAt}>} */
    this.players = new Map();
    this.phase = 'lobby'; // lobby | playing
    this.game = null;
    this.timer = null;
    this.lastActivity = Date.now();
  }

  touch() {
    this.lastActivity = Date.now();
  }

  attachHost(socket) {
    this.#leaveOtherRoom(socket);
    this.hostSocketId = socket.id;
    socket.data = { code: this.code, role: 'host' };
    socket.join(this.channel);
    this.touch();
    this.syncAll();
  }

  addPlayer(socket, rawName, avatar) {
    const name = cleanName(rawName);
    if (!name) return { ok: false, error: 'Escribe un nombre' };
    const same = [...this.players.values()].find((p) => p.name.toLowerCase() === name.toLowerCase());
    // Volver a entrar: si el móvil perdió la sesión (se cerró el navegador, otro navegador...),
    // con el mismo nombre recupera su sitio. En partida vale siempre; en el lobby, si estaba desconectado.
    if (same && (this.phase !== 'lobby' || !same.socketId)) {
      this.attachPlayer(socket, same);
      return { ok: true, playerId: same.id, token: same.token, code: this.code, rejoined: true };
    }
    if (same) return { ok: false, error: 'Ese nombre ya está cogido' };
    if (this.phase !== 'lobby') {
      const lost = [...this.players.values()].filter((p) => !p.socketId).map((p) => p.name);
      return { ok: false, error: lost.length ? `La partida ya ha empezado. Si se te ha cerrado, escribe tu nombre exacto: ${lost.join(', ')}` : 'La partida ya ha empezado. Si se te ha cerrado, escribe exactamente el mismo nombre que tenías.' };
    }
    if (this.players.size >= this.plugin.maxPlayers) return { ok: false, error: 'La sala está llena' };
    const player = { id: randomUUID(), name, avatar: String(avatar ?? '🥳').slice(0, 8), token: token(), socketId: null, joinedAt: Date.now() };
    this.players.set(player.id, player);
    this.attachPlayer(socket, player);
    return { ok: true, playerId: player.id, token: player.token, code: this.code };
  }

  attachPlayer(socket, player) {
    this.#leaveOtherRoom(socket);
    // si el jugador ya tenía otro socket (p. ej. otra pestaña), lo desconectamos
    if (player.socketId && player.socketId !== socket.id) {
      const old = this.io.sockets.sockets.get(player.socketId);
      if (old) {
        old.emit('room:replaced');
        old.data = {};
        old.leave(this.channel);
      }
    }
    player.socketId = socket.id;
    socket.data = { code: this.code, role: 'player', playerId: player.id };
    socket.join(this.channel);
    this.touch();
    this.game?.onPlayerConnection?.(player.id, true);
    this.syncAll();
  }

  #leaveOtherRoom(socket) {
    const prev = socket.data?.code;
    if (prev && prev !== this.code) socket.leave(`room:${prev}`);
  }

  removePlayer(playerId) {
    const p = this.players.get(playerId);
    if (!p) return { ok: false };
    this.players.delete(playerId);
    const s = p.socketId && this.io.sockets.sockets.get(p.socketId);
    if (s) {
      s.emit('room:kicked');
      s.leave(this.channel);
      s.data = {};
    }
    this.game?.onPlayerLeft?.(playerId);
    this.syncAll();
    return { ok: true };
  }

  publicPlayers() {
    return [...this.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map(({ id, name, avatar, socketId }) => ({ id, name, avatar, connected: Boolean(socketId) }));
  }

  roomState() {
    return {
      code: this.code,
      gameId: this.plugin.id,
      gameName: this.plugin.name,
      minPlayers: this.plugin.minPlayers,
      maxPlayers: this.plugin.maxPlayers,
      phase: this.phase,
      hostConnected: Boolean(this.hostSocketId),
      players: this.publicPlayers(),
    };
  }

  // ---------- Partida ----------
  startGame(options = {}) {
    // "Jugar otra vez" reutiliza las opciones de la última partida
    if (options && Object.keys(options).length) this.lastOptions = options;
    options = this.lastOptions ?? {};
    const n = this.players.size;
    if (n < this.plugin.minPlayers) throw new PublicError(`Hacen falta al menos ${this.plugin.minPlayers} jugadores`);
    this.stopGame();
    this.phase = 'playing';
    const api = {
      sync: () => this.syncGame(),
      // efectos puntuales (sonidos, vibración, animaciones): to = 'all' | 'host' | playerId | [playerIds]
      emit: (type, payload = {}, to = 'all') => this.#emitEffect(type, payload, to),
      now: () => Date.now(),
    };
    this.game = this.plugin.createGame({ players: this.publicPlayers(), options, api });
    if (this.game.tick) {
      this.timer = setInterval(() => {
        if (this.game?.tick(Date.now()) !== false) this.syncGame();
      }, TICK_MS);
    }
    this.touch();
    this.syncAll();
    return { ok: true };
  }

  stopGame() {
    clearInterval(this.timer);
    this.timer = null;
    this.game?.dispose?.();
    this.game = null;
  }

  backToLobby() {
    this.stopGame();
    this.phase = 'lobby';
    this.syncAll();
    return { ok: true };
  }

  gameAction(by, action) {
    this.touch();
    const res = this.game.onAction(by, action ?? {});
    this.syncGame();
    return res ?? { ok: true };
  }

  #emitEffect(type, payload, to) {
    const evt = { type, ...payload };
    const targets = to === 'all' ? [this.channel] : [].concat(to).map((id) => (id === 'host' ? this.hostSocketId : this.players.get(id)?.socketId)).filter(Boolean);
    if (targets.length) this.io.to(targets).emit('game:effect', evt);
  }

  // ---------- Sincronización ----------
  syncAll() {
    this.io.to(this.channel).emit('room:state', this.roomState());
    this.syncGame();
  }

  syncGame() {
    if (!this.game) return;
    if (this.hostSocketId) this.io.to(this.hostSocketId).emit('game:view', this.game.getHostView());
    for (const p of this.players.values()) {
      if (p.socketId) this.io.to(p.socketId).emit('game:view', this.game.getPlayerView(p.id));
    }
  }
}

/**
 * @typedef {object} GamePlugin
 * @property {string} id
 * @property {string} name
 * @property {number} minPlayers
 * @property {number} maxPlayers
 * @property {(ctx: {players: {id,name,avatar}[], options: object, api: GameApi}) => GameInstance} createGame
 *
 * @typedef {object} GameApi
 * @property {() => void} sync              reenviar vistas ahora
 * @property {(type: string, payload?: object, to?: string|string[]) => void} emit  efecto puntual
 * @property {() => number} now
 *
 * @typedef {object} GameInstance
 * @property {(by: string, action: object) => any} onAction   by = playerId o 'host'
 * @property {() => object} getHostView
 * @property {(playerId: string) => object} getPlayerView
 * @property {(now: number) => boolean|void} [tick]          llamado cada 250 ms; devolver false evita sincronizar
 * @property {(playerId: string, connected: boolean) => void} [onPlayerConnection]
 * @property {(playerId: string) => void} [onPlayerLeft]
 * @property {() => void} [dispose]
 */
