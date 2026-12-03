// Musique d'ambiance générative, jouée en direct par la Web Audio API : aucun fichier audio, aucun droit d'auteur.
// Ambient électro à 88 BPM : nappes (accords La m9 → Fa maj9 → Do maj9 → Mi m7), basse syncopée,
// arpège aléatoire renvoyé dans un écho (comme un traceur qui repasse), pulsation discrète.
// Les navigateurs interdisent le son sans geste de l'utilisateur : on ne démarre qu'après un clic.

import { state, savePrefs, emit } from './store.js';

const BPM = 88, BEAT = 60 / BPM, S16 = BEAT / 4, VOLUME = 0.5;
const CHORDS = [
  { bass: 45, pad: [57, 60, 64, 67, 71] },   // La m9
  { bass: 41, pad: [53, 57, 60, 64, 67] },   // Fa maj9
  { bass: 48, pad: [55, 59, 60, 64, 67] },   // Do maj9
  { bass: 40, pad: [55, 59, 62, 64, 67] }    // Mi m7
];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

let ctx = null, master, padFilter, delay, noiseBuf, wear, timer = null, step = 0, nextTime = 0, playing = false;
let archive = false, crackleTimer = null;

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3;
  master = ctx.createGain(); master.gain.value = 0;
  // « Usure » de la bande : un passe-bas qu'on ferme en mode tirage d'archive.
  wear = ctx.createBiquadFilter(); wear.type = 'lowpass'; wear.frequency.value = archive ? 1500 : 20000; wear.Q.value = 0.8;
  master.connect(wear).connect(comp).connect(ctx.destination);

  // Filtre des nappes, qui « respire » lentement grâce à un LFO.
  padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 800; padFilter.Q.value = 0.6;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = 0.06; lfoGain.gain.value = 350;
  lfo.connect(lfoGain).connect(padFilter.frequency); lfo.start();
  padFilter.connect(master);

  // Écho de l'arpège (3 doubles-croches, réinjection 38 %, aigus adoucis).
  delay = ctx.createDelay(1); delay.delayTime.value = S16 * 3;
  const fb = ctx.createGain(); fb.gain.value = 0.38;
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
  delay.connect(tone).connect(fb).connect(delay);
  tone.connect(master);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function env(g, t, a, peak, dur, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + Math.max(a, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + rel);
}

function pad(notes, t, dur) {
  for (const m of notes) for (const det of [-7, 7]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
    env(g, t, 1.6, 0.022, dur, 2.4);
    o.connect(g).connect(padFilter); o.start(t); o.stop(t + dur + 2.6);
  }
}

function bass(m, t) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = hz(m);
  f.type = 'lowpass'; f.frequency.value = 420;
  env(g, t, 0.01, 0.2, 0.35, 0.3);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.8);
}

function pluck(m, t, vel) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = hz(m);
  env(g, t, 0.004, 0.06 * vel, 0.02, 0.35);
  o.connect(g); g.connect(master); g.connect(delay);
  o.start(t); o.stop(t + 0.5);
}

function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  env(g, t, 0.003, 0.32, 0.02, 0.22);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
}

function hat(t, vel, open = false) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7500;
  env(g, t, 0.002, 0.045 * vel, 0.005, open ? 0.12 : 0.03);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.3, 0.2);
}

function snare(t) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.9;
  env(g, t, 0.002, 0.08, 0.01, 0.14);
  s.connect(f).connect(g).connect(master); g.connect(delay); s.start(t, Math.random() * 0.3, 0.3);
}

/** Une double-croche de la boucle : 32 pas = 2 mesures par accord, 4 accords = 16 secondes environ. */
function schedule(i, t) {
  const bar16 = i % 16, chord = CHORDS[Math.floor(i / 32) % CHORDS.length];
  // Musique réactive : on prévient l'interface à chaque temps, au moment exact où il sera joué.
  if (bar16 % 4 === 0) { const d = Math.max(0, (t - ctx.currentTime) * 1000); setTimeout(() => { if (playing) emit('beat', bar16 === 0); }, d); }
  const section = Math.floor(i / 128) % 4;               // la boucle évolue : la batterie entre et sort
  if (i % 32 === 0) pad(chord.pad, t, BEAT * 8);
  if (bar16 === 0 || bar16 === 6 || (bar16 === 10 && Math.random() < 0.5)) bass(chord.bass, t);
  if (bar16 % 2 === 0 && Math.random() < 0.58) {
    const pool = chord.pad.map((m) => m + 12);
    pluck(pool[Math.floor(Math.random() * pool.length)], t, 0.6 + Math.random() * 0.4);
  }
  if (section > 0) {
    if (bar16 === 0 || bar16 === 8) kick(t);
    if (bar16 % 4 === 2) hat(t, 1, bar16 === 14);
    else if (bar16 % 2 === 1 && Math.random() < 0.3) hat(t, 0.5);
  }
  if (section >= 2 && (bar16 === 4 || bar16 === 12)) snare(t);
}

function tick() {
  while (nextTime < ctx.currentTime + 0.15) { schedule(step, nextTime); nextTime += S16; step++; }
}

export async function startMusic() {
  try {
    if (!ctx) build();
    await ctx.resume();
  } catch { return false; }
  if (playing) return true;
  playing = true;
  nextTime = ctx.currentTime + 0.1;
  clearInterval(timer); timer = setInterval(tick, 25);
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.8);   // fondu d'entrée
  return true;
}

export function stopMusic() {
  if (!ctx || !playing) return;
  playing = false;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.35);       // fondu de sortie
  setTimeout(() => { if (!playing) { clearInterval(timer); ctx.suspend(); } }, 1600);
}

export const isPlaying = () => playing;
export const BEAT_SECONDS = BEAT;

/** Mode tirage d'archive : son de cassette usée (aigus coupés + craquements). */
export function setArchive(on) {
  archive = on;
  if (!ctx) return;
  wear.frequency.setTargetAtTime(on ? 1500 : 20000, ctx.currentTime, 0.3);
  clearInterval(crackleTimer);
  if (on) crackleTimer = setInterval(() => {
    if (!playing || Math.random() > 0.35) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = noiseBuf; g.gain.setValueAtTime(0.05 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
    s.connect(g).connect(master); s.start(t, Math.random() * 0.4, 0.02);
  }, 70);
}

export async function setMusic(onOff) {
  state.music = onOff;
  savePrefs();
  if (onOff) await startMusic(); else stopMusic();
  emit('music', onOff);
}

/** Si la musique était activée lors de la visite précédente, elle reprend au premier geste (règle des navigateurs). */
export function resumeOnGesture() {
  if (!state.music) return;
  const go = () => { window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); if (state.music) startMusic().then(() => emit('music', true)); };
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
}

// Onglet caché : on met le contexte en pause pour ne pas consommer de processeur.
document.addEventListener('visibilitychange', () => {
  if (!ctx || !playing) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});
