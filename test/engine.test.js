import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NocheviejaGame } from '../games/nochevieja/server/engine.js';

function fakeApi(start = 1_000_000) {
  const api = { t: start, effects: [], now: () => api.t, emit: (type, payload) => api.effects.push({ type, ...payload }), sync() {} };
  return api;
}
const PLAYERS = [
  { id: 'a', name: 'Miguel', avatar: '🦄' },
  { id: 'b', name: 'Sandra', avatar: '🐸' },
];

function newGame({ heroes = { a: 'sumiller', b: 'pirotecnico' }, config } = {}) {
  const api = fakeApi();
  const g = new NocheviejaGame({ players: PLAYERS, api, config });
  for (const [id, heroId] of Object.entries(heroes)) assert.ok(g.onAction(id, { type: 'pickHero', heroId }).ok);
  assert.ok(g.onAction('host', { type: 'begin' }).ok);
  return { g, api };
}

/** Juega como lo haría un grupo razonable: cartas útiles, confeti en eventos, descartes si se atasca. */
function autoplay(g, api, maxSteps = 5000) {
  for (let i = 0; i < maxSteps; i++) {
    if (g.status === 'interlude') g.onAction('host', { type: 'continue' });
    while (g.status === 'bells') {
      api.t += 250;
      g.tick(api.t);
    }
    if (g.status !== 'playing') return;
    let played = false;
    for (const id of ['a', 'b']) {
      const hand = g.getPlayerView(id).hand;
      const card = hand.find((c) => c.useful && (c.kind !== 'action' || c.action === 'confeti')) ?? hand.find((c) => c.useful);
      if (card && g.onAction(id, { type: 'play', cardId: card.id }).ok) played = true;
    }
    if (!played) {
      if (g.isEvent()) {
        api.t += 6000;
        g.tick(api.t);
        continue;
      }
      const id = ['a', 'b'].find((x) => g.getPlayerView(x).hand.some((c) => !c.useful));
      if (!id) return;
      const junk = g.getPlayerView(id).hand.find((c) => !c.useful);
      g.onAction(id, { type: 'discard', cardId: junk.id });
    }
    api.t += 100;
    g.tick(api.t);
  }
}

test('empieza eligiendo héroe; el host reparte al resto', () => {
  const api = fakeApi();
  const g = new NocheviejaGame({ players: PLAYERS, api });
  assert.equal(g.status, 'heroes');
  assert.equal(g.onAction('a', { type: 'play', cardId: 'x' }).ok, false);
  g.onAction('a', { type: 'pickHero', heroId: 'dj' });
  assert.equal(g.onAction('a', { type: 'begin' }).ok, false, 'un jugador no puede empezar');
  g.onAction('host', { type: 'begin' });
  assert.equal(g.status, 'playing');
  assert.equal(g.players.get('a').heroId, 'dj');
  assert.ok(g.players.get('b').heroId, 'a Sandra se le asigna un héroe');
  assert.equal(g.getPlayerView('a').hand.length, 8);
  assert.equal(g.current.enemy.type, 'monster', 'la primera carta siempre es un monstruo');
  assert.equal(g.dungeon.at(-1).type, 'boss', 'cada planta acaba en jefe');
});

test('cartas útiles, inútiles, dobles y comodín', () => {
  const { g } = newGame();
  g.current.enemy.needs = { sword: 1, shield: 1, magic: 1 };
  const p = g.players.get('a');
  p.hand = [
    { id: 'x1', kind: 'symbol', symbols: ['arrow'] },
    { id: 'x2', kind: 'symbol', symbols: ['sword', 'shield'] },
    { id: 'x3', kind: 'wild' },
  ];
  assert.equal(g.onAction('a', { type: 'play', cardId: 'x1' }).ok, false);
  assert.ok(g.onAction('a', { type: 'play', cardId: 'x2' }).ok);
  assert.deepEqual(g.missing(), { magic: 1 });
  const before = g.stats.defeated;
  assert.ok(g.onAction('a', { type: 'play', cardId: 'x3' }).ok);
  assert.equal(g.stats.defeated, before + 1);
});

