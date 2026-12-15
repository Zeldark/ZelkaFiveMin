# ZelkaFiveMin · Hub de juegos de Nochevieja

Hub de juegos de fiesta: una **pantalla grande** (TV o portátil) hace de host y cada jugador se une **escaneando un QR con el móvil**, sin instalar nada ni crear cuentas.

Primer juego: **Nochevieja en la Mazmorra**, un juego de cartas cooperativo y contrarreloj (original): el grupo tiene que derrotar a los monstruos de la resaca lanzando cartas desde el móvil antes de que se acabe el tiempo.

## Cómo jugar en la fiesta

1. Abre `https://TU-DESPLIEGUE/host` en la TV o el portátil.
2. Cada jugador escanea el QR (o entra en la web y escribe el código de 4 letras), pone su nombre y elige avatar.
3. Con 2 a 6 jugadores dentro, pulsa **¡Empezar partida!** en la pantalla grande.

### Reglas

- La pantalla grande muestra el enemigo actual y los símbolos que pide (⚔️ espada, 🛡️ escudo, 🏹 flecha, ✨ magia).
- Todos juegan **a la vez, en tiempo real**: toca una carta del móvil para lanzarla. Las cartas útiles brillan; 🌟 es comodín.
- Cuando se completa la combinación, el enemigo cae y aparece el siguiente.
- Tras jugar, robas automáticamente hasta llenar la mano. Si una carta no te sirve, tírala con 🗑️ para robar otra (pero gastas mazo).
- **Ganáis** si limpiáis la mazmorra. **Perdéis** si el reloj llega a 0 o el grupo se queda sin cartas.

Si un móvil se bloquea o se recarga la página, vuelve a entrar solo en la misma sala (la sesión se guarda en el navegador). Si se recarga la pantalla host, recupera también su sala.

## Desarrollo local

Requisitos: Node 20 o superior.

```bash
npm install
npm run dev        # servidor en :3000 + Vite en :5173
```

Abre `http://localhost:5173/host`. El QR usa automáticamente la IP de tu red local, así que los móviles conectados a la misma wifi pueden unirse directamente.

Modo producción en local:

```bash
npm run build
npm start          # todo en http://localhost:3000
```

Tests: `npm test`.

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `PORT` | Puerto del servidor (por defecto 3000). |
| `PUBLIC_URL` | URL pública que se pone en el QR (por defecto, la de la propia web). |

## Despliegue gratuito (Render)

El repo incluye `render.yaml`:

1. Entra en [render.com](https://render.com) con tu cuenta de GitHub.
2. **New → Blueprint** y elige este repositorio. Render crea un servicio web gratuito con WebSockets.
3. Cuando termine, abre `https://<tu-servicio>.onrender.com/host`.

Aviso: en el plan gratuito el servicio se duerme tras 15 minutos sin uso y tarda ~1 minuto en despertar. Abre la pantalla host un par de minutos antes de jugar. Toda la partida vive en memoria del servidor: si se reinicia, las salas se pierden.

Cualquier hosting de Node con WebSockets vale igual (Fly.io, Railway…): `npm ci --include=dev && npm run build` y luego `npm start`.

## Arquitectura (hub + plugins)

```
server/index.js            Express + Socket.IO; sirve la web compilada
hub/server/RoomManager.js  Salas, códigos, jugadores, reconexión, sincronización (común a todos los juegos)
hub/client/                React común: pantalla host con QR, unión desde el móvil, hook useHub
games/registry.*.js        Registro de juegos disponibles
games/<juego>/server/      Lógica autoritativa del juego (plugin de servidor)
games/<juego>/client/      Vista host (pantalla grande) y vista jugador (móvil)
client/                    Entrada de Vite y rutas (/host, /j/ABCD, /join)
```

El estado vive **solo en el servidor**. Los clientes envían acciones (`game:action`) y reciben vistas (`game:view`): la pantalla grande recibe la vista pública y cada móvil solo su mano.

### Añadir un juego nuevo

Un plugin de servidor es un objeto así (ver los tipos en `hub/server/RoomManager.js`):

```js
export default {
  id: 'mi-juego',
  name: 'Mi juego',
  minPlayers: 2,
  maxPlayers: 6,
  createGame({ players, options, api }) {
    return {
      onAction(by, action) {},       // by = id del jugador o 'host'
      getHostView() {},               // lo que ve la pantalla grande
      getPlayerView(playerId) {},     // lo que ve cada móvil
      tick(now) {},                   // opcional, cada 250 ms
    };
  },
};
```

`api.emit(tipo, datos, destino)` lanza efectos puntuales (sonidos, vibración) y `api.sync()` fuerza un reenvío de vistas. En el cliente, el juego exporta `{ id, title, tagline, HostView, PlayerView }`. Registra ambos en `games/registry.server.js` y `games/registry.client.js`.
