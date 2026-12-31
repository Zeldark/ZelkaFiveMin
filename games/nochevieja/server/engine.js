// Motor autoritativo de "Nochevieja en la Mazmorra".
import { SYMBOL_KEYS } from '../shared/symbols.js';
import { GUIDE, LINES, fill, voiceId } from './narrator.js';

const SYMBOL_NAME = { sword: 'espada', shield: 'escudo', arrow: 'flecha', magic: 'magia' };
const PLURAL = { sword: 'espadas', shield: 'escudos', arrow: 'flechas', magic: 'magia' };
import { ACHIEVEMENTS, ACTIONS, BELLS, BOSS_POOLS, COMBO_WINDOW_MS, UPGRADES, BOSS_POWERS, CURSES, ELITE, EVENT_COUNTDOWN_MS, EVENTS, HAND_SIZE, HEROES, MONSTERS, OBSTACLES, PLAYER_TIME, STAGES } from './content.js';

export const DEFAULT_CONFIG = {
  stages: STAGES,
  // todos juegan a la vez, así que el trabajo de cada planta crece con el grupo
  monstersPerPlayer: 5,
  extraSymbolFrom: 4, // a partir de este número de jugadores, cada monstruo pide 1 símbolo más
  bossExtraPerPlayers: 1, // +1 a cada símbolo del jefe por cada jugador por encima de 2
  playerTime: PLAYER_TIME,
  eventCountdownMs: EVENT_COUNTDOWN_MS,
  timeMultiplier: 1,
  practice: false, // en práctica no se pierde
  bosses: BOSS_POOLS, // una lista de jefes por planta; se sortea uno
  eliteChance: 0.2, // probabilidad de que un monstruo sea de élite
  curseFrom: 1, // planta (desde 0) a partir de la cual se sortea un ambiente; null = nunca
  bossPowers: true,
  bossExtra: 0, // símbolos extra de cada tipo en los jefes (Hardcore)
  eliteRewardMs: ELITE.rewardMs,
  difficulty: 'normal',
  upgrades: true, // votar mejoras entre plantas
  bells: true, // campanadas al vencer al último jefe
  records: null, // { submit(summary) => { records, newRecord, unlocked } } para guardar récords
  narrator: true, // frases graciosas en la tele
  guided: false, // práctica guiada paso a paso
  handPenalty: null, // { playerId: n } cartas de menos en la mano (heridas del Modo Historia)
  bellsCount: BELLS.count, // campanadas del final
};

const REQUEST_MS = 6000;

const MAX_LOG = 40;

const newStats = () => ({ combos: 0, grapes: 0, played: 0, symbols: 0, kills: 0, bossKills: 0, cancels: 0, firsts: 0, discards: 0, abilities: 0, party: 0, requests: 0 });

// Premios del final, por orden de importancia. Cada jugador recibe uno como mucho.
const AWARDS = [
  { stat: 'symbols', emoji: '👑', title: 'MVP de la Nochevieja', text: (n) => `${n} símbolos aportados` },
  { stat: 'bossKills', emoji: '🐉', title: 'Matajefes', text: (n) => `Remató ${n} ${n === 1 ? 'jefe' : 'jefes'}` },
  { stat: 'cancels', emoji: '🎊', title: 'Lluvia de Confeti', text: (n) => `Anuló ${n} ${n === 1 ? 'evento' : 'eventos'}` },
  { stat: 'kills', emoji: '🗡️', title: 'Golpe de gracia', text: (n) => `Remató ${n} enemigos` },
  { stat: 'firsts', emoji: '⚡', title: 'Manos rápidas', text: (n) => `Primero en atacar ${n} veces` },
  { stat: 'party', emoji: '🥂', title: 'Alma de la fiesta', text: (n) => `${n} brindis y uvas` },
  { stat: 'abilities', emoji: '✨', title: 'Superpoderes', text: (n) => `Usó su habilidad ${n} veces` },
  { stat: 'discards', emoji: '🗑️', title: 'Reciclaje de oro', text: (n) => `Tiró ${n} cartas a la basura` },
  { stat: 'requests', emoji: '📣', title: 'Megáfono', text: (n) => `Pidió ayuda ${n} veces` },
];
/** Qué logros consigue una partida. */
export function achievementsFor(sum) {
  const won = sum.result === 'won';
  const hard = ['dificil', 'hardcore'].includes(sum.difficulty);
  const out = [];
  if (won) out.push('primera');
  if (won && hard) out.push('dificil');
  if (won && sum.difficulty === 'hardcore') out.push('hardcore');
  if (won && sum.eventsApplied === 0) out.push('impecable');
  if (sum.grapesAny) out.push('uvas');
  if (sum.grapesAll) out.push('todos-uvas');
  if (sum.maxCombo >= 5) out.push('combo5');
  if (won && sum.lastStageLeftMs > 60_000) out.push('sobrado');
  if (won && sum.players >= 7) out.push('fiestón');
  if (won && sum.players === 2 && sum.difficulty !== 'facil') out.push('duo');
  if (sum.elites >= 8) out.push('cazador');
  if (sum.closeCall) out.push('por-los-pelos');
  return out;
}
export { ACHIEVEMENTS };

