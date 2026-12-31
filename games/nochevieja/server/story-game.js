// Modo Historia «La Última Noche del Año»: une 5 partidas (capítulos) con escenas, mapa, votos y decisiones.
// Cada capítulo es una NocheviejaGame de una sola planta con su jefe; este objeto la envuelve y guarda la campaña.
import { NocheviejaGame, shuffle } from './engine.js';
import { HEROES, UPGRADES } from './content.js';
import { CHAPTERS, DECISIONS, ENDINGS, ITEMS, MAX_WOUNDS, SCENES, STORY_TITLE, TOTAL_BELLS, endingFor, fillStory } from './story.js';

const VOTE_SETTLE_MS = 1500; // cuando todos han votado, se espera un poco y se decide
const WIN_PAUSE_MS = 3000; // tras vencer al jefe, unos segundos de celebración antes de la siguiente escena
const keyOf = (name) => String(name ?? '').trim().toLowerCase();

export function newCampaign(difficulty = 'normal') {
  return { version: 1, chapter: 0, bells: 0, items: [], upgrades: [], flags: {}, wounds: {}, heroes: {}, routes: [], choices: [], difficulty, resume: { chapter: 0, step: 'intro' }, attempts: 0 };
}

/** Resumen corto de una partida guardada, para el lobby. */
export function saveSummary(save) {
  if (!save) return null;
  return {
    chapter: save.resume?.chapter ?? save.chapter,
    chapterTitle: CHAPTERS[save.resume?.chapter ?? save.chapter]?.title ?? '',
    bells: save.bells,
    total: TOTAL_BELLS,
    players: Object.keys(save.heroes ?? {}).length,
    names: save.names ?? [],
    difficulty: save.difficulty,
    savedAt: save.savedAt ?? null,
  };
}

export class StoryGame {
  /**
   * @param {object} o
   * @param {{id,name,avatar}[]} o.players
   * @param {object} o.api
   * @param {object} o.battleConfig configuración base de cada capítulo (dificultad)
   * @param {object|null} o.save campaña guardada para continuar, o null para empezar
   * @param {{write(save), clear(), ending(id)}} [o.store] dónde se guarda (el portátil)
   */
  constructor({ players, api, battleConfig = {}, save = null, store = null, random = Math.random, difficulty = 'normal' }) {
    this.api = api;
    this.random = random;
    this.store = store;
    this.battleConfig = battleConfig;
    this.players = new Map(players.map((p) => [p.id, { id: p.id, name: p.name, avatar: p.avatar, heroId: null, connected: true }]));
    this.order = players.map((p) => p.id);
    this.continuing = Boolean(save);
    this.campaign = save ? structuredClone(save) : newCampaign(difficulty);
    // los héroes guardados se recuerdan por nombre
    for (const p of this.players.values()) {
      const saved = this.campaign.heroes[keyOf(p.name)];
      if (saved && HEROES[saved]) p.heroId = saved;
    }
    this.status = 'heroes';
    this.phase = 'heroes';
    this.scene = null;
    this.vote = null;
    this.ready = new Set();
    this.battle = null;
    this.nextStep = null;
    this.lastWin = null;
  }