test('Brindis, Uvas y Confeti', () => {
  const { g, api } = newGame();
  const a = g.players.get('a');
  const b = g.players.get('b');
  a.hand.push({ id: 'br', kind: 'action', action: 'brindis' }, { id: 'uv', kind: 'action', action: 'uvas' }, { id: 'cf', kind: 'action', action: 'confeti' });
  const bHand = b.hand.length;
  assert.ok(g.onAction('a', { type: 'play', cardId: 'br' }).ok);
  assert.equal(b.hand.length, bHand + 2, 'todos roban 2');

  assert.equal(g.onAction('a', { type: 'play', cardId: 'cf' }).ok, false, 'confeti sin evento no sirve');

  const t0 = g.timeLeftMs;
  assert.ok(g.onAction('a', { type: 'play', cardId: 'uv' }).ok);
  api.t += 4000;
  g.tick(api.t);
  assert.equal(g.timeLeftMs, t0, 'reloj parado');
  api.t += 3000;
  g.tick(api.t);
  assert.equal(g.timeLeftMs, t0 - 2000, 'vuelve a correr al pasar 5 s');

  // forzamos un evento
  g.current = { enemy: { id: 'ev', type: 'event', eventId: 'hielo', name: 'Hielo', emoji: '🧊', text: '' }, have: {}, table: [], endsAt: api.t + 5000 };
  assert.ok(g.onAction('a', { type: 'play', cardId: 'cf' }).ok);
  assert.notEqual(g.current.enemy.id, 'ev', 'evento anulado');
  assert.equal(g.stats.eventsCancelled, 1);
});

test('un evento sin anular se aplica al acabar la cuenta atrás', () => {
  const { g, api } = newGame();
  g.current = { enemy: { id: 'ev', type: 'event', eventId: 'hielo', name: 'Hielo', emoji: '🧊', text: '' }, have: {}, table: [], endsAt: api.t + 5000 };
  const t0 = g.timeLeftMs;
  api.t += 5000;
  g.tick(api.t);
  assert.equal(g.timeLeftMs, t0 - 5000 - 15000);
  assert.notEqual(g.current.enemy.id, 'ev');
});

test('habilidades de héroe con recarga', () => {
  const { g, api } = newGame();
  const t0 = g.timeLeftMs;
  assert.ok(g.onAction('a', { type: 'ability' }).ok, 'Sumiller gana tiempo');
  assert.equal(g.timeLeftMs, t0 + 10000);
  assert.equal(g.onAction('a', { type: 'ability' }).ok, false, 'en recarga');

  // Pirotécnico revienta monstruos pero no jefes
  const before = g.stats.defeated;
  assert.ok(g.onAction('b', { type: 'ability' }).ok);
  assert.equal(g.stats.defeated, before + 1);
  api.t += 61_000;
  g.current.enemy.type = 'boss';
  assert.equal(g.onAction('b', { type: 'ability' }).ok, false);
});

test('se pueden superar las 3 plantas jugando bien', () => {
  let wins = 0;
  for (let i = 0; i < 10; i++) {
    const { g, api } = newGame({ heroes: { a: 'guardarropa', b: 'vidente' } });
    autoplay(g, api);
    if (g.status === 'won') wins++;
    assert.ok(['won', 'lost'].includes(g.status), `la partida termina (${g.status})`);
  }
  assert.ok(wins >= 5, `ganadas ${wins}/10`);
});

test('el tiempo a 0 hace perder', () => {
  const { g, api } = newGame();
  api.t += 10 * 60_000;
  g.tick(api.t);
  assert.equal(g.status, 'lost');
  assert.equal(g.onAction('a', { type: 'play', cardId: 'c1' }).ok, false);
});

