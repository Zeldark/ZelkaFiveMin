import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StoryGame } from '../games/nochevieja/server/story-game.js';
import { createStoryStore } from '../games/nochevieja/server/story-save.js';
import { endingFor } from '../games/nochevieja/server/story.js';

const PLAYERS = [
  { id: 'a', name: 'Miguel', avatar: '🦄' },
  { id: 'b', name: 'Sandra', avatar: '🐸' },
];

function fakeApi(start = 1_000_000) {
  const api = { t: start, effects: [], now: () => api.t, emit: (type, payload) => api.effects.push({ type, ...payload }), sync() {} };
  return api;
}
const store = () => createStoryStore(path.join(mkdtempSync(path.join(tmpdir(), 'historia-')), 'save.json'));
// relojes largos para que los bots ganen siempre: aquí se prueba la historia, no el equilibrio
const EASY = { timeMultiplier: 4, eliteChance: 0, curseFrom: null, eventCountdownMs: 5000, narrator: false };

function newStory({ save = null, st = store(), players = PLAYERS } = {}) {
  const api = fakeApi();
  const g = new StoryGame({ players, api, battleConfig: EASY, save, store: st });
  return { g, api, st };
}

/** Los bots juegan el capítulo: cartas útiles, confeti en eventos, descartes si se atascan. */
function playBattle(g, api, { lose = false } = {}) {
  for (let i = 0; i < 8000 && g.phase === 'battle'; i++) {
    const b = g.battle;
    if (!b) break;
    if (lose) {
      api.t += 60_000;
      g.tick(api.t);
      continue;
    }
    if (b.status === 'bells' || b.status === 'won' || b.status === 'lost') {
      api.t += 250;
      if (b.status === 'bells') for (const id of ['a', 'b']) g.onAction(id, { type: 'grape' });
      g.tick(api.t);
      continue;
    }
    let played = false;
    // los bots ven a través de la niebla: miran directamente si la carta sirve
    const useful = (c) => b.contribution(c).length > 0;
    for (const id of ['a', 'b']) {
      const hand = b.players.get(id)?.hand ?? [];
      const card = hand.find(useful);
      if (card && g.onAction(id, { type: 'play', cardId: card.id }).ok) played = true;
    }
    if (!played) {
      if (b.isEvent()) {
        api.t += 6000;
        g.tick(api.t);
        continue;
      }
      const id = ['a', 'b'].find((x) => b.players.get(x)?.hand.some((c) => !useful(c)));
      const junk = id && b.players.get(id).hand.find((c) => !useful(c));
      if (junk) g.onAction(id, { type: 'discard', cardId: junk.id });
    }
    api.t += 100;
    g.tick(api.t);
  }
}

/** Todos votan la opción indicada y se espera a que se decida. */
function voteAll(g, api, pick) {
  const v = g.getHostView().story.vote;
  assert.ok(v, `debería haber votación en ${g.phase}`);
  const option = typeof pick === 'function' ? pick(v) : pick ?? v.options[0].id;
  for (const id of ['a', 'b']) assert.ok(g.onAction(id, { type: 'story-vote', option }).ok);
  api.t += 2000;
  g.tick(api.t);
  return option;
}

const readyAll = (g) => ['a', 'b'].forEach((id) => g.onAction(id, { type: 'story-ready' }));

/** Recorre la historia entera eligiendo según `choices` (decisión → opción). */
function runStory(g, api, choices, routes = 'calm') {
  for (let step = 0; step < 200 && g.phase !== 'ending'; step++) {
    const s = g.getHostView().story;
    if (g.phase === 'scene' || g.phase === 'lost') readyAll(g);
    else if (g.phase === 'map') voteAll(g, api, (v) => v.options[routes === 'calm' ? 0 : 1].id);
    else if (g.phase === 'reward') voteAll(g, api);
    else if (g.phase === 'decision') {
      const option = s.vote.options.find((o) => choices.includes(o.id)) ?? s.vote.options[0];
      voteAll(g, api, option.id);
    } else if (g.phase === 'battle') playBattle(g, api);
  }
}

test('la historia empieza eligiendo héroes y una escena de introducción', () => {
  const { g } = newStory();
  assert.equal(g.getHostView().status, 'heroes');
  assert.ok(g.onAction('a', { type: 'pickHero', heroId: 'dj' }).ok);
  assert.ok(g.onAction('host', { type: 'begin' }).ok);
  const v = g.getHostView();
  assert.equal(v.status, 'story');
  assert.equal(v.story.phase, 'scene');
  assert.match(v.story.scene.text, /23:59/);
  assert.equal(g.players.get('a').heroId, 'dj');
  assert.ok(g.players.get('b').heroId, 'Sandra recibe un héroe al azar');
});