  // ======================= Ayudas =======================
  #emit(type, payload = {}, to) {
    this.api.emit(type, payload, to);
  }

  #narrate(text, audio = null) {
    this.#emit('narrator', { text, audio });
  }

  #connected() {
    return [...this.players.values()].filter((p) => p.connected);
  }

  #woundsOf(p) {
    return this.campaign.wounds[keyOf(p.name)] ?? 0;
  }

  #save() {
    const c = this.campaign;
    for (const p of this.players.values()) if (p.heroId) c.heroes[keyOf(p.name)] = p.heroId;
    c.names = [...this.players.values()].map((p) => p.name);
    c.savedAt = new Date(this.api.now()).toISOString();
    try {
      this.store?.write(c);
    } catch (e) {
      console.error('[historia] no se pudo guardar:', e.message);
    }
  }

  #chapter(i = this.campaign.chapter) {
    return CHAPTERS[i];
  }

  // ======================= Flujo =======================
  #begin() {
    const free = shuffle(Object.keys(HEROES), this.random);
    for (const p of this.players.values()) {
      if (!p.heroId) {
        const taken = new Set([...this.players.values()].map((x) => x.heroId));
        p.heroId = free.find((h) => !taken.has(h)) ?? free[0];
      }
    }
    this.status = 'story';
    const r = this.campaign.resume ?? { chapter: 0, step: 'intro' };
    if (!this.continuing || r.step === 'intro') {
      this.campaign.chapter = 0;
      this.#save();
      return this.#showScene(SCENES.intro, () => this.#enterChapter(0));
    }
    this.campaign.chapter = r.chapter;
    this.#showScene(SCENES.resume, () => {
      if (r.step === 'reward') return this.#reward();
      if (r.step === 'decision') return this.#decision();
      return this.#enterChapter(r.chapter);
    });
  }

  #showScene(scene, next, vars = {}, audio = null) {
    const key = Object.keys(SCENES).find((k) => SCENES[k] === scene);
    audio ??= key ? `hist-${key === 'resume' ? 'continuar' : key}` : null;
    const all = { bells: this.campaign.bells, missing: TOTAL_BELLS - this.campaign.bells, boss: this.lastWin?.boss ?? 'el jefe', ...vars };
    this.phase = 'scene';
    this.scene = { ...scene, title: fillStory(scene.title, all), text: fillStory(scene.text, all) };
    this.vote = null;
    this.ready = new Set();
    this.nextStep = next;
    this.#emit('story-scene', { title: this.scene.title });
    this.#narrate(this.scene.text, audio);
  }

  #advance() {
    const next = this.nextStep;
    this.nextStep = null;
    this.ready = new Set();
    next?.();
  }

  /** Escenas que pasan al entrar en un capítulo (consecuencias de decisiones anteriores). */
  #enterChapter(i) {
    const c = this.campaign;
    c.chapter = i;
    const pre = [];
    if (i === 3 && c.flags.nico && !c.flags.nicoDone) {
      c.flags.nicoDone = true;
      if (c.flags.nico === 'liberar') {
        c.bells += 1;
        pre.push(SCENES.ayuda);
      } else {
        c.bells = Math.max(0, c.bells - 1);
        pre.push(SCENES.traicion);
      }
    }
    if (i === CHAPTERS.length - 1) {
      pre.push(SCENES.torre);
      if (c.flags.mazapan === 'invitar') pre.push(SCENES.gigante);
    }
    const run = () => {
      const scene = pre.shift();
      if (scene) return this.#showScene(scene, run);
      this.#map(i);
    };
    run();
  }

  #map(i) {
    const c = this.campaign;
    const ch = this.#chapter(i);
    c.chapter = i;
    c.resume = { chapter: i, step: 'map' };
    this.#save();
    this.phase = 'map';
    this.scene = { title: `Capítulo ${i + 1} · ${ch.title}`, text: ch.text, art: 'historia/mapa.jpg', emoji: '🗺️' };
    this.#startVote({
      kind: 'route',
      title: '¿Por qué camino vais?',
      options: ch.routes.map((r) => ({
        id: r.id,
        emoji: r.emoji,
        name: r.name,
        text: r.text,
        tag: r.calm ? '🩹 Tranquila: al acabar curáis 1 herida' : r.reward ? `⚠️ Peligrosa · 🎁 ${ITEMS[r.reward].emoji} ${ITEMS[r.reward].name}` : '⚠️ Peligrosa',
      })),
      onResolve: (id) => this.#startBattle(ch.routes.find((r) => r.id === id)),
    });
    this.#narrate(`Capítulo ${i + 1}: ${ch.title}. ${ch.text} Votad en el móvil.`, `hist-cap${i + 1}`);
  }

  #startVote({ kind, title, text, options, onResolve }) {
    this.vote = { kind, title, text: text ?? null, options, votes: new Map(), onResolve, settleAt: null };
    this.ready = new Set();
    this.#emit('story-vote', { kind });
  }

  #castVote(player, optionId) {
    if (!this.vote || !this.vote.options.some((o) => o.id === optionId)) return { ok: false, error: 'Ahora no se vota' };
    this.vote.votes.set(player.id, optionId);
    this.#emit('vote', { by: player.id });
    const everyone = this.#connected().every((p) => this.vote.votes.has(p.id));
    this.vote.settleAt = everyone ? this.api.now() + VOTE_SETTLE_MS : null;
    return { ok: true };
  }

  #tally() {
    const count = Object.fromEntries((this.vote?.options ?? []).map((o) => [o.id, 0]));
    for (const v of this.vote?.votes.values() ?? []) if (v in count) count[v]++;
    return count;
  }

  #resolveVote() {
    const vote = this.vote;
    if (!vote) return;
    const count = this.#tally();
    const max = Math.max(...Object.values(count));
    const winner = shuffle(vote.options.filter((o) => count[o.id] === max), this.random)[0];
    this.vote = null;
    this.#emit('story-voted', { kind: vote.kind, option: { id: winner.id, name: winner.name, emoji: winner.emoji } });
    vote.onResolve(winner.id);
  }

  // ======================= Capítulo (partida) =======================
  #startBattle(route) {
    const c = this.campaign;
    const i = c.chapter;
    const ch = this.#chapter(i);
    this.route = route;
    c.attempts++;
    const timeFactor = c.flags.mazapan === 'robar' ? 0.85 : 1;
    const bonus = i === CHAPTERS.length - 1 && c.flags.mazapan === 'invitar' ? 30_000 : 0;
    const stage = {
      name: `Capítulo ${i + 1} · ${route.name}`,
      bg: route.bg,
      banner: null,
      monsters: Math.max(2, ch.stage.monsters + (route.monstersDelta ?? 0)),
      obstacles: ch.stage.obstacles,
      events: ch.stage.events,
      timeMs: Math.round((ch.stage.timeMs + (route.timeDeltaMs ?? 0)) * timeFactor) + bonus,
      monsterPool: route.pool,
      curse: route.curse,
      line: `Capítulo ${i + 1}: ${route.name}. ${route.text}`,
    };
    const last = i === CHAPTERS.length - 1;
    const finalBells = c.bells + ch.bells;
    const base = this.battleConfig;
    const traitor = i === 3 && c.flags.nico === 'cofre';
    const config = {
      ...base,
      stages: [stage],
      bosses: [[{ ...route.boss, needs: ch.bossNeeds }]],
      bossExtra: (base.bossExtra ?? 0) + (traitor ? 1 : 0),
      eliteChance: (base.eliteChance ?? 0.2) + (route.elite ?? 0),
      upgrades: false,
      bells: last && endingFor(finalBells) !== 'malo',
      bellsCount: Math.min(TOTAL_BELLS, finalBells),
      records: null,
      practice: false,
      handPenalty: Object.fromEntries([...this.players.values()].map((p) => [p.id, this.#woundsOf(p)])),
    };
    // las heridas de este intento solo cuentan si se gana el capítulo
    this.pendingWounds = {};
    const api = {
      now: () => this.api.now(),
      sync: () => this.api.sync?.(),
      emit: (type, payload, to) => {
        if (type === 'event-applied') this.#wound();
        this.api.emit(type, payload, to);
      },
    };
    const players = this.order.map((id) => this.players.get(id)).filter(Boolean);
    this.battle = new NocheviejaGame({ players, api, random: this.random, config });
    for (const p of players) this.battle.players.get(p.id).heroId = p.heroId;
    this.battle.upgrades = [...c.upgrades, ...c.items.map((id) => ITEMS[id]?.upgrade).filter(Boolean)];
    if (i === 3 && c.flags.nico === 'liberar') this.battle.upgrades.push('portero');
    this.phase = 'battle';
    this.status = 'playing';
    this.scene = null;
    this.battleEndAt = null;
    this.battle.onAction('host', { type: 'begin' });
  }

  /** Un evento aplicado hiere a alguien al azar (máximo MAX_WOUNDS por jugador). */
  #wound() {
    const candidates = [...this.players.values()].filter((p) => this.#woundsOf(p) + (this.pendingWounds[p.id] ?? 0) < MAX_WOUNDS);
    if (!candidates.length) return;
    const p = candidates[Math.floor(this.random() * candidates.length)];
    this.pendingWounds[p.id] = (this.pendingWounds[p.id] ?? 0) + 1;
    this.#emit('wound', { by: p.id });
  }

  #battleOver(result) {
    const c = this.campaign;
    const ch = this.#chapter();
    const battle = this.battle;
    this.battle = null;
    this.status = 'story';
    if (result === 'lost') {
      this.phase = 'lost';
      this.scene = { title: `Capítulo ${c.chapter + 1} perdido`, text: `${battle.reason ?? 'La mazmorra ha ganado esta vez'}. No pasa nada: se repite el capítulo desde el mapa. Podéis elegir otro camino.`, art: 'pantallas/defeat.jpg', emoji: '💀' };
      this.ready = new Set();
      this.nextStep = () => this.#map(c.chapter);
      this.#narrate('Derrota… pero Don Tictac no se libra tan fácil. ¡Otra vez!');
      return;
    }
    // victoria: campanadas, heridas, curas y objeto de la ruta
    for (const [id, n] of Object.entries(this.pendingWounds ?? {})) {
      const p = this.players.get(id);
      if (p) c.wounds[keyOf(p.name)] = Math.min(MAX_WOUNDS, this.#woundsOf(p) + n);
    }
    const route = this.route;
    const healed = route.calm ? this.#heal(1) : 0;
    let item = null;
    if (route.reward && !c.items.includes(route.reward)) {
      c.items.push(route.reward);
      item = ITEMS[route.reward];
    }
    c.bells = Math.min(TOTAL_BELLS, c.bells + ch.bells);
    c.routes[c.chapter] = route.id;
    this.lastWin = { boss: route.boss.name, bossArt: route.boss.art, bells: ch.bells, healed, item, timeLeftSec: Math.ceil(battle.timeLeftMs / 1000), stats: battle.stats, awards: battle.awards };
    if (c.chapter === CHAPTERS.length - 1) return this.#ending(battle);
    c.resume = { chapter: c.chapter, step: 'reward' };
    this.#save();
    this.#reward();
  }

  #heal(n) {
    let total = 0;
    for (const p of this.players.values()) {
      const k = keyOf(p.name);
      const w = this.campaign.wounds[k] ?? 0;
      const h = Math.min(w, n);
      if (h) this.campaign.wounds[k] = w - h;
      total += h;
    }
    return total;
  }

  #reward() {
    const c = this.campaign;
    const win = this.lastWin;
    this.phase = 'reward';
    this.scene = {
      title: `¡Capítulo ${c.chapter + 1} superado!`,
      text: win ? `${win.boss} suelta ${win.bells === 1 ? 'una campanada' : `${win.bells} campanadas`}. Ya tenéis ${c.bells} de ${TOTAL_BELLS}.` : `Lleváis ${c.bells} de ${TOTAL_BELLS} campanadas.`,
      art: win?.bossArt ?? null,
      emoji: '🔔',
    };
    const owned = new Set(c.upgrades);
    const offers = shuffle(UPGRADES.filter((u) => !owned.has(u.id)), this.random).slice(0, 3);
    this.#startVote({
      kind: 'upgrade',
      title: 'Botín: votad una mejora para el resto de la historia',
      options: offers.map((u) => ({ id: u.id, emoji: u.emoji, name: u.name, text: u.text })),
      onResolve: (id) => {
        c.upgrades.push(id);
        const u = UPGRADES.find((x) => x.id === id);
        this.#emit('upgrade', { upgrade: u });
        const hasDecision = DECISIONS.some((d) => d.after === c.chapter);
        if (hasDecision) {
          c.resume = { chapter: c.chapter, step: 'decision' };
          this.#save();
          return this.#decision();
        }
        this.#enterChapter(c.chapter + 1);
      },
    });
    this.#narrate(`${this.scene.title} ${this.scene.text}`);
  }

  #decision() {
    const c = this.campaign;
    const d = DECISIONS.find((x) => x.after === c.chapter);
    if (!d) return this.#enterChapter(c.chapter + 1);
    this.phase = 'decision';
    const vars = { boss: this.lastWin?.boss ?? 'el jefe' };
    this.scene = { title: d.title, text: fillStory(d.text, vars), art: d.art, emoji: d.emoji };
    this.#startVote({
      kind: 'decision',
      title: '¿Qué hacéis?',
      options: d.options.map((o) => ({ id: o.id, emoji: o.emoji, name: o.name, text: o.text })),
      onResolve: (id) => this.#applyDecision(d, d.options.find((o) => o.id === id)),
    });
    this.#narrate(`${d.title}. ${this.scene.text}`, `hist-decision-${d.id}`);
  }

  #applyDecision(d, opt) {
    const c = this.campaign;
    c.flags[d.id] = opt.id;
    c.choices.push({ decision: d.id, option: opt.id });
    const notes = [];
    if (opt.bells) c.bells = Math.min(TOTAL_BELLS, c.bells + opt.bells);
    if (opt.item && !c.items.includes(opt.item)) {
      c.items.push(opt.item);
      notes.push(`🎁 Objeto: ${ITEMS[opt.item].emoji} ${ITEMS[opt.item].name} (${ITEMS[opt.item].text}).`);
    }
    if (opt.heal) this.#heal(opt.heal) && notes.push('🩹 Heridas curadas.');
    if (opt.loseUpgrade && c.upgrades.length) {
      const lost = UPGRADES.find((u) => u.id === c.upgrades.pop());
      if (lost) notes.push(`🎁 Le regaláis ${lost.emoji} ${lost.name}.`);
    }
    const nextChapter = c.chapter + 1;
    c.resume = { chapter: nextChapter, step: 'map' };
    this.#save();
    this.#showScene({ title: `${opt.emoji} ${opt.name}`, text: [opt.result, ...notes].join(' '), art: d.art, emoji: opt.emoji }, () => this.#enterChapter(nextChapter), {}, `hist-${d.id}-${opt.id}`);
  }

  #ending(battle) {
    const c = this.campaign;
    const id = endingFor(c.bells);
    const e = ENDINGS[id];
    this.phase = 'ending';
    this.status = 'story';
    this.ending = { id, bells: c.bells, grapes: battle?.grapesAll ?? false };
    this.scene = { ...e, title: e.title, text: fillStory(e.text, { bells: c.bells, missing: TOTAL_BELLS - c.bells }) };
    this.vote = null;
    this.nextStep = null;
    try {
      this.store?.ending?.(id);
      this.store?.clear();
    } catch (err) {
      console.error('[historia] no se pudo guardar el final:', err.message);
    }
    this.#emit(id === 'malo' ? 'defeat-game' : 'victory', { reason: e.title });
    this.#narrate(`${e.title}. ${this.scene.text}`, id === 'agridulce' ? `hist-final-agridulce-${c.bells >= 11 ? 11 : 10}` : `hist-final-${id}`);
  }

  // ======================= Acciones =======================
  onAction(by, action) {
    if (this.phase === 'battle' && this.battle) {
      if (action.type === 'story-retry' && by === 'host') {
        this.battle = null;
        this.status = 'story';
        return (this.#map(this.campaign.chapter), { ok: true });
      }
      return this.battle.onAction(by, action);
    }
    if (by === 'host') {
      if (action.type === 'begin' && this.phase === 'heroes') return (this.#begin(), { ok: true });
      if (action.type === 'story-next') {
        if (this.vote) return (this.#resolveVote(), { ok: true });
        if (this.nextStep) return (this.#advance(), { ok: true });
        return { ok: false, error: 'Ahora no' };
      }
      return { ok: false, error: 'Ahora no' };
    }
    const player = this.players.get(by);
    if (!player) return { ok: false, error: 'No estás en la partida' };
    if (action.type === 'pickHero') {
      if (this.phase !== 'heroes') return { ok: false, error: 'Ya no se puede cambiar de héroe' };
      if (!HEROES[action.heroId]) return { ok: false, error: 'Ese héroe no existe' };
      player.heroId = action.heroId;
      this.#emit('hero-picked', { by: player.id, heroId: action.heroId });
      return { ok: true };
    }
    if (action.type === 'story-vote') return this.#castVote(player, action.option);
    if (action.type === 'story-ready') {
      if (!this.nextStep || this.vote) return { ok: false, error: 'Mira la tele' };
      this.ready.add(player.id);
      if (this.#connected().every((p) => this.ready.has(p.id))) this.#advance();
      return { ok: true };
    }
    return { ok: false, error: 'Mira la pantalla grande' };
  }

  tick(now) {
    if (this.phase === 'battle' && this.battle) {
      const changed = this.battle.tick(now);
      const st = this.battle.status;
      if (st === 'won' || st === 'lost') {
        this.battleEndAt ??= now + (st === 'won' ? WIN_PAUSE_MS : 2000);
        if (now >= this.battleEndAt) this.#battleOver(st);
        return true;
      }
      return changed;
    }
    if (this.vote?.settleAt && now >= this.vote.settleAt) {
      this.#resolveVote();
      return true;
    }
    return false;
  }

  onPlayerConnection(id, connected) {
    const p = this.players.get(id);
    if (p) p.connected = connected;
  }

  onPlayerLeft(id) {
    this.players.delete(id);
    this.order = this.order.filter((x) => x !== id);
    this.battle?.onPlayerLeft(id);
    if (this.vote && this.#connected().length && this.#connected().every((p) => this.vote.votes.has(p.id))) this.vote.settleAt = this.api.now() + VOTE_SETTLE_MS;
  }

  // ======================= Vistas =======================
  #storyView() {
    const c = this.campaign;
    const tally = this.vote ? this.#tally() : null;
    return {
      title: STORY_TITLE,
      phase: this.phase,
      chapter: c.chapter,
      chapters: CHAPTERS.map((ch, i) => ({ title: ch.title, map: ch.map, bells: ch.bells, route: c.routes[i] ? ch.routes.find((r) => r.id === c.routes[i])?.name : null })),
      bells: c.bells,
      total: TOTAL_BELLS,
      items: c.items.map((id) => ITEMS[id]).filter(Boolean),
      upgrades: c.upgrades.map((id) => UPGRADES.find((u) => u.id === id)).filter(Boolean),
      // durante el capítulo se ven también las heridas nuevas (solo se quedan si se gana)
      wounds: Object.fromEntries([...this.players.values()].map((p) => [p.id, this.#woundsOf(p) + (this.phase === 'battle' ? this.pendingWounds?.[p.id] ?? 0 : 0)])),
      maxWounds: MAX_WOUNDS,
      scene: this.scene,
      vote: this.vote
        ? { kind: this.vote.kind, title: this.vote.title, options: this.vote.options, votes: Object.fromEntries(this.vote.votes), tally, settling: Boolean(this.vote.settleAt) }
        : null,
      canAdvance: Boolean(this.nextStep) && !this.vote,
      ready: [...this.ready],
      lastWin: this.phase === 'reward' ? this.lastWin : null,
      ending: this.phase === 'ending' ? this.ending : null,
      choices: c.choices,
      difficulty: c.difficulty,
    };
  }

  #lobbyLike() {
    return {
      status: this.status,
      paused: false,
      heroes: Object.values(HEROES).map(({ id, name, emoji, art, description, ability }) => ({ id, name, emoji, art, description, ability })),
      picks: Object.fromEntries([...this.players.values()].map((p) => [p.id, p.heroId])),
      story: this.#storyView(),
    };
  }

  getHostView() {
    if (this.battle) return { ...this.battle.getHostView(), story: this.#storyView() };
    return {
      ...this.#lobbyLike(),
      players: this.order.map((id) => this.players.get(id)).filter(Boolean).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, heroId: p.heroId })),
    };
  }

  getPlayerView(id) {
    if (this.battle) return { ...this.battle.getPlayerView(id), story: this.#storyView() };
    const p = this.players.get(id);
    if (!p) return { ...this.#lobbyLike(), spectator: true };
    const hero = p.heroId ? HEROES[p.heroId] : null;
    return {
      ...this.#lobbyLike(),
      hero: hero && { id: hero.id, name: hero.name, emoji: hero.emoji, art: hero.art, ability: hero.ability },
      myVote: this.vote?.votes.get(id) ?? null,
      imReady: this.ready.has(id),
    };
  }
}
