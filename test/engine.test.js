import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NocheviejaGame } from '../games/nochevieja/server/engine.js';

export function fakeApi(start = 0) {
  const api = { t: start, effects: [], now: () => api.t, emit: (type, payload) => api.effects.push({ type, ...payload }), sync() {} };
  return api;
}
const PLAYERS = [
  { id: 'a', name: 'Ana', avatar: '🦄' },
  { id: 'b', name: 'Beto', avatar: '🐸' },
];

// Juega cartas útiles hasta que no quede nada que jugar
function autoplay(game, maxSteps = 1000) {
  for (let i = 0; i < maxSteps && game.status === 'playing'; i++) {
    let played = false;
    for (const id of ['a', 'b']) {
      const card = game.getPlayerView(id).hand?.find((c) => c.useful);
      if (card && game.onAction(id, { type: 'play', cardId: card.id }).ok) played = true;
    }
    if (!played) {
      // nadie tiene nada útil: descartar para robar
      const id = ['a', 'b'].find((x) => game.getPlayerView(x).hand?.length);
      if (!id) break;
      game.onAction(id, { type: 'discard', cardId: game.getPlayerView(id).hand[0].id });
    }
  }
}

test('reparte manos según el número de jugadores', () => {
  const g = new NocheviejaGame({ players: PLAYERS, api: fakeApi() });
  assert.equal(g.getPlayerView('a').hand.length, 6);
  assert.equal(g.getHostView().totalEnemies, 10);
});

test('rechaza cartas que no hacen falta y acepta las útiles', () => {
  const g = new NocheviejaGame({ players: PLAYERS, api: fakeApi() });
  g.current.enemy.needs = { sword: 1 };
  const p = g.players.get('a');
  p.hand = [{ id: 'x1', kind: 'symbol', symbols: ['shield'] }, { id: 'x2', kind: 'symbol', symbols: ['sword'] }];
  assert.equal(g.onAction('a', { type: 'play', cardId: 'x1' }).ok, false);
  const before = g.defeated;
  assert.ok(g.onAction('a', { type: 'play', cardId: 'x2' }).ok);
  assert.equal(g.defeated, before + 1, 'el enemigo cae al completar la combinación');
  assert.equal(p.hand.length, 6, 'roba hasta llenar la mano');
});

test('el comodín cubre cualquier símbolo que falte', () => {
  const g = new NocheviejaGame({ players: PLAYERS, api: fakeApi() });
  g.current.enemy.needs = { magic: 1 };
  g.players.get('b').hand.push({ id: 'w', kind: 'wild' });
  const n = g.defeated;
  assert.ok(g.onAction('b', { type: 'play', cardId: 'w' }).ok);
  assert.equal(g.defeated, n + 1);
});

test('jugando bien se gana; el tiempo a 0 hace perder', () => {
  const g = new NocheviejaGame({ players: PLAYERS, api: fakeApi() });
  autoplay(g);
  assert.equal(g.status, 'won');

  const api = fakeApi();
  const g2 = new NocheviejaGame({ players: PLAYERS, api });
  api.t += 60_000;
  g2.tick(api.t);
  assert.equal(g2.status, 'playing');
  api.t += 10 * 60_000;
  g2.tick(api.t);
  assert.equal(g2.status, 'lost');
  assert.equal(g2.onAction('a', { type: 'play', cardId: 'c1' }).ok, false);
});

test('sin cartas en ninguna mano ni mazo se pierde', () => {
  const g = new NocheviejaGame({ players: PLAYERS, api: fakeApi() });
  for (const p of g.players.values()) {
    p.deck = [];
    p.hand = [];
  }
  g.current.enemy.needs = { sword: 2 };
  g.players.get('a').hand = [{ id: 's', kind: 'symbol', symbols: ['sword'] }];
  g.onAction('a', { type: 'play', cardId: 's' });
  assert.equal(g.status, 'lost');
});
