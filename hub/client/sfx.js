// Sonidos sintetizados con Web Audio: sin archivos externos, reutilizables por cualquier juego del hub.
let ctx;
let muted = localStorage.getItem('zelka:muted') === '1';

let out;
/** Salida común de música y efectos: sube el volumen y un compresor evita que sature. */
export function output() {
  const a = audio();
  if (!a) return null;
  if (!out) {
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 8;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    comp.connect(a.destination);
    out = a.createGain();
    out.gain.value = 2.2;
    out.connect(comp);
  }
  return out;
}

export function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Los navegadores solo permiten audio tras un gesto del usuario.
export function unlockAudioOnGesture() {
  const unlock = () => {
    const c = audio();
    // Safari (Mac e iPhone) solo desbloquea el audio si suena algo dentro del gesto.
    try {
      const src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, 22050);
      src.connect(c.destination);
      src.start(0);
    } catch {
      /* sin audio */
    }
    // Lo mismo con la voz del narrador: una frase vacía la deja desbloqueada.
    try {
      const synth = window.speechSynthesis;
      if (synth) synth.speak(new SpeechSynthesisUtterance(' '));
    } catch {
      /* sin voz */
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

export const isMuted = () => muted;
export function setMuted(v) {
  muted = v;
  localStorage.setItem('zelka:muted', v ? '1' : '0');
}

/** Toca una nota. */
function note(freq, { at = 0, dur = 0.15, type = 'triangle', vol = 0.2, slide } = {}) {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(output());
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ at = 0, dur = 0.3, vol = 0.15 } = {}) {
  const a = audio();
  if (!a || muted) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  const gain = a.createGain();
  gain.gain.value = vol;
  src.buffer = buf;
  src.connect(gain).connect(output());
  src.start(a.currentTime + at);
}

const C = 523.25, E = 659.25, G = 783.99, C6 = 1046.5;

export const SOUNDS = {
  click: () => note(880, { dur: 0.06, type: 'square', vol: 0.08 }),
  play: () => note(660, { dur: 0.09, vol: 0.15, slide: 990 }),
  error: () => note(160, { dur: 0.2, type: 'sawtooth', vol: 0.1 }),
  reveal: () => note(330, { dur: 0.25, vol: 0.15, slide: 520 }),
  defeat: () => [C, E, G].forEach((f, i) => note(f, { at: i * 0.07, dur: 0.18, vol: 0.18 })),
  boss: () => {
    note(98, { dur: 1.2, type: 'sawtooth', vol: 0.15 });
    note(104, { at: 0.1, dur: 1.1, type: 'sawtooth', vol: 0.12 });
    noise({ dur: 0.6, vol: 0.08 });
  },
  bossDown: () => {
    noise({ dur: 0.8, vol: 0.2 });
    [C, E, G, C6].forEach((f, i) => note(f, { at: 0.2 + i * 0.1, dur: 0.3, vol: 0.2 }));
  },
  event: () => [0, 0.25, 0.5].forEach((at) => note(880, { at, dur: 0.15, type: 'square', vol: 0.1, slide: 440 })),
  cancel: () => [C6, G, C6 * 1.5].forEach((f, i) => note(f, { at: i * 0.05, dur: 0.12, vol: 0.12, type: 'sine' })),
  power: () => note(300, { dur: 0.4, type: 'sine', vol: 0.2, slide: 1200 }),
  tick: () => note(1200, { dur: 0.04, type: 'square', vol: 0.06 }),
  warning: () => [0, 0.2].forEach((at) => note(440, { at, dur: 0.15, type: 'square', vol: 0.1 })),
  stage: () => [G, C6].forEach((f, i) => note(f, { at: i * 0.12, dur: 0.25, vol: 0.18 })),
  victory: () => {
    const seq = [C, C, C, E, G, E, G, C6];
    seq.forEach((f, i) => note(f, { at: i * 0.13, dur: 0.22, vol: 0.2, type: 'square' }));
    [0.4, 0.9, 1.4].forEach((at) => noise({ at, dur: 0.4, vol: 0.12 }));
  },
  combo: () => [E, G, C6, C6 * 1.25].forEach((f, i) => note(f, { at: i * 0.045, dur: 0.12, vol: 0.16, type: 'square' })),
  bell: () => {
    [523.25, 1046.5, 1568].forEach((f, i) => note(f, { dur: 1.4 - i * 0.3, vol: 0.22 / (i + 1), type: 'sine' }));
    note(261.63, { dur: 1.6, vol: 0.12, type: 'triangle' });
  },
  grape: () => note(1318.5, { dur: 0.08, vol: 0.14, type: 'square', slide: 1760 }),
  vote: () => note(990, { dur: 0.08, vol: 0.1, type: 'triangle' }),
  lose: () => [G, 415.3, 349.23, 261.63].forEach((f, i) => note(f, { at: i * 0.28, dur: 0.4, vol: 0.18, type: 'sawtooth' })),
};

export function sfx(name) {
  try {
    SOUNDS[name]?.();
  } catch {
    /* audio no disponible */
  }
}
