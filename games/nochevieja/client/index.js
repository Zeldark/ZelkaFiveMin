import { HostView } from './HostView.jsx';
import { PlayerView } from './PlayerView.jsx';
import { LobbyOptions } from './LobbyOptions.jsx';
import { Tutorial, TutorialButton } from './Tutorial.jsx';
import { RecordsButton } from './Records.jsx';
import './game.css';

export default {
  id: 'nochevieja',
  title: '¡Que no den las doce!',
  logo: 'logo/logo-que-no-den-las-doce.png',
  lobbyBg: 'fondos/bg-lobby.jpg',
  tagline: 'Derrotad a los monstruos de la resaca antes de que suenen las campanadas',
  HostView,
  PlayerView,
  LobbyOptions,
  Tutorial,
  TutorialButton,
  RecordsButton,
};
