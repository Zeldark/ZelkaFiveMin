import { useState } from 'react';
import { isMuted, setMuted, sfx } from './sfx.js';

export function MuteButton() {
  const [muted, set] = useState(isMuted());
  const toggle = () => {
    setMuted(!muted);
    set(!muted);
    if (muted) sfx('click');
  };
  return (
    <button className="mute-btn" onClick={toggle} title={muted ? 'Activar sonido' : 'Silenciar'}>
      {muted ? '🔇' : '🔊'}
    </button>
  );
}
