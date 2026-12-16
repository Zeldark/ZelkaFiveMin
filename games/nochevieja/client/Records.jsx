// Récords y logros guardados en el portátil.
import { useEffect, useState } from 'react';

const LABEL = { facil: '🥂 Fácil', normal: '🎉 Normal', dificil: '🔥 Difícil', hardcore: '💀 Hardcore' };
const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;

function RecordsPanel({ onClose }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch('/api/records/nochevieja')
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ error: true }));
  }, []);
  return (
    <div className="overlay tutorial" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-box tut-box">
        <button className="tut-close" onClick={onClose} aria-label="Cerrar">✕</button>
        <h2 className="tut-title">🏆 Récords del grupo</h2>
        {!data && <p className="muted">Cargando…</p>}
        {data?.error && <p className="muted">No se pudieron cargar los récords.</p>}
        {data?.catalog && (
          <>
            <p className="muted center">
              {data.played} partidas · {data.wins} victorias · mejor combo x{data.maxCombo || 0}
            </p>
            <div className="records-grid">
              {Object.keys(LABEL).map((d) => (
                <div key={d} className="record-cell">
                  <span>{LABEL[d]}</span>
                  <strong>{data.best[d] ? fmt(data.best[d].usedMs) : '—'}</strong>
                  <span className="tiny">{data.best[d] ? `${data.best[d].players} jugadores` : 'sin ganar aún'}</span>
                </div>
              ))}
            </div>
            <h3>Logros {Object.keys(data.achievements).length}/{data.catalog.length}</h3>
            <ul className="achievements">
              {data.catalog.map((a) => (
                <li key={a.id} className={data.achievements[a.id] ? 'got' : ''}>
                  <span className="ach-emoji">{data.achievements[a.id] ? a.emoji : '🔒'}</span>
                  <span>
                    <strong className="block">{a.name}</strong>
                    <span className="tiny">{a.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

export function RecordsButton({ className = 'btn secondary' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>🏆 Récords y logros</button>
      {open && <RecordsPanel onClose={() => setOpen(false)} />}
    </>
  );
}
