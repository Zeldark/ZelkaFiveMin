import { HostScreen } from '../../hub/client/HostScreen.jsx';
import { PlayerScreen } from '../../hub/client/PlayerScreen.jsx';
import { clientGames, defaultGameId } from '../../games/registry.client.js';
import { Sprite, artUrl } from '../../hub/client/Sprite.jsx';

// Rutas: /host = pantalla grande · /j/ABCD = móvil uniéndose a la sala ABCD · /join = móvil sin código
export function App() {
  const path = location.pathname;
  if (path.startsWith('/host')) return <HostScreen games={clientGames} defaultGameId={defaultGameId} />;
  const m = path.match(/^\/j\/([A-Za-z]{4})/);
  if (m) return <PlayerScreen games={clientGames} initialCode={m[1].toUpperCase()} />;
  if (path.startsWith('/join')) return <PlayerScreen games={clientGames} />;
  return <Home />;
}

function Home() {
  const game = clientGames[defaultGameId];
  return (
    <div className="screen center home with-bg" style={{ '--bg-art': artUrl(game.lobbyBg) }}>
      <p className="big-emoji">🎆</p>
      <h1 className="title">
        <Sprite className="logo-img" art={game.logo} fallback={game.title} alt={game.title} />
      </h1>
      <p className="tagline">{game.tagline}</p>
      <a className="btn big" href="/host">📺 Soy la pantalla grande</a>
      <a className="btn big secondary" href="/join">📱 Unirme con un código</a>
    </div>
  );
}
