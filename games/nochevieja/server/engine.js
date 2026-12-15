// Motor autoritativo de "Nochevieja en la Mazmorra".
import { SYMBOL_KEYS } from '../shared/symbols.js';
import { HAND_SIZE, HEROES, MONSTERS } from './content.js';

export const DEFAULT_CONFIG = {
  stageTimeMs: 3 * 60 * 1000,
  monstersBase: 6,
  monstersPerPlayer: 2,
};

const MAX_LOG = 30;

export function shuffle(arr, random = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class NocheviejaGame {
  constructor({ players, api, random = Math.random, config = {} }) {
    this.api = api;
    this.random = random;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.nextCardId = 1;
    this.log = [];
    this.players = new Map();
    this.order = players.map((p) => p.id);
    this.handSize = HAND_SIZE[players.length] ?? 5;
    for (const p of players) this.#addPlayer(p, HEROES.juerguista);

    const count = this.config.monstersBase + this.config.monstersPerPlayer * players.length;
    let pool = [];
    while (pool.length < count) pool = pool.concat(shuffle(MONSTERS, random));
    this.dungeon = pool.slice(0, count).map((m) => this.#enemy(m));
    this.totalEnemies = this.dungeon.length;
    this.defeated = 0;

    this.status = 'playing';
    this.timeLeftMs = this.config.stageTimeMs;
    this.lastTick = api.now();
    this.current = null;
    this.#reveal();
    this.#log('¡Empieza la noche! Que no se acabe el tiempo…', 'info');
  }

  // ---------- montaje ----------
  #addPlayer(p, hero) {
    const deck = [];
    for (const [kind, n] of Object.entries(hero.deck)) {
      for (let i = 0; i < n; i++) deck.push(this.#card(kind));
    }
    const state = { id: p.id, name: p.name, avatar: p.avatar, heroId: hero.id, deck: shuffle(deck, this.random), hand: [] };
    this.players.set(p.id, state);
    this.#refill(state);
  }

  #card(kind) {
    const id = `c${this.nextCardId++}`;
    if (kind === 'wild') return { id, kind: 'wild' };
    return { id, kind: 'symbol', symbols: [kind] };
  }

  #enemy(template) {
    return { ...template, id: `e${this.nextCardId++}`, type: 'monster' };
  }

  #refill(player) {
    while (player.hand.length < this.handSize && player.deck.length) player.hand.push(player.deck.pop());
  }

  #log(text, kind = 'info') {
    this.log.push({ at: this.api.now(), text, kind });
    if (this.log.length > MAX_LOG) this.log.shift();
  }

  #reveal() {
    const enemy = this.dungeon.shift();
    if (!enemy) {
      this.current = null;
      return;
    }
    this.current = { enemy, have: Object.fromEntries(SYMBOL_KEYS.map((s) => [s, 0])), table: [] };
    this.api.emit('reveal', { enemy: { name: enemy.name, emoji: enemy.emoji } });
  }

  // ---------- reglas ----------
  /** Cuántos símbolos faltan de cada tipo para el enemigo actual. */
  missing() {
    if (!this.current) return {};
    const { enemy, have } = this.current;
    return Object.fromEntries(Object.entries(enemy.needs).map(([s, n]) => [s, Math.max(0, n - (have[s] ?? 0))]).filter(([, n]) => n > 0));
  }

  /** Qué símbolo(s) aportaría esta carta al enemigo actual. Lista vacía = no sirve. */
  contribution(card) {
    const missing = { ...this.missing() };
    if (card.kind === 'wild') {
      const target = Object.keys(missing)[0];
      return target ? [target] : [];
    }
    if (card.kind !== 'symbol') return [];
    const out = [];
    for (const s of card.symbols) {
      if (missing[s] > 0) {
        missing[s]--;
        out.push(s);
      }
    }
    return out;
  }

  onAction(by, action) {
    if (this.status !== 'playing') return { ok: false, error: 'La partida ha terminado' };
    const player = this.players.get(by);
    if (!player) return { ok: false, error: 'No estás en la partida' };
    switch (action.type) {
      case 'play':
        return this.#play(player, action.cardId);
      case 'discard':
        return this.#discard(player, action.cardId);
      default:
        return { ok: false, error: 'Acción desconocida' };
    }
  }

  #play(player, cardId) {
    const idx = player.hand.findIndex((c) => c.id === cardId);
    if (idx < 0) return { ok: false, error: 'Esa carta ya no está en tu mano' };
    const card = player.hand[idx];
    if (!this.current) return { ok: false, error: 'No hay enemigo' };
    const adds = this.contribution(card);
    if (!adds.length) return { ok: false, error: 'Esa carta no hace falta ahora', code: 'not-needed' };

    player.hand.splice(idx, 1);
    for (const s of adds) this.current.have[s]++;
    this.current.table.push({ card, by: player.id });
    this.#refill(player);
    this.api.emit('played', { by: player.id, card, adds });

    if (Object.keys(this.missing()).length === 0) this.#defeatCurrent(player);
    this.#checkOutOfCards();
    return { ok: true };
  }

  /** Tirar una carta que no sirve para robar otra (gasta mazo). */
  #discard(player, cardId) {
    const idx = player.hand.findIndex((c) => c.id === cardId);
    if (idx < 0) return { ok: false, error: 'Esa carta ya no está en tu mano' };
    player.hand.splice(idx, 1);
    this.#refill(player);
    this.#checkOutOfCards();
    return { ok: true };
  }

  #defeatCurrent(finisher) {
    const { enemy } = this.current;
    this.defeated++;
    this.lastDefeated = { name: enemy.name, emoji: enemy.emoji, by: finisher?.id, at: this.api.now() };
    this.#log(`${finisher?.avatar ?? ''} ${finisher?.name ?? 'El grupo'} remata a ${enemy.emoji} ${enemy.name}`, 'defeat');
    this.api.emit('defeated', { enemy: { name: enemy.name, emoji: enemy.emoji }, by: finisher?.id });
    this.#reveal();
    if (!this.current) this.#finish('won');
  }

  #checkOutOfCards() {
    if (this.status !== 'playing' || !this.current) return;
    const anyCards = [...this.players.values()].some((p) => p.hand.length || p.deck.length);
    if (!anyCards) this.#finish('lost', 'Os habéis quedado sin cartas');
  }

  #finish(result, reason) {
    this.status = result;
    this.reason = reason ?? (result === 'won' ? '¡Mazmorra limpia antes de las campanadas!' : 'Se acabó el tiempo');
    this.#log(result === 'won' ? '🎉 ¡Victoria!' : `💀 Derrota: ${this.reason}`, result);
    this.api.emit(result === 'won' ? 'victory' : 'defeat-game', { reason: this.reason });
  }

  tick(now) {
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (this.status !== 'playing') return false;
    this.timeLeftMs = Math.max(0, this.timeLeftMs - dt);
    if (this.timeLeftMs === 0) this.#finish('lost', 'Se acabó el tiempo');
    return true;
  }

  onPlayerLeft(id) {
    this.players.delete(id);
    this.order = this.order.filter((x) => x !== id);
    this.#checkOutOfCards();
  }

  // ---------- vistas ----------
  #enemyView() {
    if (!this.current) return null;
    const { enemy, have, table } = this.current;
    return { id: enemy.id, type: enemy.type, name: enemy.name, emoji: enemy.emoji, needs: enemy.needs, have, table: table.map(({ card, by }) => ({ card, by })) };
  }

  #common() {
    return {
      status: this.status,
      reason: this.reason ?? null,
      timeLeftMs: this.timeLeftMs,
      totalTimeMs: this.config.stageTimeMs,
      enemy: this.#enemyView(),
      remaining: this.dungeon.length,
      totalEnemies: this.totalEnemies,
      defeated: this.defeated,
      lastDefeated: this.lastDefeated ?? null,
    };
  }

  getHostView() {
    return {
      ...this.#common(),
      players: this.order.map((id) => this.players.get(id)).filter(Boolean).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, hero: HEROES[p.heroId], handCount: p.hand.length, deckCount: p.deck.length })),
      log: this.log.slice(-8),
    };
  }

  getPlayerView(id) {
    const p = this.players.get(id);
    if (!p) return { ...this.#common(), spectator: true };
    return {
      ...this.#common(),
      hero: HEROES[p.heroId],
      hand: p.hand.map((c) => ({ ...c, useful: this.contribution(c).length > 0 })),
      deckCount: p.deck.length,
      handSize: this.handSize,
    };
  }
}
