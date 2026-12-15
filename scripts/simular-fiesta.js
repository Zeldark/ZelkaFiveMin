// Simula una fiesta: N móviles "bot" juegan contra un servidor real por WebSocket.
// Uso: node scripts/simular-fiesta.js [url] [jugadores] [segundos]
//   ej. node scripts/simular-fiesta.js http://localhost:3000 7 90
import { io } from 'socket.io-client';

const [url = 'http://localhost:3000', nArg = '7', secsArg = '90'] = process.argv.slice(2);
const N = Number(nArg);
const DURATION = Number(secsArg) * 1000;
const HEROES = ['sumiller', 'dj', 'guardarropa', 'pirotecnico', 'vidente'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const connect = () => io(url, { transports: ['websocket'], forceNew: true });
const call = (s, ev, p = {}) => new Promise((res) => s.timeout(5000).emit(ev, p, (err, r) => res(err ? { ok: false, error: 'timeout' } : r)));

const stats = { acks: 0, ok: 0, rejected: 0, timeouts: 0, latencies: [], reconnects: 0, views: 0 };

const host = connect();
host.on('game:view', () => {});
let hostView;
host.on('game:view', (v) => (hostView = v));
const { code } = await call(host, 'host:create', {});
console.log(`Sala ${code} con ${N} jugadores durante ${DURATION / 1000} s`);

const bots = [];
for (let i = 0; i < N; i++) {
  const s = connect();
  const bot = { s, view: null, name: `Bot${i + 1}` };
  s.on('game:view', (v) => {
    bot.view = v;
    stats.views++;
  });
  const r = await call(s, 'player:join', { code, name: bot.name, avatar: '🤖' });
  if (!r.ok) throw new Error(`No pudo unirse ${bot.name}: ${r.error}`);
  Object.assign(bot, { playerId: r.playerId, token: r.token });
  bots.push(bot);
}
await call(host, 'host:start', { difficulty: 'normal' });
await sleep(300);
for (const [i, b] of bots.entries()) await call(b.s, 'game:action', { type: 'pickHero', heroId: HEROES[i % HEROES.length] });
await call(host, 'game:action', { type: 'begin' });

const end = Date.now() + DURATION;
async function act(bot) {
  const v = bot.view;
  if (!v || v.status !== 'playing') return;
  const hand = v.hand ?? [];
  const card = hand.find((c) => c.useful && c.kind !== 'action') ?? hand.find((c) => c.useful);
  let action;
  if (card) action = { type: 'play', cardId: card.id };
  else if (v.enemy?.type !== 'event' && hand.length && Math.random() < 0.3) action = { type: 'discard', cardId: hand[0].id };
  else if (v.abilityCooldownMs === 0 && Math.random() < 0.05) action = { type: 'ability' };
  if (!action) return;
  const t = performance.now();
  const r = await call(bot.s, 'game:action', action);
  stats.acks++;
  stats.latencies.push(performance.now() - t);
  if (r.ok) stats.ok++;
  else if (r.error === 'timeout') stats.timeouts++;
  else stats.rejected++;
}

// cada bot "piensa" entre 0,6 y 2 s como una persona; uno se desconecta a mitad (móvil bloqueado)
const loops = bots.map(async (bot, i) => {
  while (Date.now() < end && !['won', 'lost'].includes(bot.view?.status)) {
    if (hostView?.status === 'interlude' && i === 0) await call(host, 'game:action', { type: 'continue' });
    await act(bot);
    await sleep(600 + Math.random() * 1400);
    if (i === N - 1 && stats.reconnects === 0 && Date.now() > end - DURATION / 2) {
      bot.s.close();
      await sleep(3000);
      bot.s = connect();
      bot.s.on('game:view', (v) => (bot.view = v));
      const r = await call(bot.s, 'player:resume', { code, playerId: bot.playerId, token: bot.token });
      stats.reconnects++;
      console.log(`  ${bot.name} se desconecta 3 s y vuelve: ${r.ok ? 'OK' : r.error}`);
    }
  }
});
await Promise.all(loops);

const lat = stats.latencies.sort((a, b) => a - b);
const pct = (p) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(lat.length * p))].toFixed(1) : '-');
console.log(`Estado final: ${hostView?.status} · ${hostView?.stage?.name ?? ''} · enemigos derrotados ${hostView?.stats?.defeated}`);
console.log(`Acciones: ${stats.acks} (ok ${stats.ok}, rechazadas por llegar tarde ${stats.rejected}, sin respuesta ${stats.timeouts})`);
console.log(`Latencia de respuesta: mediana ${pct(0.5)} ms · p95 ${pct(0.95)} ms · máx ${pct(1)} ms`);
console.log(`Vistas recibidas por los móviles: ${stats.views}`);
host.close();
bots.forEach((b) => b.s.close());
process.exit(stats.timeouts ? 1 : 0);