test('la escena avanza cuando todos están listos y el mapa se vota desde el móvil', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  g.onAction('a', { type: 'story-ready' });
  assert.equal(g.phase, 'scene', 'falta Sandra');
  g.onAction('b', { type: 'story-ready' });
  assert.equal(g.phase, 'map');
  const vote = g.getPlayerView('b').story.vote;
  assert.equal(vote.kind, 'route');
  assert.equal(vote.options.length, 2);
  voteAll(g, api, 'petardos');
  assert.equal(g.phase, 'battle');
  const view = g.getHostView();
  assert.equal(view.status, 'playing');
  assert.match(view.stage.name, /Capítulo 1 · Callejón de los Petardos/);
  assert.equal(view.curse.id, 'eco', 'la ruta trae su ambiente');
});

test('perder un capítulo lo repite desde el mapa sin perder lo ganado', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  readyAll(g);
  voteAll(g, api);
  playBattle(g, api, { lose: true });
  assert.equal(g.phase, 'lost');
  assert.equal(g.campaign.bells, 0);
  readyAll(g);
  assert.equal(g.phase, 'map');
  assert.equal(g.campaign.chapter, 0);
});

test('final bueno: generosos con todos → 12 campanadas y las uvas suenan 12 veces', () => {
  const { g, api, st } = newStory();
  g.onAction('host', { type: 'begin' });
  runStory(g, api, ['liberar', 'mantas', 'invitar']);
  assert.equal(g.phase, 'ending');
  assert.equal(g.campaign.bells, 12);
  assert.equal(g.getHostView().story.ending.id, 'bueno');
  assert.ok(api.effects.filter((e) => e.type === 'bell').length === 12, 'suenan 12 campanadas');
  assert.equal(st.current(), null, 'al acabar se borra la partida guardada');
  assert.ok(st.get().endings.bueno, 'el final queda apuntado');
});

test('final malo: quedarse el cofre y el caldo → no hay campanadas', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  runStory(g, api, ['cofre', 'caldo', 'robar'], 'danger');
  assert.equal(g.campaign.bells, 9);
  assert.equal(g.getHostView().story.ending.id, 'malo');
  assert.equal(api.effects.filter((e) => e.type === 'bell').length, 0);
  assert.ok(g.campaign.items.includes('saco') && g.campaign.items.includes('termo'));
  assert.ok(g.campaign.items.includes('traca'), 'la ruta peligrosa da su objeto');
});

test('final agridulce y traición de Nico', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  runStory(g, api, ['cofre', 'mantas', 'invitar']);
  assert.equal(g.campaign.bells, 10);
  assert.equal(endingFor(10), 'agridulce');
  assert.equal(g.getHostView().story.ending.id, 'agridulce');
});

test('se guarda en el portátil y se puede seguir otro día', () => {
  const st = store();
  const first = newStory({ st });
  const { g, api } = first;
  g.onAction('a', { type: 'pickHero', heroId: 'tahur' });
  g.onAction('host', { type: 'begin' });
  readyAll(g);
  voteAll(g, api);
  playBattle(g, api);
  assert.equal(g.phase, 'reward');
  const saved = st.current();
  assert.equal(saved.bells, 2);
  assert.deepEqual(saved.resume, { chapter: 0, step: 'reward' });
  assert.equal(saved.heroes.miguel, 'tahur');

  // otro día: los mismos jugadores con ids nuevos
  const again = newStory({ st, save: saved, players: [{ id: 'a', name: 'Miguel', avatar: '🦄' }, { id: 'b', name: 'Sandra', avatar: '🐸' }] });
  assert.equal(again.g.players.get('a').heroId, 'tahur', 'recuerda el héroe por nombre');
  again.g.onAction('host', { type: 'begin' });
  assert.equal(again.g.getHostView().story.scene.title, 'Seguimos la historia');
  readyAll(again.g);
  assert.equal(again.g.phase, 'reward');
  voteAll(again.g, again.api);
  assert.equal(again.g.phase, 'decision');
  assert.equal(again.g.getHostView().story.scene.title, 'El aprendiz en la jaula');
});

test('los eventos aplicados hieren y las heridas quitan cartas en el siguiente capítulo', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  g.campaign.wounds = { miguel: 2 };
  readyAll(g);
  voteAll(g, api);
  const miguel = g.getPlayerView('a');
  const sandra = g.getPlayerView('b');
  assert.equal(miguel.handSize, sandra.handSize - 2);
  assert.equal(g.getHostView().story.wounds.a, 2);
});

test('el host puede decidir la votación sin esperar a todos', () => {
  const { g, api } = newStory();
  g.onAction('host', { type: 'begin' });
  g.onAction('host', { type: 'story-next' });
  assert.equal(g.phase, 'map');
  g.onAction('a', { type: 'story-vote', option: 'mercadillo' });
  api.t += 5000;
  g.tick(api.t);
  assert.equal(g.phase, 'map', 'Sandra aún no ha votado');
  g.onAction('host', { type: 'story-next' });
  assert.equal(g.phase, 'battle');
  assert.match(g.getHostView().stage.name, /Mercadillo/);
});
