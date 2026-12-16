// Efectos visuales: confeti, fuegos artificiales y textos flotantes.
import { useEffect, useRef, useState } from 'react';
import { Sprite } from '../../../hub/client/Sprite.jsx';
import { SYMBOLS } from '../shared/symbols.js';

const COLORS = ['#ffcc4d', '#ff5fa2', '#4de3ff', '#5cf28a', '#c77dff', '#ffffff'];

/** Lluvia de confeti en canvas. `burst` cambia → nueva ráfaga. `continuous` para la victoria. */
export function Confetti({ burst = 0, continuous = false, amount = 160 }) {
  const ref = useRef();
  const parts = useRef([]);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas.getContext('2d');
    let raf;
    const resize = () => {
      canvas.width = innerWidth * devicePixelRatio;
      canvas.height = innerHeight * devicePixelRatio;
    };
    resize();
    addEventListener('resize', resize);
    let last = performance.now();
    let spawnAcc = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (continuous) {
        spawnAcc += dt * 80;
        while (spawnAcc-- > 1) parts.current.push(spawn(canvas, true));
      }
      c.clearRect(0, 0, canvas.width, canvas.height);
      parts.current = parts.current.filter((p) => p.y < canvas.height + 40 && p.life > 0);
      for (const p of parts.current) {
        p.vy += 900 * devicePixelRatio * dt;
        p.vx *= 0.99;
        p.x += p.vx * dt;
        p.y += p.vy * dt * 0.35;
        p.rot += p.vr * dt;
        p.life -= dt;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        c.globalAlpha = Math.min(1, p.life);
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        c.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
    };
  }, [continuous]);

  useEffect(() => {
    if (!burst) return;
    for (let i = 0; i < amount; i++) parts.current.push(spawn(ref.current, false));
  }, [burst, amount]);

  return <canvas ref={ref} className="confetti-canvas" />;
}

function spawn(canvas, fromTop) {
  const d = devicePixelRatio;
  const x = fromTop ? Math.random() * canvas.width : canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.3;
  const y = fromTop ? -20 : canvas.height * 0.55;
  const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
  const speed = fromTop ? 0 : (900 + Math.random() * 900) * d;
  return {
    x,
    y,
    vx: fromTop ? (Math.random() - 0.5) * 120 * d : Math.cos(angle) * speed,
    vy: fromTop ? Math.random() * 200 * d : Math.sin(angle) * speed * 2.6,
    w: (6 + Math.random() * 6) * d,
    h: (10 + Math.random() * 8) * d,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 12,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    life: 4 + Math.random() * 2,
  };
}

/** Textos/emojis flotantes de corta duración. */
export function useFloaters() {
  const [items, setItems] = useState([]);
  const add = (item, ms = 1400) => {
    const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs, { ...item, id }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), ms);
  };
  const node = (
    <div className="floaters" aria-hidden>
      {items.map((f) => (
        <div key={f.id} className={`floater ${f.kind ?? ''}`}>
          {(f.art || f.emoji) && <Sprite className="floater-emoji" art={f.art} fallback={f.emoji} />}
          {f.text && (
            <span className="floater-text">
              {f.text}
              {f.symbol && f.symbol !== 'confeti' && <Sprite className="floater-sym" art={SYMBOLS[f.symbol]?.art} fallback={SYMBOLS[f.symbol]?.emoji} />}
            </span>
          )}
        </div>
      ))}
    </div>
  );
  return [node, add];
}
