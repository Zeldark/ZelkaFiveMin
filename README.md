# ZelkaFiveMin · Hub de juegos de Nochevieja

Hub de juegos de fiesta: una **pantalla grande** (TV o portátil) hace de host y cada jugador se une **escaneando un QR con el móvil**, sin instalar nada ni crear cuentas.

Primer juego: **Nochevieja en la Mazmorra**, un juego de cartas cooperativo y contrarreloj (original): el grupo tiene que derrotar a los monstruos de la resaca lanzando cartas desde el móvil antes de que se acabe el tiempo.

## Cómo jugar en la fiesta (Windows + wifi de casa)

El portátil hace de servidor y de pantalla grande (conéctalo a la tele por HDMI). Los móviles se conectan por la wifi de casa; no hace falta internet durante la partida.

1. Necesitas [Node.js](https://nodejs.org) instalado (versión LTS).
2. Descarga el juego: en GitHub, botón verde **Code → Download ZIP**, y descomprímelo (por ejemplo en el Escritorio).
3. Haz doble clic en **`Jugar.bat`**. La primera vez instala lo necesario (hace falta internet solo esa vez, 1-2 min).
4. Se abre el navegador con el QR. Si Windows pregunta por el Firewall, marca **Redes privadas** y pulsa **Permitir**.
5. Cada jugador, conectado a la **misma wifi**, escanea el QR con el móvil, pone su nombre y elige avatar.
6. Con 2 a 8 jugadores dentro, elige la dificultad y pulsa **¡Empezar partida!**.

**En un Mac** es igual, pero con **`Jugar.command`**, y no hace falta instalar Node.js: si el Mac no lo tiene, el propio `Jugar.command` lo descarga de nodejs.org (unos 50 MB, solo la primera vez) y lo guarda dentro de la carpeta del juego, sin pedir contraseña. La primera vez el Mac puede decir que no lo abre porque «no se puede verificar el desarrollador»: haz clic derecho sobre `Jugar.command` → **Abrir** → **Abrir**. Si aun así no arranca, abre la app Terminal, escribe `bash ` (con espacio), arrastra `Jugar.command` a la ventana y pulsa Intro. Cuando pregunte si aceptas conexiones entrantes para «node», pulsa **Permitir**.

**Safari** (Mac e iPhone) funciona. En iPhone no vibra, porque Safari no lo permite. La música y la voz del narrador empiezan con el primer toque en la pantalla.

Si los móviles no cargan la página: comprueba que están en la misma wifi (no en datos móviles ni en la red de invitados) y, si el portátil tiene varias redes, elige otra en el desplegable que sale bajo el código de sala.

### Reglas

**Objetivo**: subir las 3 plantas de la mazmorra y derrotar al jefe final, *El Último Segundo del Año*, antes de que se acabe el reloj de cada planta.

1. **Héroes**: cada jugador elige uno en el móvil. Cada héroe tiene su mazo de 40 cartas y una habilidad que se recarga con el tiempo:
   | Héroe | Fuerte en | Habilidad |
   | --- | --- | --- |
   | 🍾 La Sumiller | ✨ 🛡️ | Descorche: +10 s al reloj |
   | 🎧 El DJ Tunante | 🏹 ✨ | Remezcla: roba 3 cartas extra |
   | 🧥 La Guardarropa | 🛡️ ⚔️ | Pase VIP: cubre un símbolo que falte |
   | 🎆 El Pirotécnico | ⚔️ 🏹 | Traca: elimina un monstruo normal |
   | 🔮 La Vidente de las Uvas | equilibrada | Premonición: anula un evento o manda al fondo un enemigo |
   | 🎤 La Reina del Karaoke | ⚔️ ✨ | Estribillo: los demás roban 2 cartas |
   | 🕶️ El Portero de la Disco | 🛡️ 🏹 | Lista VIP: el próximo evento se anula solo |
   | 🎲 La Tahúr del Cotillón | equilibrada, muchos comodines | Doble o nada: tu próxima carta cuenta doble |
2. **La mazmorra**: la pantalla grande muestra una carta cada vez. Todos juegan **a la vez, en tiempo real**, tocando cartas del móvil:
   - **Monstruos** y **obstáculos** piden una combinación de símbolos (⚔️ espada, 🛡️ escudo, 🏹 flecha, ✨ magia). Al completarla, caen. 🌟 es comodín.
   - **Eventos** ⚡ se aplican solos a los 5 segundos (perder tiempo, tirar cartas, apagón, cambio de manos…) salvo que alguien juegue **Confeti 🎊**.
   - Al final de cada planta espera un **jefe** 👑 con una combinación enorme.
3. **Cartas de acción**: **Brindis 🥂** (todo el grupo roba 2), **Uvas 🍇** (para el reloj 5 s), **Confeti 🎊** (anula un evento).
4. Tras jugar, robas automáticamente hasta llenar la mano. Si una carta no te sirve, tírala con 🗑️ para robar otra (gastas mazo).
5. Antes de empezar se elige la **dificultad** en la pantalla grande:
   | Dificultad | Reloj | Élites | Ambientes | Extra |
   | --- | --- | --- | --- | --- |
   | 🥂 Fácil | ×1,5 | 10 % | no | |
   | 🎉 Normal | ×1 | 20 % | desde la planta 2 | |
   | 🔥 Difícil | ×0,65 | 30 % | todas las plantas | |
   | 💀 Hardcore | ×0,5 | 40 % | todas las plantas | jefes +1 de cada símbolo, eventos de 3,5 s |
8. **Combos**: si dos jugadores tiran el mismo símbolo en menos de 1 segundo, cuenta uno extra (y se encadenan: x2, x3…).
9. **Mejoras**: al acabar las plantas 1 y 2, el grupo vota en el móvil una mejora entre 3 (manos más grandes, más reloj, comodines, Confeti de reserva…). Se acumulan.
10. **Campanadas**: al vencer al último jefe suenan 12 campanadas y cada móvil muestra una uva: hay que tocarla con cada campanada.
11. **Récords y logros**: se guardan en el portátil (`data/records-nochevieja.json`). Botón «🏆 Récords y logros» en el lobby. Al acabar, la tele pone una repetición con los mejores momentos.
7. **Cada partida es distinta**: los monstruos (20), los eventos (8) y el jefe de cada planta (2 posibles) se sortean. Los **⭐ élites** piden 2 símbolos más y al caer dan segundos extra. Cada jefe sale con un **poder** al azar (se regenera, coraza, grito, prisas). Algunas plantas tienen un **ambiente** al azar (niebla, suelo pegajoso, sin cobertura, música a tope, barra cerrada o happy hour).
6. **Perdéis** si el reloj llega a 0 o el grupo se queda sin cartas. Cada planta empieza con mazos nuevos y más enemigos. Cuando se acaba tu mazo, tus cartas usadas se barajan y vuelven.

El juego se adapta al grupo: con más jugadores hay más enemigos (y algo más duros) y un poco menos de reloj, porque todos juegan a la vez.

Consejos para la fiesta:

- **📖 Modo Historia «La Última Noche del Año»**: en el lobby, elige «📖 Historia». El Gran Reloj del reino se ha parado a las 23:59 y Don Tictac ha robado las 12 campanadas. Son 5 capítulos (cada uno, una partida con jefe) con escenas en la tele que lee el narrador. En el mapa votáis con el móvil el camino: la ruta tranquila cura heridas y la peligrosa da un objeto. Al acabar cada capítulo votáis una mejora, y tras los capítulos 1, 2 y 3 hay una decisión con consecuencias. Las heridas (cada evento que se os cuela hiere a alguien: 1 carta menos en la mano), los objetos y las mejoras pasan de capítulo a capítulo. Si perdéis un capítulo, se repite desde el mapa. Hay 3 finales según las campanadas que recuperéis; con las 12, suenan las uvas. Unos 30-40 minutos. La historia se guarda sola en el portátil (`data/historia-nochevieja.json`) al empezar cada capítulo: otro día elegid «▶ Continuar» en el lobby (los héroes se recuerdan por nombre).
- **Modo práctica**: en el lobby, «🎓 Práctica» lanza una planta corta en la que no se puede perder. Al acabar, «⚔️ ¡Partida de verdad!» empieza la buena. La tele guía paso a paso («Paso 1/8: …») y no avanza hasta que lo hacéis.
- **Narrador**: en partida, la tele comenta lo que pasa con frases graciosas y las lee en voz alta con la voz en español del portátil. El botón 🎙️ lo silencia.
- **Pedir símbolos**: en el móvil, los botones «Pedir» avisan en la tele y hacen vibrar el móvil de quien tenga ese símbolo.
- **Premios**: al final cada jugador recibe un título según cómo ha jugado (MVP, Matajefes, Lluvia de Confeti…).
- **Tutorial**: botón «📖 Cómo se juega» en el lobby de la tele, en la elección de héroes y en el menú de pausa. Cada móvil tiene «Aprende a jugar» en la sala de espera y un botón ❓ durante la partida. El móvil también da pistas en vivo (jugar Confeti en un evento, tirar cartas que no sirven).

- El sonido sale por la pantalla grande (botón 🔊 abajo a la izquierda para silenciar). Los móviles vibran con los eventos y golpes importantes (en iPhone, Safari no permite vibrar).
- Mientras se juega, los móviles intentan mantener la pantalla encendida.

Si un móvil se bloquea o se recarga la página, vuelve a entrar solo en la misma sala (la sesión se guarda en el navegador). Si se recarga la pantalla host, recupera también su sala.

## Desarrollo local

Requisitos: Node 20 o superior.

```bash
npm install
npm run dev        # servidor en :3000 + Vite en :5173
```

Abre `http://localhost:5173/host`. El QR usa automáticamente la IP de tu red local.

Modo producción en local:

```bash
npm run build
npm start          # todo en http://localhost:3000
```

Tests: `npm test`.

Simular una fiesta con 7 móviles bot contra el servidor (con `npm start` en otra ventana):

```bash
node scripts/simular-fiesta.js http://localhost:3000 7 120
```

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `PORT` | Puerto del servidor (por defecto 3000). |
| `PUBLIC_URL` | Fuerza la dirección que sale en el QR (normalmente no hace falta). |
| `NV_TIME_SCALE` | Solo para pruebas: multiplica los relojes (p. ej. `0.2` = partidas cortas). |
| `NV_STORY_FILE` | Dónde se guarda el Modo Historia (por defecto `data/historia-nochevieja.json`). |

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
