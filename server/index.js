import express from 'express';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Server } from 'socket.io';
import { RoomManager } from '../hub/server/RoomManager.js';
import { serverGames } from '../games/registry.server.js';

const PORT = Number(process.env.PORT) || 3000;
const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(root, '../dist');

const app = express();
const http = createServer(app);
const io = new Server(http, {
  // los móviles bloqueados cortan la conexión: damos margen y dejamos que el cliente reconecte
  pingInterval: 10000,
  pingTimeout: 20000,
  connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 },
});
const manager = new RoomManager(io, serverGames);

// IPs de red local, para que el QR funcione aunque el host abra la web en localhost
const lanAddresses = () =>
  Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

app.get('/api/info', (_req, res) => {
  res.json({
    publicUrl: process.env.PUBLIC_URL || null,
    lan: lanAddresses(),
    rooms: manager.rooms.size,
    games: Object.values(serverGames).map(({ id, name, minPlayers, maxPlayers }) => ({ id, name, minPlayers, maxPlayers })),
  });
});
app.get('/healthz', (_req, res) => res.send('ok'));

if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

http.listen(PORT, () => {
  console.log(`\n🎉 Hub de fiesta escuchando en http://localhost:${PORT}`);
  for (const ip of lanAddresses()) console.log(`   en la red local: http://${ip}:${PORT}`);
  if (!existsSync(dist)) console.log('   (modo desarrollo: abre la web de Vite en el puerto 5173)');
});
