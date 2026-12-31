// Tutorial por pasos: se usa en la tele (lobby, elección de héroes, pausa) y en el móvil (botón ❓).
import { useEffect, useState } from 'react';
import { Sprite } from '../../../hub/client/Sprite.jsx';
import { ACTIONS, HEROES } from '../server/content.js';
import { SYMBOLS, WILD } from '../shared/symbols.js';
import { AbilityIcon } from './components.jsx';

const Pic = ({ art, emoji, label }) => (
  <figure className="tut-pic">
    <Sprite art={art} fallback={emoji} />
    {label && <figcaption>{label}</figcaption>}
  </figure>
);

export const STEPS = [
  {
    title: '¿De qué va esto?',
    pics: [
      { art: 'monstruos/monster-duende-garrafon.png', emoji: '👺' },
      { art: 'jefes/boss-ultimo-segundo.png', emoji: '⌛', label: 'Jefe final' },
    ],
    body: (
      <ul>
        <li>Sois <strong>un equipo</strong>: ganáis o perdéis todos juntos.</li>
        <li>Hay <strong>3 plantas</strong> llenas de enemigos y al final de cada una, un <strong>jefe</strong>.</li>
        <li>Cada planta tiene un <strong>reloj</strong>. Si llega a 0, perdéis.</li>
        <li><strong>No hay turnos</strong>: todos jugáis a la vez y lo más rápido posible.</li>
      </ul>
    ),
  },
  {
    title: 'Tu móvil es tu mano de cartas',
    pics: [{ art: 'cartas/card-back.png', emoji: '🂠' }],
    body: (
      <ul>
        <li><strong>Toca una carta</strong> para lanzarla contra el enemigo de la pantalla grande.</li>
        <li>Las cartas <strong>iluminadas sirven</strong> ahora mismo. Las <strong>apagadas</strong> no.</li>
        <li>Después de jugar, <strong>robas solo</strong> hasta llenar la mano.</li>
      </ul>
    ),
  },
  {
    title: 'Los símbolos',
    pics: [...Object.values(SYMBOLS), WILD].map((s) => ({ art: s.art, emoji: s.emoji, label: s.name })),
    body: (
      <ul>
        <li>Cada enemigo pide unos símbolos. Ejemplo: <strong>2 espadas + 1 escudo</strong>.</li>
        <li>Entre todos echáis cartas con esos símbolos. Cuando se completa, <strong>el enemigo cae</strong> y sale el siguiente.</li>
        <li>El <strong>comodín 🌟</strong> vale por el símbolo que falte.</li>
        <li>Mirad el héroe de cada uno: cada uno tiene más cartas de unos símbolos que de otros.</li>
      </ul>
    ),
  },
  {
    title: 'Monstruos, obstáculos y jefes',
    pics: [
      { art: 'monstruos/monster-murcielago-trasnochador.png', emoji: '🦇', label: 'Monstruo' },
      { art: 'obstaculos/obstacle-bano-ocupado.png', emoji: '🚽', label: 'Obstáculo' },
      { art: 'jefes/boss-rey-turron-duro.png', emoji: '🤴', label: 'Jefe' },
    ],
    body: (
      <ul>
        <li><strong>Monstruos</strong>: los normales. Piden pocos símbolos.</li>
        <li><strong>Obstáculos</strong>: como monstruos, pero algunas habilidades no les afectan.</li>
        <li><strong>Jefes 👑</strong>: al final de cada planta. Piden muchísimos símbolos: ¡todos a la vez!</li>
      </ul>
    ),
  },
  {
    title: '¡Cuidado con los eventos! ⚡',
    pics: [
      { art: 'eventos/event-cunado.png', emoji: '🗣️', label: 'El cuñado opina' },
      { art: 'eventos/event-hielo.png', emoji: '🧊', label: 'Sin hielo' },
      { art: ACTIONS.confeti.art, emoji: '🎊', label: 'Confeti' },
    ],
    body: (
      <ul>
        <li>A veces sale un <strong>evento</strong> con una <strong>cuenta atrás de 5 segundos</strong>.</li>
        <li>Si nadie hace nada, pasa algo malo: perdéis tiempo, tiráis cartas, se cambian las manos…</li>
        <li>Para evitarlo, que alguien juegue un <strong>Confeti 🎊</strong> antes de que acabe la cuenta.</li>
        <li>Si alguien tiene Confeti, ¡que grite «¡LO TENGO!»!</li>
      </ul>
    ),
  },
  {
    title: 'Cartas especiales',
    pics: Object.values(ACTIONS).map((a) => ({ art: a.art, emoji: a.emoji, label: a.name })),
    body: (
      <ul>
        {Object.values(ACTIONS).map((a) => (
          <li key={a.name}>
            <strong>{a.emoji} {a.name}</strong>: {a.text.toLowerCase()}.
            {a.name === 'Uvas' && ' Ideal contra los jefes.'}
            {a.name === 'Brindis' && ' Útil cuando nadie tiene lo que falta.'}
            {a.name === 'Confeti' && ' Solo funciona con un evento en pantalla: guárdalo.'}
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: 'Tirar cartas que no sirven 🗑️',
    pics: [{ art: null, emoji: '🗑️' }],
    body: (
      <ul>
        <li>Si tienes cartas que no sirven, toca la <strong>papelera 🗑️</strong> que sale encima de la carta.</li>
        <li>La carta se va y <strong>robas otra nueva</strong>. Así buscas lo que falta.</li>
        <li>Ojo: cada carta tirada gasta mazo. Si el grupo se queda <strong>sin cartas</strong>, perdéis.</li>
        <li>No se puede tirar durante un evento: ahí solo vale el Confeti.</li>
      </ul>
    ),
  },
  {
    title: 'La habilidad de tu héroe',
    pics: Object.values(HEROES).map((h) => ({ art: h.art, emoji: h.emoji })),
    body: (
      <>
        <p>Arriba en el móvil, debajo de lo que pide el enemigo, tienes un <strong>botón con tu habilidad</strong>. Cuando brilla está lista: úsala; luego tarda un rato en recargarse.</p>
        <ul className="tut-heroes">
          {Object.values(HEROES).map((h) => (
            <li key={h.id}>
              <AbilityIcon ability={h.ability} /> <strong>{h.name}</strong> · {h.ability.name}: {h.ability.text.toLowerCase()}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    title: 'Cada partida es distinta',
    pics: [
      { art: null, emoji: '⭐', label: 'Élite' },
      { art: null, emoji: '💚', label: 'Poder de jefe' },
      { art: null, emoji: '🌫️', label: 'Ambiente' },
    ],
    body: (
      <ul>
        <li>Los enemigos, los jefes y los eventos <strong>se sortean</strong> en cada partida.</li>
        <li><strong>⭐ Élite</strong>: monstruos más duros. Al caer, <strong>dan segundos</strong> extra.</li>
        <li>Cada jefe tiene un <strong>poder</strong> distinto: se regenera, tiene coraza, grita, os mete prisa…</li>
        <li>Algunas plantas tienen un <strong>ambiente</strong> (casi siempre malo): niebla, sin cobertura, música a tope… Sale arriba en la tele y en el móvil.</li>
      </ul>
    ),
  },
  {
    title: 'Combos, mejoras y campanadas',
    pics: [
      { art: null, emoji: '⚡', label: 'Combo' },
      { art: null, emoji: '🗳️', label: 'Mejora' },
      { art: null, emoji: '🔔', label: 'Campanadas' },
    ],
    body: (
      <ul>
        <li><strong>⚡ Combo</strong>: si dos jugadores tiran el <strong>mismo símbolo casi a la vez</strong>, cuenta uno extra. ¡Contad «3, 2, 1, ya»!</li>
        <li><strong>🗳️ Mejoras</strong>: al acabar cada planta, votáis en el móvil una mejora para el resto de la partida.</li>
        <li><strong>🔔 Campanadas</strong>: al vencer al último jefe suenan 12 campanadas. <strong>Toca la uva</strong> del móvil con cada una. Quien se coma las 12… ¡año de suerte!</li>
      </ul>
    ),
  },
  {
    title: 'Consejos para ganar',
    pics: [{ art: 'carteles/banner-planta1.png', emoji: '🚪' }],
    body: (
      <ul>
        <li><strong>¡Hablad!</strong> «Me faltan flechas», «tengo escudo», «¿quién tiene Confeti?».</li>
        <li>¿Mucho ruido? Usa los botones <strong>«Pedir»</strong> del móvil: a quien tenga ese símbolo le vibra el móvil y se le iluminan las cartas.</li>
        <li>No esperéis a nadie: si tu carta sirve, <strong>tírala ya</strong>.</li>
        <li>Mirad la pantalla grande: ahí se ve qué falta y quién ha jugado.</li>
        <li>Si alguien se lía, en su móvil tiene el botón <strong>❓</strong> para ver esto otra vez.</li>
      </ul>
    ),
  },
];

export function Tutorial({ onClose, compact = false }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setI((x) => Math.min(STEPS.length - 1, x + 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={`overlay tutorial ${compact ? 'compact' : ''}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-box tut-box">
        <button className="tut-close" onClick={onClose} aria-label="Cerrar">✕</button>
        <p className="muted small">Cómo se juega · {i + 1} de {STEPS.length}</p>
        <h2 className="tut-title">{step.title}</h2>
        <div className="tut-pics">
          {step.pics.map((p, k) => <Pic key={k} {...p} />)}
        </div>
        <div className="tut-body">{step.body}</div>
        <div className="tut-dots">
          {STEPS.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Paso ${k + 1}`} />)}
        </div>
        <div className="tut-nav">
          <button className="btn secondary" disabled={i === 0} onClick={() => setI(i - 1)}>← Atrás</button>
          <button className="btn" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? '¡A jugar!' : 'Siguiente →'}</button>
        </div>
      </div>
    </div>
  );
}

/** Botón que abre el tutorial. */
export function TutorialButton({ className = 'btn secondary', label = '📖 Cómo se juega', compact }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && <Tutorial compact={compact} onClose={() => setOpen(false)} />}
    </>
  );
}
