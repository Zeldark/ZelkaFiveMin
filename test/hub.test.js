import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startHub, wait } from './helpers.js';

test('lobby: crear sala, unirse, sincronizar y reconectar', async () => {
  const hub = await startHub();
  try {
    const host = hub.client();
    const { ok, code, hostToken } = await host.call('host:create', { gameId: 'nochevieja' });
    assert.ok(ok);
    assert.match(code, /^[A-Z]{4}$/);

    const ana = hub.client();
    const joinA = await ana.call('player:join', { code: code.toLowerCase(), name: '  Ana  ', avatar: '🦄' });
    assert.ok(joinA.ok);
    const dup = await hub.client().call('player:join', { code, name: 'ana' });
    assert.equal(dup.ok, false, 'nombre repetido rechazado');
    const bad = await hub.client().call('player:join', { code: 'ZZZZ', name: 'X' });
    assert.equal(bad.ok, false);

    // con 1 jugador no se puede empezar
    assert.equal((await host.call('host:start')).ok, false);

    const beto = hub.client();
    await beto.call('player:join', { code, name: 'Beto', avatar: '🐸' });
    await wait();
    assert.deepEqual(host.last['room:state'].players.map((p) => p.name), ['Ana', 'Beto']);

    // Beto se desconecta (móvil bloqueado) y vuelve con su token
    beto.close();
    await wait();
    assert.equal(host.last['room:state'].players[1].connected, false);
    const beto2 = hub.client();
    const resumed = await beto2.call('player:resume', { code, playerId: host.last['room:state'].players[1].id, token: 'mal' });
    assert.equal(resumed.ok, false, 'token incorrecto rechazado');

    // host recarga la página y recupera la sala
    host.close();
    const host2 = hub.client();
    assert.ok((await host2.call('host:resume', { code, hostToken })).ok);

    assert.ok((await host2.call('host:start')).ok);
    await wait();
    assert.equal(ana.last['room:state'].phase, 'playing');
    await wait();
    assert.equal(host2.last['game:view'].status, 'heroes', 'empieza eligiendo héroe');
    assert.ok(ana.last['game:view'].heroes.length === 8, 'el jugador ve los 8 héroes');

    // un jugador no puede hacer de host
    assert.equal((await ana.call('host:lobby')).ok, false);
    // no se puede unir nadie con la partida empezada
    assert.equal((await hub.client().call('player:join', { code, name: 'Tarde' })).ok, false);
  } finally {
    await hub.close();
  }
});

test('reconexión de jugador con su token', async () => {
  const hub = await startHub();
  try {
    const host = hub.client();
    const { code } = await host.call('host:create', {});
    const p = hub.client();
    const j = await p.call('player:join', { code, name: 'Eva', avatar: '👻' });
    p.close();
    await wait();
    const p2 = hub.client();
    const r = await p2.call('player:resume', { code, playerId: j.playerId, token: j.token });
    assert.ok(r.ok);
    await wait();
    assert.equal(host.last['room:state'].players[0].connected, true);
  } finally {
    await hub.close();
  }
});

test('caben hasta 8 jugadores y "jugar otra vez" mantiene la dificultad', async () => {
  const hub = await startHub();
  try {
    const host = hub.client();
    const { code } = await host.call('host:create', {});
    for (let i = 0; i < 8; i++) assert.ok((await hub.client().call('player:join', { code, name: `J${i}` })).ok);
    assert.equal((await hub.client().call('player:join', { code, name: 'J9' })).ok, false, 'el noveno no cabe');
    const room = hub.manager.rooms.get(code);
    assert.ok((await host.call('host:start', { difficulty: 'facil' })).ok);
    assert.ok((await host.call('host:start')).ok);
    assert.deepEqual(room.lastOptions, { difficulty: 'facil' });
    room.game.onAction('host', { type: 'begin' });
    assert.equal(room.game.timeLeftMs, Math.round(3 * 60_000 * 1.5 * 0.66));
  } finally {
    await hub.close();
  }
});