test('el mazo se recicla con el descarte y el trabajo crece con el grupo', () => {
  const { g } = newGame();
  const a = g.players.get('a');
  a.discard.push(...a.deck.splice(0));
  const card = a.hand.find((c) => c.kind !== 'action');
  g.onAction('a', { type: 'discard', cardId: card.id });
  assert.equal(a.hand.length, 8, 'roba del descarte barajado');

  const big = new NocheviejaGame({ players: Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), api: fakeApi() });
  big.onAction('host', { type: 'begin' });
  assert.ok(big.totalEnemies > g.totalEnemies * 2, 'más enemigos con 7 jugadores');
  assert.ok(big.timeLeftMs < g.timeLeftMs, 'y menos reloj por planta');
});

test('héroes nuevos: Estribillo, Lista VIP y Doble o nada', () => {
  const { g, api } = newGame({ heroes: { a: 'karaoke', b: 'portero' } });
  const b = g.players.get('b');
  const before = b.hand.length;
  assert.ok(g.onAction('a', { type: 'ability' }).ok);
  assert.equal(b.hand.length, before + 2, 'los demás roban 2');

  assert.ok(g.onAction('b', { type: 'ability' }).ok);
  g.dungeon.unshift({ id: 'evx', type: 'event', eventId: 'hielo', name: 'Hielo', emoji: '🧊', text: '' });
  g.current.enemy.needs = { sword: 1 };
  g.players.get('a').hand.push({ id: 'sx', kind: 'symbol', symbols: ['sword'] });
  const cancelled = g.stats.eventsCancelled;
  g.onAction('a', { type: 'play', cardId: 'sx' });
  assert.notEqual(g.current.enemy.id, 'evx', 'el evento no llega a salir');
  assert.equal(g.stats.eventsCancelled, cancelled + 1);

  const { g: g2 } = newGame({ heroes: { a: 'tahur', b: 'dj' } });
  g2.current.enemy.needs = { magic: 2, arrow: 1 };
  g2.players.get('a').hand.push({ id: 'm1', kind: 'symbol', symbols: ['magic'] });
  assert.ok(g2.onAction('a', { type: 'ability' }).ok);
  g2.onAction('a', { type: 'play', cardId: 'm1' });
  assert.deepEqual(g2.missing(), { arrow: 1 }, 'una carta de magia cubrió 2 de magia');
  api.t += 1;
});

test('pausa: el reloj se para y no se puede jugar', () => {
  const { g, api } = newGame();
  g.tick(api.t);
  const before = g.timeLeftMs;
  assert.ok(g.onAction('host', { type: 'pause' }).ok);
  assert.equal(g.getHostView().paused, true);
  api.t += 60_000;
  g.tick(api.t);
  assert.equal(g.timeLeftMs, before);
  const card = g.getPlayerView('a').hand[0];
  assert.equal(g.onAction('a', { type: 'play', cardId: card.id }).ok, false);
  assert.ok(g.onAction('host', { type: 'resume' }).ok);
  api.t += 1000;
  g.tick(api.t);
  assert.equal(g.timeLeftMs, before - 1000);
});

test('práctica: no se pierde por tiempo y se gana al vencer al jefe', async () => {
  const { default: plugin } = await import('../games/nochevieja/server/index.js');
  const api = fakeApi();
  const g = plugin.createGame({ players: PLAYERS, api, options: { mode: 'practica' } });
  g.onAction('host', { type: 'begin' });
  assert.equal(g.getHostView().practice, true);
  api.t += 10 * 60_000;
  g.tick(api.t);
  assert.equal(g.status, 'playing');
  assert.equal(g.timeLeftMs, 30_000);
  autoplay(g, api);
  assert.equal(g.status, 'won');
});

test('premios: cada jugador recibe uno al acabar', () => {
  const { g, api } = newGame();
  autoplay(g, api);
  const awards = g.getHostView().awards;
  assert.ok(['won', 'lost'].includes(g.status));
  assert.deepEqual(awards.map((a) => a.playerId).sort(), ['a', 'b']);
  assert.ok(awards.every((a) => a.title && a.text));
});

