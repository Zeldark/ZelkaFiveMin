import { AVATARS } from './avatars.js';
import { Sprite } from './Sprite.jsx';

/** Avatar de jugador: imagen pixel art si existe para ese emoji; si no, el emoji. */
export function Avatar({ emoji, className = '' }) {
  const i = AVATARS.indexOf(emoji);
  const art = i >= 0 ? `avatares/avatar-${String(i + 1).padStart(2, '0')}.png` : null;
  return <Sprite className={`avatar-img ${className}`} art={art} fallback={emoji} />;
}
