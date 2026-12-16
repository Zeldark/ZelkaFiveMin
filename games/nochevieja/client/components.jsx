import { SYMBOLS, WILD } from '../shared/symbols.js';
import { Sprite } from '../../../hub/client/Sprite.jsx';

/** Icono de la habilidad de un héroe. */
export function AbilityIcon({ ability, className = '' }) {
  if (!ability) return null;
  return <Sprite className={className} art={`habilidades/ability-${ability.id}.png`} fallback={ability.emoji} />;
}

/** Reverso de carta (contador del mazo). */
export const DeckIcon = () => <Sprite className="deck-icon" art="cartas/card-back.png" fallback="📚" />;

export const fmtTime = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Timer({ ms, total, big = false, frozenMs = 0 }) {
  const pct = total ? Math.max(0, Math.min(1, ms / total)) : 1;
  const frozen = frozenMs > 0;
  const danger = ms <= 30_000 && !frozen;
  return (
    <div className={`timer ${big ? 'big' : ''} ${danger ? 'danger' : ''} ${frozen ? 'frozen' : ''}`}>
      <span className="time">{frozen ? '🍇' : '⏳'} {fmtTime(ms)}</span>
      <span className="bar"><span style={{ width: `${pct * 100}%` }} /></span>
    </div>
  );
}

export function SymbolIcon({ symbol, dim = false }) {
  const s = SYMBOLS[symbol] ?? WILD;
  return (
    <span className={`sym ${dim ? 'dim' : ''}`} style={{ '--c': s.color }} title={s.name}>
      <Sprite art={s.art} fallback={s.emoji} />
    </span>
  );
}

/** Ranuras de símbolos que pide un enemigo, iluminadas según lo que ya se ha jugado. */
export function Requirement({ needs = {}, have = {} }) {
  const slots = [];
  for (const [s, n] of Object.entries(needs)) {
    for (let i = 0; i < n; i++) slots.push({ s, filled: i < (have[s] ?? 0), key: `${s}${i}` });
  }
  return (
    <div className="requirement">
      {slots.map(({ s, filled, key }) => (
        <span key={key} className={`slot ${filled ? 'filled' : ''}`} style={{ '--c': SYMBOLS[s].color }}>
          <Sprite art={SYMBOLS[s].art} fallback={SYMBOLS[s].emoji} />
        </span>
      ))}
    </div>
  );
}

/** Icono de un símbolo o del Confeti, para las peticiones. */
export function AskIcon({ symbol }) {
  if (symbol === 'confeti') return <Sprite art="acciones/action-confeti.png" fallback="🎊" />;
  const s = SYMBOLS[symbol];
  return s ? <Sprite art={s.art} fallback={s.emoji} /> : null;
}

/** ¿Esta carta sirve para lo que se pide? */
export const cardMatches = (card, symbol) =>
  symbol === 'confeti' ? card.action === 'confeti' : card.kind === 'wild' || (card.kind === 'symbol' && card.symbols.includes(symbol));

export function cardLook(card) {
  if (card.kind === 'wild') return { emoji: WILD.emoji, arts: [WILD.art], name: WILD.name, color: WILD.color };
  if (card.kind === 'symbol') {
    const s = SYMBOLS[card.symbols[0]];
    return { emoji: card.symbols.map((x) => SYMBOLS[x].emoji).join(''), arts: card.symbols.map((x) => SYMBOLS[x].art), emojis: card.symbols.map((x) => SYMBOLS[x].emoji), name: card.symbols.map((x) => SYMBOLS[x].name).join(' + '), color: s.color };
  }
  return { emoji: card.emoji ?? '❓', arts: card.art ? [card.art] : null, name: card.name ?? '', color: card.color ?? '#ffcc4d' };
}

export function CardFace({ card, small = false }) {
  const look = cardLook(card);
  return (
    <span className={`card-face ${small ? 'small' : ''} kind-${card.kind}`} style={{ '--c': look.color }}>
      <span className="card-emoji">
        {look.arts ? look.arts.map((a, i) => <Sprite key={i} art={a} fallback={look.emojis?.[i] ?? look.emoji} />) : look.emoji}
      </span>
      {!small && <span className="card-name">{look.name}</span>}
    </span>
  );
}

export function EventCountdown({ ms, total }) {
  return (
    <div className="event-countdown">
      <span style={{ width: `${Math.max(0, Math.min(1, ms / total)) * 100}%` }} />
      <strong>{Math.ceil(ms / 1000)}</strong>
    </div>
  );
}