test('pedir símbolos: solo los que faltan y con pausa entre peticiones', () => {
  const { g, api } = newGame();
  const need = Object.keys(g.missing())[0];
  const other = ['sword', 'shield', 'arrow', 'magic'].find((s) => !g.missing()[s]);
  if (other) assert.equal(g.onAction('a', { type: 'request', symbol: other }).ok, false);
  assert.ok(g.onAction('a', { type: 'request', symbol: need }).ok);
  assert.equal(g.onAction('a', { type: 'request', symbol: need }).ok, false);
  assert.equal(g.getPlayerView('b').requests[0].symbol, need);
  api.t += 7000;
  g.tick(api.t);
  assert.equal(g.getPlayerView('b').requests.length, 0);
});

test('variedad: ambientes, élites y poderes de jefe', () => {
  const { g, api } = newGame({ config: { curseFrom: 0, eliteChance: 1 } });
  assert.ok(g.getHostView().curse, 'la planta tiene ambiente');
  const elites = g.dungeon.filter((e) => e.elite);
  assert.ok(elites.length > 0, 'hay élites');
  const boss = g.dungeon.at(-1);
  assert.equal(boss.type, 'boss');
  assert.ok(boss.power, 'el jefe tiene poder');
  // jefe con coraza: las primeras cartas rebotan
  g.dungeon = [];
  g.current = { enemy: { ...boss, power: { id: 'coraza' }, armor: 1, needs: { sword: 1, shield: 1, arrow: 1, magic: 1 } }, have: { sword: 0, shield: 0, arrow: 0, magic: 0 }, table: [] };
  const p = g.players.get('a');
  p.hand = [{ id: 'x1', kind: 'wild' }, { id: 'x2', kind: 'wild' }];
  assert.ok(g.onAction('a', { type: 'play', cardId: 'x1' }).ok);
  assert.equal(Object.values(g.current.have).reduce((a, b) => a + b), 0, 'rebota');
  assert.ok(g.onAction('a', { type: 'play', cardId: 'x2' }).ok);
  assert.equal(Object.values(g.current.have).reduce((a, b) => a + b), 1, 'ya cuenta');
  api.t += 1;
});

test('evento «Cola para el baño» bloquea a un jugador 10 s', () => {
  const { g, api } = newGame();
  g.current = { enemy: { type: 'event', eventId: 'bano', name: 'Cola', emoji: '🚻', text: '' }, have: {}, table: [], endsAt: api.t };
  api.t += 10;
  g.tick(api.t);
  const blocked = ['a', 'b'].filter((id) => g.getPlayerView(id).blockedMs > 0);
  assert.equal(blocked.length, 1);
  const card = g.getPlayerView(blocked[0]).hand[0];
  assert.equal(g.onAction(blocked[0], { type: 'discard', cardId: card.id }).ok, false);
});

test('Hardcore: jefes más duros y menos reloj que Normal', async () => {
  const { default: plugin } = await import('../games/nochevieja/server/index.js');
  const mk = (difficulty) => {
    const api = fakeApi();
    const g = plugin.createGame({ players: PLAYERS, api, options: { difficulty } });
    g.onAction('host', { type: 'begin' });
    return g;
  };
  const n = mk('normal'), h = mk('hardcore');
  assert.ok(h.timeLeftMs < n.timeLeftMs);
  const sum = (g) => Object.values(g.dungeon.at(-1).needs).reduce((a, b) => a + b);
  assert.ok(sum(h) > sum(n));
});

test('combo: dos jugadores con el mismo símbolo casi a la vez', () => {
  const { g, api } = newGame();
  g.dungeon = [];
  g.current = { enemy: { id: 'eX', type: 'monster', name: 'M', needs: { sword: 4 } }, have: { sword: 0, shield: 0, arrow: 0, magic: 0 }, table: [] };
  g.players.get('a').hand.push({ id: 'k1', kind: 'symbol', symbols: ['sword'] });
  g.players.get('b').hand.push({ id: 'k2', kind: 'symbol', symbols: ['sword'] });
  assert.ok(g.onAction('a', { type: 'play', cardId: 'k1' }).ok);
  api.t += 500;
  assert.ok(g.onAction('b', { type: 'play', cardId: 'k2' }).ok);
  assert.equal(g.current.have.sword, 3, '2 cartas + 1 de combo');
  assert.ok(api.effects.some((e) => e.type === 'combo'));
});