const FALLBACK_AWARDS = [
  { emoji: '💖', title: 'Corazón del grupo', text: (n) => `${n} cartas jugadas con cariño` },
  { emoji: '🍾', title: 'Invitación VIP', text: (n) => `${n} cartas jugadas` },
  { emoji: '🎈', title: 'Espíritu festivo', text: (n) => `${n} cartas jugadas` },
];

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
    for (const p of players) this.players.set(p.id, { id: p.id, name: p.name, avatar: p.avatar, heroId: null, deck: [], hand: [], discard: [], cooldownUntil: 0, stats: newStats(), lastRequestAt: 0 });
    this.status = 'heroes';
    this.stageIndex = -1;
    this.stats = { defeated: 0, eventsCancelled: 0, cardsPlayed: 0 };
    this.timeLeftMs = 0;
    this.lastTick = api.now();
    this.current = null;
    this.requests = [];
    this.upgrades = [];
    this.highlights = [];
    this.combo = { streak: 0, best: 0, last: null };
    this.eventsApplied = 0;
    this.elitesKilled = 0;
    this.closeCall = false;
    this.narration = null;
    this.guide = this.config.guided ? { step: 0, since: api.now() } : null;
    this.lastPlayAt = api.now();
  }

  // ======================= Narrador =======================
  #say(key, vars = {}, { force = false, chance = 1 } = {}) {
    if (!this.config.narrator || this.guide) return;
    const now = this.api.now();
    if (!force && this.narration && now - this.narration.at < 4000) return;
    if (chance < 1 && this.random() > chance) return;
    let list = key.split('.').reduce((o, k) => o?.[k], LINES);
    if (!Array.isArray(list)) {
      list = LINES.event.default;
      key = 'event.default';
    }
    const index = Math.floor(this.random() * list.length);
    const text = fill(list[index], vars);
    this.narration = { id: this.nextId++, text, at: now };
    this.api.emit('narrator', { text, audio: voiceId(key, index, vars) });
  }

  #sayText(text) {
    if (!this.config.narrator || this.guide) return;
    this.narration = { id: this.nextId++, text, at: this.api.now() };
    this.api.emit('narrator', { text });
  }

  // ======================= Práctica guiada =======================
  #guideTo(index) {
    if (!this.guide || index >= GUIDE.length || index === this.guide.step) return;
    this.guide = { step: index, since: this.api.now() };
    this.api.emit('guide', { text: GUIDE[index].text, step: index, audio: `guia-${GUIDE[index].id}` });
  }

  #guideOn(trigger) {
    if (!this.guide) return;
    const step = GUIDE[this.guide.step];
    if (trigger === 'event') return this.#guideTo(GUIDE.findIndex((g) => g.id === 'evento'));
    if (trigger === 'boss') return this.#guideTo(GUIDE.findIndex((g) => g.id === 'jefe'));
    if (step?.until === trigger) this.#guideTo(this.guide.step + 1);
  }

  has(upgrade) {
    return this.upgrades.filter((u) => u === upgrade).length;
  }

  #highlight(h) {
    this.highlights.push({ ...h, stage: this.stageIndex, at: this.api.now() });
  }

  get handSize() {
    const base = (this.config.handSize?.[this.players.size] ?? HAND_SIZE[this.players.size] ?? 5) + this.has('mano');
    return base + (this.curse?.id === 'resbalon' ? -1 : this.curse?.id === 'happy' ? 1 : 0);
  }

  /** Mano de un jugador: las heridas del Modo Historia quitan cartas (mínimo 3). */
  handSizeOf(player) {
    const penalty = this.config.handPenalty?.[player.id] ?? 0;
    return Math.max(3, this.handSize - penalty);
  }

  get eliteReward() {
    return Math.round((this.config.eliteRewardMs * (1 + this.has('elite')) * Math.min(1, 2.5 / this.players.size)) / 1000) * 1000;
  }

  get eventMs() {
    return this.curse?.id === 'eco' ? Math.min(3000, this.config.eventCountdownMs) : this.config.eventCountdownMs;
  }

  #pickOne(list) {
    return list[Math.floor(this.random() * list.length)];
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
    this.timeLeftMs += 20_000 * this.has('reloj');
    this.stageTimeMs = this.timeLeftMs;
    if (this.has('portero')) {
      this.ward = (this.ward ?? 0) + this.has('portero');
      this.wardBy = null;
    }
    this.frozenUntil = 0;
    this.fastUntil = 0;
    this.pendingExtra = 0;
    const cf = this.config.curseFrom;
    // una planta puede traer su ambiente fijo (Modo Historia): id, o null para ninguno
    if ('curse' in stage) this.curse = CURSES.find((c) => c.id === stage.curse) ?? null;
    else this.curse = cf != null && index >= cf ? this.#pickOne(CURSES) : null;
    this.lastTick = this.api.now();

    // mazos y manos nuevos en cada planta
    for (const p of this.players.values()) {
      p.deck = this.#buildDeck(HEROES[p.heroId]);
      for (let i = 0; i < 3 * this.has('comodines'); i++) p.deck.splice(Math.floor(this.random() * p.deck.length), 0, this.#card('wild'));
      p.hand = [];
      p.discard = [];
      p.cooldownUntil = 0;
      if (this.has('confeti') || this.config.guided) p.hand.push(this.#card('confeti'));
      this.#refill(p);
    }

    const pick = (list, count) => {
      let pool = [];
      while (pool.length < count) pool = pool.concat(shuffle(list, this.random));
      return pool.slice(0, count);
    };
    // todos juegan a la vez: el trabajo de cada planta crece con el número de jugadores
    const pool = stage.monsterPool ? MONSTERS.filter((m) => stage.monsterPool.some((k) => m.art.includes(k))) : MONSTERS;
    const monsters = pick(pool.length ? pool : MONSTERS, stage.monsters + Math.round(this.config.monstersPerPlayer * n)).map((m) => ({ ...m, type: 'monster' }));
    const addRandom = (m, k) => {
      m.needs = { ...m.needs };
      for (let i = 0; i < k; i++) {
        const s = SYMBOL_KEYS[Math.floor(this.random() * SYMBOL_KEYS.length)];
        m.needs[s] = (m.needs[s] ?? 0) + 1;
      }
    };
    for (const [i, m] of monsters.entries()) {
      if (n >= this.config.extraSymbolFrom) addRandom(m, 1);
      // el primero nunca es de élite, para arrancar suave
      if (i > 0 && this.random() < this.config.eliteChance) {
        m.elite = true;
        addRandom(m, ELITE.extraSymbols);
      }
    }
    const obstacles = pick(OBSTACLES, stage.obstacles).map((o) => ({ ...o, type: 'obstacle' }));
    const events = pick(EVENTS, stage.events).map((e) => ({ ...e, eventId: e.id, type: 'event' }));
    // el primer enemigo nunca es un evento
    const rest = shuffle([...monsters.slice(1), ...obstacles, ...(this.config.guided ? [] : events)], this.random);
    // en la práctica guiada el evento llega cuando ya sabéis jugar
    if (this.config.guided) rest.splice(Math.min(2, rest.length), 0, ...events);
    const boss = { ...this.#pickOne(this.config.bosses[index % this.config.bosses.length]), type: 'boss' };
    boss.needs = this.#scaleBoss(boss.needs, n);
    if (this.config.bossPowers) {
      const power = this.#pickOne(BOSS_POWERS);
      boss.power = power;
      if (power.id === 'coraza') boss.armor = 2 + Math.floor(n / 3);
    }
    this.dungeon = [monsters[0], ...rest, boss].map((e) => ({ ...e, id: this.#id('e') }));
    this.totalEnemies = this.dungeon.length;
    this.defeatedInStage = 0;

    this.#log(`🚪 ${stage.name}`, 'stage');
    if (stage.line) this.#sayText(stage.line);
    else this.#say(index === 0 && this.config.stages.length > 1 ? 'start' : `stage.${index}`, {}, { force: true });
    if (this.guide) this.api.emit('guide', { text: GUIDE[this.guide.step].text, step: this.guide.step });
    this.api.emit('stage-start', { stage: index, name: stage.name, curse: this.curse, ...('banner' in stage ? { banner: stage.banner } : {}) });
    if (this.curse) this.#log(`${this.curse.emoji} Ambiente: ${this.curse.name}. ${this.curse.text}`, 'event');
    this.#reveal();
  }

  #scaleBoss(needs, n) {
    const extra = Math.max(0, Math.floor((n - 2) / this.config.bossExtraPerPlayers)) + (this.config.bossExtra ?? 0);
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
    while (player.hand.length < this.handSizeOf(player)) {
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
      this.current.endsAt = this.api.now() + this.eventMs;
      this.#log(`${enemy.emoji} Evento: ${enemy.name}`, 'event');
      this.#say(`event.${enemy.eventId}`, {}, { force: true });
      this.#guideOn('event');
      this.api.emit('event', { enemy: { name: enemy.name, emoji: enemy.emoji, text: enemy.text } });
    } else {
      this.api.emit(enemy.type === 'boss' ? 'boss' : 'reveal', { enemy: { name: enemy.name, emoji: enemy.emoji } });
      if (enemy.type === 'boss') {
        this.#log(`${enemy.emoji} ¡Aparece el jefe: ${enemy.name}!`, 'boss');
        if (enemy.power) {
          this.#log(`${enemy.power.emoji} Poder: ${enemy.power.name}. ${enemy.power.text}`, 'boss');
          if (enemy.power.everyMs) this.current.nextPowerAt = this.api.now() + enemy.power.everyMs;
        }
      }
      if (enemy.elite) this.#log(`⭐ ¡${enemy.name} es de élite! Al caer da +${this.eliteReward / 1000} s`, 'boss');
      if (enemy.type === 'boss') {
        this.#say('boss', { enemy: enemy.name }, { force: true });
        this.#guideOn('boss');
      } else if (enemy.elite) this.#say('elite', { enemy: enemy.name });
    }
    this.current.saidStall = false;
    this.current.saidNoOne = false;
    this.lastPlayAt = this.api.now();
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
        this.#applyVote();
        this.#startStage(this.stageIndex + 1);
        return { ok: true };
      }
      return { ok: false, error: 'Ahora no' };
    }
    const player = this.players.get(by);
    if (!player) return { ok: false, error: 'No estás en la partida' };
    if (action.type === 'vote') return this.#vote(player, action.upgrade);
    if (action.type === 'grape') return this.#grape(player);
    if (action.type === 'pickHero') {
      if (this.status !== 'heroes') return { ok: false, error: 'Ya no se puede cambiar de héroe' };
      return this.#pickHero(player, action.heroId);
    }
    if (this.status !== 'playing') return { ok: false, error: 'Espera a la pantalla grande' };
    if (this.paused) return { ok: false, error: 'Partida en pausa' };
    const blocked = (player.blockedUntil ?? 0) - this.api.now();
    if (blocked > 0 && action.type !== 'request') return { ok: false, error: `Estás en la cola del baño 🚻 (${Math.ceil(blocked / 1000)} s)` };
    switch (action.type) {
      case 'request':
        return this.#request(player, action.symbol);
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
    const enemy = this.current.enemy;
    if (enemy.armor > 0 && card.kind !== 'action') {
      // Coraza del jefe: la carta rebota
      enemy.armor--;
      this.#take(player, cardId);
      player.stats.played++;
      this.#refill(player);
      this.#log(`🛡️ La coraza de ${enemy.name} para la carta de ${player.name} (quedan ${enemy.armor})`, 'event-hit');
      this.api.emit('armor', { by: player.id, left: enemy.armor });
      this.#checkOutOfCards();
      return { ok: true };
    }
    if (!this.isEvent() && !this.current.table.length) player.stats.firsts++;
    this.#take(player, cardId);
    this.stats.cardsPlayed++;
    player.stats.played++;

    if (card.kind === 'action') {
      this.#playAction(player, card);
    } else {
      for (const s of adds) this.current.have[s]++;
      player.stats.symbols += adds.length;
      this.#checkCombo(player, card, adds);
      if (player.doubleNext) {
        // Doble o nada: cada símbolo aportado cuenta otra vez si aún hace falta
        player.doubleNext = false;
        for (const s of adds) if (this.missing()[s] > 0) { this.current.have[s]++; player.stats.symbols++; }
      }
      this.current.table.push({ card, by: player.id });
      this.api.emit('played', { by: player.id, card, adds });
    }
    this.#refill(player);
    this.lastPlayAt = this.api.now();

    if (this.current && !this.isEvent() && Object.keys(this.missing()).length === 0) this.#defeatCurrent(player);
    else if (this.current && !this.isEvent()) {
      const miss = Object.entries(this.missing());
      if (miss.length === 1 && miss[0][1] === 1 && this.current.enemy.type !== 'monster') this.#say('almost', { symbol: SYMBOL_NAME[miss[0][0]], enemy: this.current.enemy.name }, { chance: 0.6 });
    }
    this.#checkOutOfCards();
    return { ok: true };
  }

  #checkCombo(player, card, adds) {
    const now = this.api.now();
    const window = COMBO_WINDOW_MS * (1 + this.has('combo'));
    const last = this.combo.last;
    const symbols = card.kind === 'wild' ? adds : card.symbols;
    const shared = last && last.by !== player.id && now - last.at <= window && last.enemyId === this.current.enemy.id ? symbols.find((s) => last.symbols.includes(s)) : null;
    if (shared) {
      // cadena: combos seguidos con menos de 3 s entre uno y otro
      this.combo.streak = now - (this.combo.lastComboAt ?? 0) <= 3000 ? this.combo.streak + 1 : 1;
      this.combo.lastComboAt = now;
      this.combo.best = Math.max(this.combo.best, this.combo.streak + 1);
      player.stats.combos++;
      // el combo cuenta un símbolo extra si aún hace falta
      const bonus = this.missing()[shared] > 0 ? shared : Object.keys(this.missing())[0];
      if (bonus) this.current.have[bonus]++;
      const x = this.combo.streak + 1;
      this.api.emit('combo', { by: player.id, with: last.by, symbol: shared, x });
      if (x >= 3) this.#say('combo', { n: x }, { force: true });
      if (x >= 3) this.#highlight({ kind: 'combo', emoji: '⚡', text: `¡Combo x${x}!`, by: player.id });
      // la pareja se consume: el siguiente combo necesita una pareja nueva
      this.combo.last = null;
      return;
    }
    this.combo.last = { by: player.id, symbols, at: now, enemyId: this.current.enemy.id };
  }

  #playAction(player, card) {
    const a = ACTIONS[card.action];
    if (card.action !== 'confeti') player.stats.party++;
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
    if (this.current.endsAt - this.api.now() < 1200) this.#highlight({ kind: 'save', emoji: '🎊', text: `${player.name} anula «${enemy.name}» en el último segundo`, by: player.id, art: enemy.art });
    this.stats.eventsCancelled++;
    player.stats.cancels++;
    this.#log(`${emoji} ${player.name} anula «${enemy.name}»`, 'cancel');
    this.api.emit('event-cancelled', { by: player.id, enemy: { name: enemy.name } });
    this.#say('cancelled', { name: player.name }, { force: true });
    this.#guideOn('event-done');
    this.#reveal();
  }

  #discard(player, cardId) {
    if (!this.#take(player, cardId)) return { ok: false, error: 'Esa carta ya no está en tu mano' };
    player.stats.discards++;
    this.#guideOn('discard');
    if (this.curse?.id === 'tacanos') this.timeLeftMs = Math.max(1, this.timeLeftMs - 2000);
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
          player.cooldownUntil = now + this.#cooldown(ab);
          player.stats.abilities++;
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
    player.cooldownUntil = now + this.#cooldown(ab);
    player.stats.abilities++;
    this.#guideOn('ability');
    this.#log(`${ab.emoji} ${player.name} usa ${ab.name}: ${text}`, 'ability');
    this.api.emit('ability', { by: player.id, ability: ab.id });
    if (ab.id === 'petardo') this.#defeatCurrent(player);
    else if (ab.id === 'desviar') this.#reveal();
    else if (ab.id === 'comodin' && Object.keys(this.missing()).length === 0) this.#defeatCurrent(player);
    return { ok: true };
  }

  #bossPower() {
    const { enemy } = this.current;
    this.current.nextPowerAt = this.api.now() + enemy.power.everyMs;
    if (enemy.power.id === 'regenera') {
      const placed = SYMBOL_KEYS.filter((k) => this.current.have[k] > 0);
      if (!placed.length) return;
      this.current.have[this.#pickOne(placed)]--;
      this.#log(`💚 ${enemy.name} se regenera: recupera un símbolo`, 'event-hit');
    } else if (enemy.power.id === 'grito') {
      for (const p of this.players.values()) {
        if (p.hand.length) p.discard.push(...p.hand.splice(Math.floor(this.random() * p.hand.length), 1));
      }
      this.#log(`😱 ${enemy.name} grita: todos pierden 1 carta`, 'event-hit');
    }
    this.api.emit('boss-power', { power: enemy.power.id, name: enemy.power.name, emoji: enemy.power.emoji });
  }

  #cooldown(ab) {
    return ab.cooldownMs * (this.curse?.id === 'cobertura' ? 2 : 1) * 0.7 ** this.has('recarga');
  }

  #defeatCurrent(finisher) {
    const { enemy } = this.current;
    this.stats.defeated++;
    if (finisher) finisher.stats[enemy.type === 'boss' ? 'bossKills' : 'kills']++;
    if (enemy.elite) {
      this.elitesKilled++;
      this.timeLeftMs += this.eliteReward;
      this.#log(`⭐ Élite derrotado: +${this.eliteReward / 1000} s`, 'defeat');
    }
    if (enemy.type === 'boss') this.#guideOn('boss-down');
    else this.#guideOn('defeated');
    if (enemy.type === 'boss') {
      this.lastBoss = enemy;
      this.#say('bossDown', { enemy: enemy.name, name: finisher?.name ?? 'el grupo' }, { force: true });
      this.#highlight({ kind: 'boss', emoji: '👑', text: `${finisher?.name ?? 'El grupo'} remata a ${enemy.name}`, by: finisher?.id, art: enemy.art, secs: Math.ceil(this.timeLeftMs / 1000) });
    }
    this.defeatedInStage++;
    this.lastDefeated = { name: enemy.name, emoji: enemy.emoji, by: finisher?.id, at: this.api.now() };
    this.#log(`${finisher?.avatar ?? ''} ${finisher?.name ?? 'El grupo'} derrota a ${enemy.emoji} ${enemy.name}`, enemy.type === 'boss' ? 'boss-defeat' : 'defeat');
    this.api.emit(enemy.type === 'boss' ? 'boss-defeated' : 'defeated', { enemy: { name: enemy.name, emoji: enemy.emoji, art: enemy.art }, by: finisher?.id });
    if (enemy.type === 'boss') return this.#stageClear();
    this.#reveal();
  }

  #stageClear() {
    this.current = null;
    if (this.timeLeftMs < 5000) {
      this.closeCall = true;
      this.#highlight({ kind: 'close', emoji: '😅', text: `¡Planta superada con ${(this.timeLeftMs / 1000).toFixed(1)} s!` });
    }
    this.lastStageLeftMs = this.timeLeftMs;
    if (this.stageIndex >= this.config.stages.length - 1) {
      if (this.config.bells && !this.config.practice) return this.#startBells();
      return this.#finish('won');
    }
    this.status = 'interlude';
    this.votes = new Map();
    this.offers = this.config.upgrades && !this.config.practice ? shuffle(UPGRADES, this.random).slice(0, 3) : [];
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
      case 'bano': {
        const victim = this.#pickOne(players);
        if (victim) {
          victim.blockedUntil = this.api.now() + 10_000;
          this.api.emit('blocked', { by: victim.id });
        }
        break;
      }
      case 'vecino':
        for (const p of players) p.cooldownUntil = this.api.now() + this.#cooldown(HEROES[p.heroId].ability);
        break;
      case 'resaca':
        this.fastUntil = this.api.now() + 10_000;
        break;
    }
    this.eventsApplied++;
    this.#log(`${enemy.emoji} ${enemy.name}: ${enemy.text}`, 'event-hit');
    this.api.emit('event-applied', { enemy: { name: enemy.name, emoji: enemy.emoji, text: enemy.text } });
    this.#say('applied', {}, { force: true });
    this.#guideOn('event-done');
    this.#reveal();
    if (this.timeLeftMs === 0) this.#outOfTime();
    this.#checkOutOfCards();
  }

  #checkOutOfCards() {
    if (this.status !== 'playing' || !this.current || this.isEvent()) return;
    const anyCards = [...this.players.values()].some((p) => p.hand.length || p.deck.length || p.discard.length);
    if (!anyCards) {
      if (!this.config.practice) return this.#finish('lost', 'Os habéis quedado sin cartas');
      for (const p of this.players.values()) {
        p.deck = this.#buildDeck(HEROES[p.heroId]);
        this.#refill(p);
      }
      this.#log('🎓 Práctica: os quedasteis sin cartas, mazos nuevos', 'info');
    }
  }

  #outOfTime() {
    if (!this.config.practice) return this.#finish('lost', 'Se acabó el tiempo');
    this.timeLeftMs = 30_000;
    this.#log('🎓 Práctica: se acabó el tiempo, os regalo 30 s', 'info');
    this.api.emit('time-warning', {});
  }

  // ======================= Mejoras =======================
  #vote(player, id) {
    if (this.status !== 'interlude' || !this.offers?.some((u) => u.id === id)) return { ok: false, error: 'Ahora no se vota' };
    this.votes.set(player.id, id);
    this.api.emit('vote', { by: player.id });
    return { ok: true };
  }

  #tally() {
    const count = Object.fromEntries((this.offers ?? []).map((u) => [u.id, 0]));
    for (const v of this.votes?.values() ?? []) if (v in count) count[v]++;
    return count;
  }

  #applyVote() {
    if (!this.offers?.length) return;
    const count = this.#tally();
    const max = Math.max(...Object.values(count));
    const best = shuffle(this.offers.filter((u) => count[u.id] === max), this.random)[0];
    this.upgrades.push(best.id);
    this.#log(`${best.emoji} Mejora elegida: ${best.name}. ${best.text}`, 'action');
    this.api.emit('upgrade', { upgrade: best });
    this.#say('upgrade', {}, { force: true });
    this.offers = [];
  }

  // ======================= Campanadas =======================
  #startBells() {
    this.status = 'bells';
    const now = this.api.now();
    this.bells = { start: now, rung: 0, times: [], hits: new Map([...this.players.keys()].map((id) => [id, new Set()])) };
    this.#log('🔔 ¡Las campanadas! Comed una uva con cada una', 'stage');
    this.api.emit('bells-start', {});
    this.#say('bells', {}, { force: true });
  }

  #grape(player) {
    if (this.status !== 'bells') return { ok: false, error: 'Aún no hay campanadas' };
    const now = this.api.now();
    const b = this.bells;
    const hits = b.hits.get(player.id) ?? new Set();
    b.hits.set(player.id, hits);
    // la uva cuenta para la campanada más cercana dentro del margen
    const next = BELLS.introMs + b.rung * BELLS.everyMs + b.start;
    let idx = -1;
    if (b.rung > 0 && now - b.times[b.rung - 1] <= BELLS.lateMs) idx = b.rung - 1;
    else if (b.rung < this.config.bellsCount && next - now <= BELLS.earlyMs) idx = b.rung;
    if (idx < 0 || hits.has(idx)) return { ok: true, hit: false };
    hits.add(idx);
    player.stats.grapes = hits.size;
    return { ok: true, hit: true };
  }

  #tickBells(now) {
    const b = this.bells;
    while (b.rung < this.config.bellsCount && now >= b.start + BELLS.introMs + b.rung * BELLS.everyMs) {
      b.times.push(now);
      b.rung++;
      this.api.emit('bell', { n: b.rung });
    }
    if (b.rung >= this.config.bellsCount && now - b.times[this.config.bellsCount - 1] > BELLS.lateMs + 300) {
      const full = [...b.hits.entries()].filter(([, h]) => h.size === this.config.bellsCount).map(([id]) => id);
      this.grapesAll = full.length === this.players.size;
      this.grapesAny = full.length > 0;
      for (const id of full) this.#highlight({ kind: 'grapes', emoji: '🍇', text: `${this.players.get(id)?.name} se come las 12 uvas`, by: id });
      this.#finish('won');
    }
  }

  // ======================= Récords y logros =======================
  #summary(result) {
    return {
      result,
      difficulty: this.config.difficulty,
      players: this.players.size,
      usedMs: Math.round(this.playMs ?? 0),
      lastStageLeftMs: this.lastStageLeftMs ?? 0,
      maxCombo: this.combo.best,
      eventsApplied: this.eventsApplied,
      elites: this.elitesKilled,
      closeCall: this.closeCall,
      grapesAny: Boolean(this.grapesAny),
      grapesAll: Boolean(this.grapesAll),
      stagesCleared: this.stageIndex + (result === 'won' ? 1 : 0),
    };
  }

  // ======================= Pedir símbolos =======================
  #request(player, symbol) {
    const valid = this.isEvent() ? symbol === 'confeti' : Boolean(this.missing()[symbol]);
    if (!valid) return { ok: false, error: this.isEvent() ? 'Ahora solo sirve el Confeti' : 'Ese símbolo ya no hace falta' };
    const now = this.api.now();
    if (now - player.lastRequestAt < 2500) return { ok: false, error: 'Espera un momento' };
    player.lastRequestAt = now;
    player.stats.requests++;
    this.requests = this.requests.filter((r) => now - r.at < REQUEST_MS && r.by !== player.id);
    this.requests.push({ by: player.id, symbol, at: now });
    this.api.emit('request', { by: player.id, symbol });
    return { ok: true };
  }

  // ======================= Premios =======================
  #awards() {
    const ps = this.order.map((id) => this.players.get(id)).filter(Boolean);
    const out = [];
    const given = new Set();
    for (const a of AWARDS) {
      const best = ps
        .filter((p) => !given.has(p.id) && p.stats[a.stat] > 0)
        .sort((x, y) => y.stats[a.stat] - x.stats[a.stat])[0];
      if (!best) continue;
      given.add(best.id);
      out.push({ playerId: best.id, emoji: a.emoji, title: a.title, text: a.text(best.stats[a.stat]) });
    }
    ps.filter((p) => !given.has(p.id)).forEach((p, i) => {
      const f = FALLBACK_AWARDS[i % FALLBACK_AWARDS.length];
      out.push({ playerId: p.id, emoji: f.emoji, title: f.title, text: f.text(p.stats.played) });
    });
    return out;
  }

  #finish(result, reason) {
    if (this.status === 'won' || this.status === 'lost') return;
    this.status = result;
    this.awards = this.#awards();
    if (!this.config.practice) {
      const sum = this.#summary(result);
      sum.achievements = achievementsFor(sum);
      try {
        this.recordResult = this.config.records?.submit(sum) ?? { unlocked: [], newRecord: false };
      } catch {
        this.recordResult = { unlocked: [], newRecord: false };
      }
      this.summaryResult = sum;
    }
    this.reason = reason ?? (this.config.practice ? 'Ya sabéis jugar: ahora, la partida de verdad' : `¡Habéis vencido a ${this.lastBoss?.name ?? 'la mazmorra'}! Feliz año nuevo 🥂`);
    this.#log(result === 'won' ? '🎉 ¡Victoria!' : `💀 Derrota: ${this.reason}`, result);
    this.api.emit(result === 'won' ? 'victory' : 'defeat-game', { reason: this.reason });
    this.#say(result, {}, { force: true });
  }

  tick(now) {
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (this.status === 'bells') {
      this.#tickBells(now);
      return true;
    }
    if (this.status !== 'playing') return false;
    if (this.paused) {
      // El reloj se detiene: corremos todas las marcas de tiempo absolutas.
      if (this.current?.endsAt) this.current.endsAt += dt;
      if (this.frozenUntil) this.frozenUntil += dt;
      if (this.fastUntil) this.fastUntil += dt;
      if (this.current?.nextPowerAt) this.current.nextPowerAt += dt;
      for (const p of this.players.values()) {
        if (p.cooldownUntil) p.cooldownUntil += dt;
        if (p.blockedUntil) p.blockedUntil += dt;
      }
      return false;
    }
    this.playMs = (this.playMs ?? 0) + dt;
    const frozenPart = Math.max(0, Math.min(now, this.frozenUntil) - (now - dt));
    const before = this.timeLeftMs;
    const enemy = this.current?.enemy;
    const speed = (now <= this.fastUntil ? 2 : 1) * (enemy?.power?.id === 'prisa' ? 1.5 : 1);
    this.timeLeftMs = Math.max(0, this.timeLeftMs - (dt - frozenPart) * speed);
    if (this.current?.nextPowerAt && now >= this.current.nextPowerAt) this.#bossPower();
    if (before > 30_000 && this.timeLeftMs <= 30_000) {
      this.api.emit('time-warning', {});
      this.#say('warning');
    }
    if (this.guide) {
      const g = GUIDE[this.guide.step];
      if (g?.ms && now - this.guide.since >= g.ms) this.#guideTo(this.guide.step + 1);
    }
    this.#watch(now);
    if (this.isEvent() && now >= this.current.endsAt) this.#applyEvent();
    if (this.timeLeftMs === 0) this.#outOfTime();
    return true;
  }

  /** El narrador comenta atascos y apuros. */
  #watch(now) {
    if (!this.current || this.isEvent() || !this.config.narrator) return;
    const miss = Object.keys(this.missing());
    if (!miss.length) return;
    const hands = [...this.players.values()].flatMap((p) => p.hand);
    if (!this.current.saidNoOne && this.timeLeftMs <= 15_000 && !hands.some((c) => c.kind === 'wild')) {
      const lacking = miss.find((s) => !hands.some((c) => c.symbols?.includes(s)));
      if (lacking) {
        this.current.saidNoOne = true;
        return this.#say('noOne', { n: Math.ceil(this.timeLeftMs / 1000), symbol: PLURAL[lacking] }, { force: true });
      }
    }
    if (!this.current.saidStall && now - this.lastPlayAt > 7000) {
      this.current.saidStall = true;
      this.#say('stall', { symbol: PLURAL[miss[0]] });
    }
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
    const base = { id: enemy.id, type: enemy.type, name: enemy.name, emoji: enemy.emoji, art: enemy.art, elite: Boolean(enemy.elite), power: enemy.power ?? null, armor: enemy.armor ?? 0 };
    if (enemy.type === 'event') return { ...base, text: enemy.text, msLeft: Math.max(0, endsAt - this.api.now()), totalMs: this.eventMs };
    return { ...base, needs: enemy.needs, have, table };
  }

  #common() {
    const stage = this.config.stages[this.stageIndex];
    const now = this.api.now();
    return {
      status: this.status,
      practice: Boolean(this.config.practice),
      eliteRewardSec: this.eliteReward / 1000,
      curse: this.curse ?? null,
      narration: this.narration && now - this.narration.at < 6000 ? this.narration : null,
      guide: this.guide ? { step: this.guide.step, total: GUIDE.length, text: GUIDE[this.guide.step].text } : null,
      upgrades: this.upgrades.map((id) => UPGRADES.find((u) => u.id === id)),
      offers: this.status === 'interlude' ? this.offers ?? [] : [],
      tally: this.status === 'interlude' ? this.#tally() : null,
      votes: this.status === 'interlude' ? Object.fromEntries(this.votes ?? []) : {},
      combo: { best: this.combo.best },
      bells: this.status === 'bells' ? { rung: this.bells.rung, count: this.config.bellsCount, nextInMs: Math.max(0, this.bells.start + BELLS.introMs + this.bells.rung * BELLS.everyMs - now) } : null,
      highlights: ['won', 'lost'].includes(this.status) ? this.highlights.slice(-8) : [],
      record: ['won', 'lost'].includes(this.status) ? this.recordResult ?? null : null,
      fastMs: Math.max(0, (this.fastUntil ?? 0) - now),
      awards: this.awards ?? null,
      requests: this.requests.filter((r) => now - r.at < REQUEST_MS),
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
        .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, heroId: p.heroId, handCount: p.hand.length, deckCount: p.deck.length, cooldownMs: Math.max(0, p.cooldownUntil - now), grapes: this.status === 'bells' ? this.bells.hits.get(p.id)?.size ?? 0 : p.stats.grapes })),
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
      // con Niebla el móvil no sabe qué cartas sirven
      hand: p.hand.map((c) => ({ ...c, ...(c.kind === 'action' ? ACTIONS[c.action] : {}), useful: this.curse?.id === 'niebla' ? null : this.contribution(c).length > 0 })),
      blockedMs: Math.max(0, (p.blockedUntil ?? 0) - this.api.now()),
      myGrapes: this.status === 'bells' ? this.bells.hits.get(id)?.size ?? 0 : p.stats.grapes,
      myVote: this.votes?.get(id) ?? null,
      deckCount: p.deck.length,
      handSize: this.handSizeOf(p),
      names: Object.fromEntries([...this.players.values()].map((x) => [x.id, x.name])),
    };
  }
}
