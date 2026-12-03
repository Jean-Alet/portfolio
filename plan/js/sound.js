// Sons synthétisés avec la Web Audio API : aucun fichier audio à charger.
// Désactivés par défaut ; le contexte audio n'est créé qu'après un clic (exigence des navigateurs).

import { state } from './store.js';

let ctx = null, noiseBuf = null, lastScratch = 0;

function ready() {
  if (!state.sound) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Une seconde de bruit blanc, réutilisée pour le crayon et le « whoosh ».
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

function noise(dur, freq, q, gain, type = 'bandpass') {
  const c = ready(); if (!c) return;
  const src = c.createBufferSource(); src.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); const t = c.currentTime;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t, Math.random() * 0.5, dur + 0.05);
  return { f, t };
}

/** Petit clic mécanique : objet posé, calage sur la grille. */
export function click(pitch = 1) {
  const c = ready(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = 'square'; o.frequency.setValueAtTime(1800 * pitch, t); o.frequency.exponentialRampToValueAtTime(600 * pitch, t + 0.03);
  g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.06);
}

/** Frottement de crayon, limité à un son toutes les 60 ms. */
export function scratch() {
  const now = performance.now(); if (now - lastScratch < 60) return; lastScratch = now;
  noise(0.07, 3200 + Math.random() * 1500, 2.5, 0.05);
}

/** Souffle pendant un déplacement de caméra. */
export function whoosh() {
  const n = noise(0.5, 400, 0.8, 0.05); if (!n) return;
  n.f.frequency.setValueAtTime(300, n.t); n.f.frequency.exponentialRampToValueAtTime(1400, n.t + 0.45);
}

/** Coup de tampon (bon de commande). */
export function stamp() { noise(0.15, 180, 0.7, 0.25, 'lowpass'); click(0.5); }