test('mejoras: se vota entre plantas y se aplica la más votada', () => {
  const { g, api } = newGame();
  // fuerza el final de la planta 1
  g.dungeon = [];
  g.current = { enemy: { id: 'b1', type: 'boss', name: 'J', needs: { sword: 1 } }, have: { sword: 0, shield: 0, arrow: 0, magic: 0 }, table: [] };
  g.players.get('a').hand.push({ id: 'w1', kind: 'wild' });
  assert.ok(g.onAction('a', { type: 'play', cardId: 'w1' }).ok);
  assert.equal(g.status, 'interlude');
  const offers = g.getHostView().offers;
  assert.equal(offers.length, 3);
  g.onAction('a', { type: 'vote', upgrade: offers[1].id });
  g.onAction('b', { type: 'vote', upgrade: offers[1].id });
  g.onAction('host', { type: 'continue' });
  assert.deepEqual(g.upgrades, [offers[1].id]);
  api.t += 1;
});

test('campanadas: 12 uvas al ritmo y luego victoria con logro', () => {
  const submitted = [];
  const records = { submit: (sum) => (submitted.push(sum), { unlocked: sum.achievements, newRecord: true }) };
  const { g, api } = newGame({ config: { records, stages: [{ name: 'P', monsters: 0, obstacles: 0, events: 0, timeMs: 60_000 }], monstersPerPlayer: 0 } });
  g.dungeon = [];
  g.current = { enemy: { id: 'b1', type: 'boss', name: 'J', needs: { sword: 1 } }, have: { sword: 0, shield: 0, arrow: 0, magic: 0 }, table: [] };
  g.players.get('a').hand.push({ id: 'w1', kind: 'wild' });
  g.onAction('a', { type: 'play', cardId: 'w1' });
  assert.equal(g.status, 'bells');
  let rung = 0;
  while (g.status === 'bells') {
    api.t += 50;
    g.tick(api.t);
    if (g.bells && g.bells.rung > rung) {
      rung = g.bells.rung;
      api.t += 200;
      assert.ok(g.onAction('a', { type: 'grape' }).hit, `uva ${rung}`);
    }
  }
  assert.equal(g.status, 'won');
  assert.equal(g.players.get('a').stats.grapes, 12);
  assert.ok(submitted[0].achievements.includes('uvas'));
  assert.ok(g.getHostView().highlights.some((h) => h.kind === 'grapes'));
});

test('narrador: comenta el evento del cuñado', () => {
  const { g: g2, api: api2 } = newGame();
  g2.dungeon.unshift({ id: 'ev', type: 'event', eventId: 'cunado', name: 'El cuñado opina', emoji: '🗣️', text: '' });
  const need = Object.values(g2.current.enemy.needs).reduce((a, b) => a + b);
  for (let i = 0; i < need; i++) {
    g2.players.get('a').hand.push({ id: `w${i}`, kind: 'wild' });
    g2.onAction('a', { type: 'play', cardId: `w${i}` });
    api2.t += 2000;
  }
  assert.ok(g2.isEvent());
  assert.match(g2.getHostView().narration.text, /cuñado/i);
});

test('práctica guiada: avanza paso a paso', async () => {
  const { default: plugin } = await import('../games/nochevieja/server/index.js');
  const api = fakeApi();
  const g = plugin.createGame({ players: PLAYERS, api, options: { mode: 'practica' } });
  g.onAction('host', { type: 'begin' });
  assert.equal(g.getHostView().guide.step, 0);
  api.t += 7000;
  g.tick(api.t);
  assert.equal(g.getHostView().guide.step, 1, 'tras 6 s pasa a «jugar»');
  assert.ok(g.getPlayerView('a').hand.some((c) => c.action === 'confeti'), 'todos empiezan con Confeti');
  autoplay(g, api);
  assert.equal(g.status, 'won');
  assert.equal(g.getHostView().guide.step, 7);
});
