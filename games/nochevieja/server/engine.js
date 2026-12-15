// Motor autoritativo de "Nochevieja en la Mazmorra".
import { SYMBOL_KEYS } from '../shared/symbols.js';
import { ACTIONS, BOSSES, EVENT_COUNTDOWN_MS, EVENTS, HAND_SIZE, HEROES, MONSTERS, OBSTACLES, PLAYER_TIME, STAGES } from './content.js';

export const DEFAULT_CONFIG = {
  stages: STAGES,
  // todos juegan a la vez, así que el trabajo de cada planta crece con el grupo
  monstersPerPlayer: 5,
  extraSymbolFrom: 4, // a partir de este número de jugadores, cada monstruo pide 1 símbolo más
  bossExtraPerPlayers: 1, // +1 a cada símbolo del jefe por cada jugador por encima de 2
  playerTime: PLAYER_TIME,
  eventCountdownMs: EVENT_COUNTDOWN_MS,
  timeMultiplier: 1,
};

const MAX_LOG = 40;

export function shuffle(arr, random = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Estados: heroes (elegir héroe) → playing → interlude (entre plantas) → playing … → won | lost
 */
export class NocheviejaGame {
  constructor({ players, api, random = Math.random, config = {} }) {
    this.api = api;
    this.random = random;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.nextId = 1;
    this.log = [];
    this.players = new Map();
    this.order = players.map((p) => p.id);
    for (const p of players) this.players.set(p.id, { id: p.id, name: p.name, avatar: p.avatar, heroId: null, deck: [], hand: [], discard: [], cooldownUntil: 0 });
    this.status = 'heroes';
    this.stageIndex = -1;
    this.stats = { defeated: 0, eventsCancelled: 0, cardsPlayed: 0 };
    this.timeLeftMs = 0;
    this.lastTick = api.now();
    this.current = null;
  }

  get handSize() {
    return this.config.handSize?.[this.players.size] ?? HAND_SIZE[this.players.size] ?? 5;
  }

  #id(prefix) {
    return `${prefix}${this.nextId++}`;
  }

  #log(text, kind = 'info') {
    this.log.push({ at: this.api.now(), id: this.nextId++, text, kind });
    if (this.log.length > MAX_LOG) this.log.shift();
  }

  // ======================= Héroes =======================
  #pickHero(player, heroId) {
    if (!HEROES[heroId]) return { ok: false, error: 'Ese héroe no existe' };
    player.heroId = heroId;
    this.api.emit('hero-picked', { by: player.id, heroId });
    return { ok: true };
  }

  #begin() {
    const free = shuffle(Object.keys(HEROES), this.random);
    for (const p of this.players.values()) {
      if (!p.heroId) {
        const taken = new Set([...this.players.values()].map((x) => x.heroId));
        p.heroId = free.find((h) => !taken.has(h)) ?? free[0];
      }
    }
    this.#startStage(0);
    return { ok: true };
  }

  // ======================= Plantas =======================
  #startStage(index) {
    const stage = this.config.stages[index];
    const n = this.players.size;
    this.stageIndex = index;
    this.status = 'playing';
    this.timeLeftMs = Math.round(stage.timeMs * this.config.timeMultiplier * (this.config.playerTime?.[n] ?? 1));
    this.stageTimeMs = this.timeLeftMs;
    this.frozenUntil = 0;
    this.pendingExtra = 0;
    this.lastTick = this.api.now();

    // mazos y manos nuevos en cada planta
    for (const p of this.players.values()) {
      p.deck = this.#buildDeck(HEROES[p.heroId]);
      p.hand = [];
      p.discard = [];
      p.cooldownUntil = 0;
      this.#refill(p);
    }

    const pick = (list, count) => {
      let pool = [];
      while (pool.length < count) pool = pool.concat(shuffle(list, this.random));
      return pool.slice(0, count);
    };
    // todos juegan a la vez: el trabajo de cada planta crece con el número de jugadores
    const monsters = pick(MONSTERS, stage.monsters + Math.round(this.config.monstersPerPlayer * n)).map((m) => ({ ...m, type: 'monster' }));
    if (n >= this.config.extraSymbolFrom) {
      for (const m of monsters) {
        const s = SYMBOL_KEYS[Math.floor(this.random() * SYMBOL_KEYS.length)];
        m.needs = { ...m.needs, [s]: (m.needs[s] ?? 0) + 1 };
      }
    }
    const obstacles = pick(OBSTACLES, stage.obstacles).map((o) => ({ ...o, type: 'obstacle' }));
    const events = pick(EVENTS, stage.events).map((e) => ({ ...e, eventId: e.id, type: 'event' }));
    // el primer enemigo nunca es un evento
    const rest = shuffle([...monsters.slice(1), ...obstacles, ...events], this.random);
    const boss = { ...BOSSES[index % BOSSES.length], type: 'boss' };
    boss.needs = this.#scaleBoss(boss.needs, n);
    this.dungeon = [monsters[0], ...rest, boss].map((e) => ({ ...e, id: this.#id('e') }));
    this.totalEnemies = this.dungeon.length;
    this.defeatedInStage = 0;

    this.#log(`🚪 ${stage.name}`, 'stage');
    this.api.emit('stage-start', { stage: index, name: stage.name });
    this.#reveal();
  }

  #scaleBoss(needs, n) {
    const extra = Math.max(0, Math.floor((n - 2) / this.config.bossExtraPerPlayers));
    return Object.fromEntries(Object.entries(needs).map(([s, k]) => [s, k + extra]));
  }

  #buildDeck(hero) {
    const deck = [];
    for (const [kind, count] of Object.entries(hero.deck)) {
      for (let i = 0; i < count; i++) deck.push(this.#card(kind));
    }
    return shuffle(deck, this.random);
  }

  #card(kind) {
    const id = this.#id('c');
    if (kind === 'wild') return { id, kind: 'wild' };
    if (ACTIONS[kind]) return { id, kind: 'action', action: kind };
    return { id, kind: 'symbol', symbols: kind.split('+') };
  }

  /** Si el mazo se acaba, el descarte se baraja y vuelve a ser mazo. */
  #recycle(player) {
    if (!player.deck.length && player.discard.length) {
      player.deck = shuffle(player.discard, this.random);
      player.discard = [];
    }
  }

  #refill(player) {
    while (player.hand.length < this.handSize) {
      this.#recycle(player);
      if (!player.deck.length) break;
      player.hand.push(player.deck.pop());
    }
  }

  #draw(player, n) {
    for (let i = 0; i < n; i++) {
      this.#recycle(player);
      if (!player.deck.length) break;
      player.hand.push(player.deck.pop());
    }
  }

  #reveal() {
    const enemy = this.dungeon.shift();
    if (!enemy) {
      this.current = null;
      return;
    }
    if (enemy.type !== 'event' && enemy.type !== 'boss' && this.pendingExtra) {
      enemy.needs = { ...enemy.needs };
      for (let i = 0; i < this.pendingExtra; i++) {
        const s = SYMBOL_KEYS[Math.floor(this.random() * SYMBOL_KEYS.length)];
        enemy.needs[s] = (enemy.needs[s] ?? 0) + 1;
      }
      this.pendingExtra = 0;
    }
    // Lista VIP del Portero: el evento ni entra
    if (enemy.type === 'event' && this.ward > 0) {
      this.ward--;
      this.stats.eventsCancelled++;
      this.#log(`📋 «${enemy.name}» no estaba en la lista: ¡fuera!`, 'cancel');
      this.api.emit('event-cancelled', { by: this.wardBy, enemy: { name: enemy.name } });
      return this.#reveal();
    }
    this.current = { enemy, have: Object.fromEntries(SYMBOL_KEYS.map((s) => [s, 0])), table: [] };
    if (enemy.type === 'event') {
      this.current.endsAt = this.api.now() + this.config.eventCountdownMs;
      this.#log(`${enemy.emoji} Evento: ${enemy.name}`, 'event');
      this.api.emit('event', { enemy: { name: enemy.name, emoji: enemy.emoji, text: enemy.text } });
    } else {
      this.api.emit(enemy.type === 'boss' ? 'boss' : 'reveal', { enemy: { name: enemy.name, emoji: enemy.emoji } });
      if (enemy.type === 'boss') this.#log(`${enemy.emoji} ¡Aparece el jefe: ${enemy.name}!`, 'boss');
    }
  }

  // ======================= Reglas =======================
  missing() {
    if (!this.current || this.current.enemy.type === 'event') return {};
    const { enemy, have } = this.current;
    return Object.fromEntries(
      Object.entries(enemy.needs)
        .map(([s, n]) => [s, Math.max(0, n - (have[s] ?? 0))])
        .filter(([, n]) => n > 0),
    );
  }

  isEvent() {
    return this.current?.enemy.type === 'event';
  }

  /** Qué aporta una carta ahora mismo. Lista vacía = no sirve. */
  contribution(card) {
    if (card.kind === 'action') {
      if (card.action === 'confeti') return this.isEvent() ? ['confeti'] : [];
      return [card.action];
    }
    const missing = { ...this.missing() };
    if (card.kind === 'wild') {
      const target = Object.keys(missing)[0];
      return target ? [target] : [];
    }
    const out = [];
    for (const s of card.symbols ?? []) {
      if (missing[s] > 0) {
        missing[s]--;
        out.push(s);
      }
    }
    return out;
  }

  onAction(by, action) {
    if (by === 'host') {
      if (action.type === 'begin' && this.status === 'heroes') return this.#begin();
      if (action.type === 'pause' && this.status === 'playing') {
        this.paused = true;
        this.api.emit('paused', {});
        return { ok: true };
      }
      if (action.type === 'resume' && this.paused) {
        this.paused = false;
        this.api.emit('resumed', {});
        return { ok: true };
      }
      if (action.type === 'continue' && this.status === 'interlude') {
        this.#startStage(this.stageIndex + 1);
        return { ok: true };
      }
      return { ok: false, error: 'Ahora no' };
    }
    const player = this.players.get(by);
    if (!player) return { ok: false, error: 'No estás en la partida' };
    if (action.type === 'pickHero') {
      if (this.status !== 'heroes') return { ok: false, error: 'Ya no se puede cambiar de héroe' };
      return this.#pickHero(player, action.heroId);
    }
    if (this.status !== 'playing') return { ok: false, error: 'Espera a la pantalla grande' };
    if (this.paused) return { ok: false, error: 'Partida en pausa' };
    switch (action.type) {
      case 'play':
        return this.#play(player, action.cardId);
      case 'discard':
        return this.#discard(player, action.cardId);
      case 'ability':
        return this.#ability(player);
      default:
        return { ok: false, error: 'Acción desconocida' };
    }
  }

  #take(player, cardId) {
    const idx = player.hand.findIndex((c) => c.id === cardId);
    if (idx < 0) return null;
    const card = player.hand.splice(idx, 1)[0];
    if (!card.ability) player.discard.push(card);
    return card;
  }

  #play(player, cardId) {
    const card = player.hand.find((c) => c.id === cardId);
    if (!card) return { ok: false, error: 'Esa carta ya no está en tu mano' };
    if (!this.current) return { ok: false, error: 'No hay enemigo' };
    const adds = this.contribution(card);
    if (!adds.length) {
      if (this.isEvent()) return { ok: false, error: 'Solo el Confeti 🎊 sirve contra un evento', code: 'not-needed' };
      return { ok: false, error: 'Esa carta no hace falta ahora', code: 'not-needed' };
    }
    this.#take(player, cardId);
    this.stats.cardsPlayed++;

    if (card.kind === 'action') {
      this.#playAction(player, card);
    } else {
      for (const s of adds) this.current.have[s]++;
      if (player.doubleNext) {
        // Doble o nada: cada símbolo aportado cuenta otra vez si aún hace falta
        player.doubleNext = false;
        for (const s of adds) if (this.missing()[s] > 0) this.current.have[s]++;
      }
      this.current.table.push({ card, by: player.id });
      this.api.emit('played', { by: player.id, card, adds });
    }
    this.#refill(player);

    if (this.current && !this.isEvent() && Object.keys(this.missing()).length === 0) this.#defeatCurrent(player);
    this.#checkOutOfCards();
    return { ok: true };
  }

  #playAction(player, card) {
    const a = ACTIONS[card.action];
    if (card.action === 'brindis') {
      for (const p of this.players.values()) this.#draw(p, 2);
      this.#log(`${a.emoji} ${player.name} propone un brindis: ¡todos roban 2!`, 'action');
    } else if (card.action === 'uvas') {
      const now = this.api.now();
      this.frozenUntil = Math.max(this.frozenUntil, now) + 5000;
      this.#log(`${a.emoji} ${player.name} se come las uvas: reloj parado 5 s`, 'action');
    } else if (card.action === 'confeti') {
      this.#cancelEvent(player, a.emoji);
    }
    this.api.emit('action-card', { by: player.id, action: card.action });
  }

  #cancelEvent(player, emoji) {
    const { enemy } = this.current;
    this.stats.eventsCancelled++;
    this.#log(`${emoji} ${player.name} anula «${enemy.name}»`, 'cancel');
    this.api.emit('event-cancelled', { by: player.id, enemy: { name: enemy.name } });
    this.#reveal();
  }

  #discard(player, cardId) {
    if (!this.#take(player, cardId)) return { ok: false, error: 'Esa carta ya no está en tu mano' };
    this.#refill(player);
    this.#checkOutOfCards();
    return { ok: true };
  }

  #ability(player) {
    const hero = HEROES[player.heroId];
    const ab = hero.ability;
    const now = this.api.now();
    if (now < player.cooldownUntil) return { ok: false, error: `Recargando: ${Math.ceil((player.cooldownUntil - now) / 1000)} s` };
    const enemy = this.current?.enemy;
    let text;
    switch (ab.id) {
      case 'tiempo':
        this.timeLeftMs += 10_000;
        text = 'gana 10 segundos';
        break;
      case 'robar':
        this.#draw(player, 3);
        text = 'roba 3 cartas';
        break;
      case 'comodin': {
        const target = Object.keys(this.missing())[0];
        if (!target) return { ok: false, error: 'Ahora no hay símbolos que cubrir' };
        this.current.have[target]++;
        this.current.table.push({ card: { id: this.#id('c'), kind: 'wild', ability: true }, by: player.id });
        text = 'cubre un símbolo con su pase VIP';
        break;
      }
      case 'petardo':
        if (enemy?.type !== 'monster') return { ok: false, error: 'Solo funciona contra monstruos normales' };
        text = `revienta a ${enemy.name}`;
        break;
      case 'coro':
        for (const p of this.players.values()) if (p !== player) this.#draw(p, 2);
        text = 'canta el estribillo: los demás roban 2';
        break;
      case 'portero':
        this.ward = (this.ward ?? 0) + 1;
        this.wardBy = player.id;
        text = 'el próximo evento no pasará de la puerta';
        break;
      case 'doble':
        if (player.doubleNext) return { ok: false, error: 'Ya tienes la apuesta puesta' };
        player.doubleNext = true;
        text = 'apuesta doble: su próxima carta cuenta dos veces';
        break;
      case 'desviar':
        if (this.isEvent()) {
          player.cooldownUntil = now + ab.cooldownMs;
          this.#cancelEvent(player, ab.emoji);
          this.api.emit('ability', { by: player.id, ability: ab.id });
          return { ok: true };
        }
        if (!enemy || enemy.type === 'boss') return { ok: false, error: 'No funciona contra jefes' };
        this.dungeon.splice(this.dungeon.length - 1, 0, enemy); // antes del jefe
        text = `manda a ${enemy.name} al fondo del mazo`;
        break;
      default:
        return { ok: false };
    }
    player.cooldownUntil = now + ab.cooldownMs;
    this.#log(`${ab.emoji} ${player.name} usa ${ab.name}: ${text}`, 'ability');
    this.api.emit('ability', { by: player.id, ability: ab.id });
    if (ab.id === 'petardo') this.#defeatCurrent(player);
    else if (ab.id === 'desviar') this.#reveal();
    else if (ab.id === 'comodin' && Object.keys(this.missing()).length === 0) this.#defeatCurrent(player);
    return { ok: true };
  }

  #defeatCurrent(finisher) {
    const { enemy } = this.current;
    this.stats.defeated++;
    this.defeatedInStage++;
    this.lastDefeated = { name: enemy.name, emoji: enemy.emoji, by: finisher?.id, at: this.api.now() };
    this.#log(`${finisher?.avatar ?? ''} ${finisher?.name ?? 'El grupo'} derrota a ${enemy.emoji} ${enemy.name}`, enemy.type === 'boss' ? 'boss-defeat' : 'defeat');
    this.api.emit(enemy.type === 'boss' ? 'boss-defeated' : 'defeated', { enemy: { name: enemy.name, emoji: enemy.emoji, art: enemy.art }, by: finisher?.id });
    if (enemy.type === 'boss') return this.#stageClear();
    this.#reveal();
  }

  #stageClear() {
    this.current = null;
    if (this.stageIndex >= this.config.stages.length - 1) return this.#finish('won');
    this.status = 'interlude';
    this.#log(`🎉 ¡${this.config.stages[this.stageIndex].name} superada!`, 'stage');
    this.api.emit('stage-clear', { stage: this.stageIndex });
  }

  // ======================= Eventos =======================
  #applyEvent() {
    const { enemy } = this.current;
    const players = this.order.map((id) => this.players.get(id)).filter(Boolean);
    switch (enemy.eventId) {
      case 'hielo':
        this.timeLeftMs = Math.max(0, this.timeLeftMs - 15_000);
        break;
      case 'cunado':
        for (const p of players) {
          for (let i = 0; i < 2 && p.hand.length; i++) p.discard.push(...p.hand.splice(Math.floor(this.random() * p.hand.length), 1));
        }
        break;
      case 'apagon':
        for (const p of players) {
          p.deck = shuffle([...p.deck, ...p.hand], this.random);
          p.hand = [];
          this.#refill(p);
        }
        break;
      case 'cambio': {
        const hands = players.map((p) => p.hand);
        players.forEach((p, i) => (p.hand = hands[(i - 1 + hands.length) % hands.length]));
        break;
      }
      case 'villancico':
        this.pendingExtra += 2;
        break;
    }
    this.#log(`${enemy.emoji} ${enemy.name}: ${enemy.text}`, 'event-hit');
    this.api.emit('event-applied', { enemy: { name: enemy.name, emoji: enemy.emoji, text: enemy.text } });
    this.#reveal();
    if (this.timeLeftMs === 0) this.#finish('lost', 'Se acabó el tiempo');
    this.#checkOutOfCards();
  }

  #checkOutOfCards() {
    if (this.status !== 'playing' || !this.current || this.isEvent()) return;
    const anyCards = [...this.players.values()].some((p) => p.hand.length || p.deck.length || p.discard.length);
    if (!anyCards) this.#finish('lost', 'Os habéis quedado sin cartas');
  }

  #finish(result, reason) {
    if (this.status === 'won' || this.status === 'lost') return;
    this.status = result;
    this.reason = reason ?? '¡Habéis vencido al Último Segundo del Año! Feliz año nuevo 🥂';
    this.#log(result === 'won' ? '🎉 ¡Victoria!' : `💀 Derrota: ${this.reason}`, result);
    this.api.emit(result === 'won' ? 'victory' : 'defeat-game', { reason: this.reason });
  }

  tick(now) {
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (this.status !== 'playing') return false;
    if (this.paused) {
      // El reloj se detiene: corremos todas las marcas de tiempo absolutas.
      if (this.current?.endsAt) this.current.endsAt += dt;
      if (this.frozenUntil) this.frozenUntil += dt;
      for (const p of this.players.values()) if (p.cooldownUntil) p.cooldownUntil += dt;
      return false;
    }
    const frozenPart = Math.max(0, Math.min(now, this.frozenUntil) - (now - dt));
    const before = this.timeLeftMs;
    this.timeLeftMs = Math.max(0, this.timeLeftMs - (dt - frozenPart));
    if (before > 30_000 && this.timeLeftMs <= 30_000) this.api.emit('time-warning', {});
    if (this.isEvent() && now >= this.current.endsAt) this.#applyEvent();
    if (this.timeLeftMs === 0) this.#finish('lost', 'Se acabó el tiempo');
    return true;
  }

  onPlayerLeft(id) {
    this.players.delete(id);
    this.order = this.order.filter((x) => x !== id);
    if (this.players.size === 0) this.#finish('lost', 'No queda nadie');
    this.#checkOutOfCards();
  }

  // ======================= Vistas =======================
  #enemyView() {
    if (!this.current) return null;
    const { enemy, have, table, endsAt } = this.current;
    const base = { id: enemy.id, type: enemy.type, name: enemy.name, emoji: enemy.emoji, art: enemy.art };
    if (enemy.type === 'event') return { ...base, text: enemy.text, msLeft: Math.max(0, endsAt - this.api.now()), totalMs: this.config.eventCountdownMs };
    return { ...base, needs: enemy.needs, have, table };
  }

  #common() {
    const stage = this.config.stages[this.stageIndex];
    const now = this.api.now();
    return {
      status: this.status,
      paused: Boolean(this.paused),
      reason: this.reason ?? null,
      stage: stage ? { index: this.stageIndex, name: stage.name, bg: stage.bg, total: this.config.stages.length } : null,
      timeLeftMs: this.timeLeftMs,
      totalTimeMs: this.stageTimeMs ?? 0,
      frozenMs: Math.max(0, (this.frozenUntil ?? 0) - now),
      enemy: this.#enemyView(),
      remaining: this.dungeon?.length ?? 0,
      totalEnemies: this.totalEnemies ?? 0,
      defeatedInStage: this.defeatedInStage ?? 0,
      stats: this.stats,
      heroes: Object.values(HEROES).map(({ id, name, emoji, art, description, ability }) => ({ id, name, emoji, art, description, ability })),
      picks: Object.fromEntries([...this.players.values()].map((p) => [p.id, p.heroId])),
    };
  }

  getHostView() {
    const now = this.api.now();
    return {
      ...this.#common(),
      players: this.order
        .map((id) => this.players.get(id))
        .filter(Boolean)
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, heroId: p.heroId, handCount: p.hand.length, deckCount: p.deck.length, cooldownMs: Math.max(0, p.cooldownUntil - now) })),
      log: this.log.slice(-8),
    };
  }

  getPlayerView(id) {
    const p = this.players.get(id);
    if (!p) return { ...this.#common(), spectator: true };
    const hero = p.heroId ? HEROES[p.heroId] : null;
    return {
      ...this.#common(),
      hero: hero && { id: hero.id, name: hero.name, emoji: hero.emoji, art: hero.art, ability: hero.ability },
      abilityCooldownMs: Math.max(0, p.cooldownUntil - this.api.now()),
      doubleNext: Boolean(p.doubleNext),
      hand: p.hand.map((c) => ({ ...c, ...(c.kind === 'action' ? ACTIONS[c.action] : {}), useful: this.contribution(c).length > 0 })),
      deckCount: p.deck.length,
      handSize: this.handSize,
    };
  }
}
