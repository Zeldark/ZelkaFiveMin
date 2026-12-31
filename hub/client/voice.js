// Voz del narrador con la síntesis de voz del navegador (funciona sin internet en Windows).
import { audio as audioCtx, isMuted, output } from './sfx.js';
import { duckMusic } from './music.js';

let voice;
function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  voice = voices.find((v) => v.lang === 'es-ES') ?? voices.find((v) => v.lang?.startsWith('es')) ?? null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

const clean = (text) => text.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();

// Voces grabadas: client/public/voz/<id>.mp3, listadas en voz/index.json. Si una frase no tiene
// grabación, se usa la voz del ordenador.
let recorded = null;
fetch('/voz/index.json')
  .then((r) => (r.ok ? r.json() : []))
  .then((list) => (recorded = new Set(list)))
  .catch(() => (recorded = new Set()));
let current = null;

const buffers = new Map();
async function load(id) {
  if (!buffers.has(id)) {
    buffers.set(id, fetch(`/voz/${id}.mp3`).then((r) => r.arrayBuffer()).then((data) => audioCtx().decodeAudioData(data)));
  }
  return buffers.get(id);
}

function stopAll() {
  window.speechSynthesis?.cancel();
  if (current) {
    try {
      current.stop();
    } catch {
      /* ya parado */
    }
    current = null;
    duckMusic(false);
  }
}

// Con Web Audio (ya desbloqueado con el primer toque) para que Safari no bloquee la reproducción.
async function playRecorded(id, text, rate) {
  const token = (playToken = {});
  let buf;
  try {
    buf = await load(id);
  } catch {
    buffers.delete(id);
    return speakTts(text, rate);
  }
  if (token !== playToken) return; // ha llegado otra frase mientras cargaba
  const ctx = audioCtx();
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(output());
  current = src;
  duckMusic(true);
  src.onended = () => {
    if (current === src) {
      current = null;
      duckMusic(false);
    }
  };
  src.start();
}
let playToken = null;

/** Lee una frase en voz alta (con su grabación si la hay). Corta la anterior para no acumular retraso. */
export function speak(text, { rate = 1.08, audio = null } = {}) {
  if (isMuted() || localStorage.getItem('zelka:voice') === '0') return;
  stopAll();
  playToken = null;
  if (audio && recorded?.has(audio) && audioCtx()) return playRecorded(audio, text, rate);
  speakTts(text, rate);
}

function speakTts(text, rate) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  if (!voice) pickVoice(); // Safari a veces carga las voces tarde y sin avisar
  if (!voice) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  u.pitch = 1;
  u.volume = 1;
  u.onstart = () => duckMusic(true);
  u.onend = u.onerror = () => duckMusic(false);
  synth.speak(u);
}

export const voiceEnabled = () => localStorage.getItem('zelka:voice') !== '0';
export function setVoiceEnabled(on) {
  localStorage.setItem('zelka:voice', on ? '1' : '0');
  if (!on) stopAll();
}
