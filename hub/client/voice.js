// Voz del narrador con la síntesis de voz del navegador (funciona sin internet en Windows).
import { isMuted } from './sfx.js';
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

/** Lee una frase en voz alta. Corta la anterior para no acumular retraso. */
export function speak(text, { rate = 1.08 } = {}) {
  const synth = window.speechSynthesis;
  if (!synth || isMuted() || localStorage.getItem('zelka:voice') === '0') return;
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
  if (!on) window.speechSynthesis?.cancel();
}
