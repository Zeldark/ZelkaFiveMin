// Música chiptune de 16 bits sintetizada con Web Audio. Composiciones originales.
// Secuenciador por semicorcheas con planificación anticipada (lookahead).
import { useEffect } from 'react';
import { audio, isMuted, output } from './sfx.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return null;
  const midi = 12 * (Number(m[3]) + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

const CHORDS = {
  C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Em: ['E', 'G', 'B'],
  E: ['E', 'G#', 'B'], Dm: ['D', 'F', 'A'], Bb: ['Bb', 'D', 'F'], A: ['A', 'C#', 'E'], Gm: ['G', 'Bb', 'D'],
};

// Cada compás = 16 semicorcheas. "." silencio, "-" mantiene la nota anterior.
const TRACKS = {
  lobby: {
    bpm: 104,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G'],
    lead: [
      'E5 - - - G5 - - - C6 - - - G5 - - -',
      'A5 - - - E5 - - - C5 - - - E5 - - -',
      'F5 - - - A5 - - - C6 - - - A5 - G5 -',
      'G5 - - - - - - - D5 - - - B4 - - -',
      'E5 - G5 - C6 - B5 - C6 - - - G5 - - -',
      'B5 - - - G5 - E5 - G5 - - - - - - -',
      'A5 - - - C6 - A5 - F5 - - - A5 - - -',
      'G5 - - - F5 - - - E5 - - - D5 - - -',
    ],
    bass: 'r . . . f . . . r . . . f . . .',
    arp: 'slow',
    drums: { k: [0, 8], s: [], h: [4, 12] },
    vol: 0.7,
  },
  battle: {
    bpm: 144,
    chords: ['Am', 'F', 'G', 'Em', 'Am', 'F', 'G', 'E'],
    lead: [
      'A4 - - C5 E5 - A5 - G5 - E5 - C5 - D5 E5',
      'F5 - - E5 D5 - C5 - A4 - - - C5 - F5 -',
      'G5 - - F5 E5 - D5 - B4 - G4 - B4 - D5 -',
      'E5 - - - B4 - - - G5 - F#5 - E5 - D5 -',
      'C5 - - B4 A4 - E5 - A5 - - B5 C6 - B5 A5',
      'A5 - - G5 F5 - C5 - F5 - G5 - A5 - - -',
      'B5 - - A5 G5 - D5 - G5 - A5 - B5 - D6 -',
      'G#5 - - - E5 - - - B4 - D5 - G#5 - - -',
    ],
    bass: 'r . r o . o r . r . r o . o f .',
    arp: 'fast',
    drums: { k: [0, 6, 8], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
    vol: 0.8,
  },
  boss: {
    bpm: 168,
    chords: ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Bb', 'A'],
    lead: [
      'D5 - F5 - A5 - - G#5 A5 - D6 - A5 - F5 -',
      'E5 - F5 - G5 - F5 - E5 - D5 - C#5 - - -',
      'D5 - - F5 Bb5 - - A5 G5 - F5 - D5 - F5 -',
      'E5 - - - C#5 - E5 - A5 - - - G5 - E5 -',
      'F5 - - E5 D5 - A4 - D5 - F5 - A5 - D6 -',
      'Bb5 - - A5 G5 - D5 - G5 - Bb5 - D6 - - -',
      'C6 - Bb5 - A5 - G5 - F5 - G5 - A5 - Bb5 -',
      'A5 - - - G#5 - - - E5 - - - C#5 - E5 -',
    ],
    bass: 'r r o r r r o r r r o r f r o r',
    arp: 'fast',
    drums: { k: [0, 4, 8, 10, 12], s: [4, 12], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    vol: 0.85,
  },
};

// Precompila las melodías: por cada paso, { f, len } o null.
for (const t of Object.values(TRACKS)) {
  t.steps = t.lead.map((bar) => {
    const tok = bar.split(/\s+/);
    const out = Array(16).fill(null);
    let last = -1;
    tok.forEach((x, i) => {
      if (x === '-') { if (last >= 0) out[last].len++; return; }
      if (x === '.') { last = -1; return; }
      out[i] = { f: freq(x), len: 1 };
      last = i;
    });
    return out;
  });
  t.bassSteps = t.bass.split(/\s+/);
}

let pulse25, pulse12, master, noiseBuf;
let ducked = false;
/** Baja la música mientras habla el narrador, para que se le entienda. */
export function duckMusic(on) {
  ducked = on;
}
function setup(a) {
  if (master) return;
  const wave = (duty) => {
    // Onda de pulso (ciclo de trabajo variable), como los chips de sonido de 16 bits.
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return a.createPeriodicWave(re, im);
  };
  pulse25 = wave(0.25);
  pulse12 = wave(0.125);
  master = a.createGain();
  master.gain.value = 0.5;
  master.connect(output());
  noiseBuf = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function tone(a, t, f, dur, { wave, type, vol }) {
  const o = a.createOscillator();
  const g = a.createGain();
  if (wave) o.setPeriodicWave(wave); else o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function drum(a, t, kind) {
  if (kind === 'k') {
    const o = a.createOscillator();
    const g = a.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.16);
    return;
  }
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  const fl = a.createBiquadFilter();
  const g = a.createGain();
  const dur = kind === 's' ? 0.12 : 0.03;
  fl.type = kind === 's' ? 'bandpass' : 'highpass';
  fl.frequency.value = kind === 's' ? 1800 : 7000;
  g.gain.setValueAtTime(kind === 's' ? 0.25 : 0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.01);
}

const state = { track: null, fast: false, step: 0, next: 0, timer: null };

function schedule() {
  const a = audio();
  const t = TRACKS[state.track];
  if (!a || !t) return;
  setup(a);
  master.gain.value = isMuted() ? 0 : 0.85 * t.vol * (ducked ? 0.35 : 1);
  const stepDur = 60 / (t.bpm * (state.fast ? 1.15 : 1)) / 4;
  if (state.next < a.currentTime) state.next = a.currentTime + 0.05;
  while (state.next < a.currentTime + 0.15) {
    const time = state.next;
    const bar = Math.floor(state.step / 16) % t.steps.length;
    const s = state.step % 16;
    if (!isMuted()) {
      const n = t.steps[bar][s];
      if (n?.f) tone(a, time, n.f, n.len * stepDur * 0.95, { wave: pulse25, vol: 0.13 });
      const chord = CHORDS[t.chords[bar]];
      const b = t.bassSteps[s];
      if (b && b !== '.') {
        const root = freq(`${chord[0]}2`);
        const f = b === 'o' ? root * 2 : b === 'f' ? freq(`${chord[2]}2`) : root;
        tone(a, time, f, stepDur * 1.6, { type: 'triangle', vol: 0.32 });
      }
      if (t.arp === 'fast' || s % 2 === 0) {
        const i = (t.arp === 'fast' ? s : s / 2) % 4;
        const name = chord[[0, 1, 2, 1][i]];
        tone(a, time, freq(`${name}4`), stepDur * 0.9, { wave: pulse12, vol: 0.045 });
      }
      for (const k of ['k', 's', 'h']) if (t.drums[k].includes(s)) drum(a, time, k);
    }
    state.next += stepDur;
    state.step++;
  }
}

/** Cambia la pista: 'lobby' | 'battle' | 'boss' | null (silencio). fast acelera un 15 %. */
export function setMusic(track, { fast = false } = {}) {
  state.fast = fast;
  if (track === state.track) return;
  state.track = track;
  state.step = 0;
  state.next = 0;
  clearInterval(state.timer);
  state.timer = track ? setInterval(schedule, 25) : null;
  if (track) schedule();
}

/** Hook: undefined = no tocar la música (otra pantalla decide). Al desmontar, silencio. */
export function useMusic(track, fast = false) {
  useEffect(() => {
    if (track !== undefined) setMusic(track, { fast });
  }, [track, fast]);
  useEffect(() => () => setMusic(null), []);
}
