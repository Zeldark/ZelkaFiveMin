// Imagen del juego con plan B: si el archivo no existe (aún), se muestra el emoji.
// Los archivos van en client/public/art/<carpeta>/<archivo>.
import { useState } from 'react';

const missing = new Set();

export function Sprite({ art, fallback, className = '', alt = '' }) {
  const [, force] = useState(0);
  if (!art || missing.has(art)) return <span className={className}>{fallback}</span>;
  return (
    <img
      src={`/art/${art}`}
      className={`${className} sprite`}
      alt={alt}
      draggable={false}
      onError={() => {
        missing.add(art);
        force((n) => n + 1);
      }}
    />
  );
}

/** URL de fondo para CSS, o undefined. Las que fallan simplemente no se ven. */
export const artUrl = (art) => (art ? `url("/art/${art}")` : undefined);
