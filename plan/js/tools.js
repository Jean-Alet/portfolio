// Outils de dessin : mètre (mesure entre deux points) et crayon (annotation libre).
// Tout est tracé dans un SVG aux coordonnées du monde : les traits suivent le zoom et le déplacement.

import { state, emit } from './store.js';
import { t } from './i18n.js';
import { $ } from './util.js';
import * as sound from './sound.js';

const NS = 'http://www.w3.org/2000/svg';
const mk = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };

/* ---------- Mesure ---------- */
export function startMeasure(p0) {
  clearMeasure();
  const ink = $('#ink');
  const g = mk('g', { id: 'measure', class: 'measure' });
  const line = mk('line', { x1: p0.x, y1: p0.y, x2: p0.x, y2: p0.y });
  const t0 = mk('circle', { cx: p0.x, cy: p0.y, r: 5 });
  const t1 = mk('circle', { cx: p0.x, cy: p0.y, r: 5 });
  const label = mk('text', { x: p0.x, y: p0.y });
  const note = mk('text', { x: p0.x, y: p0.y, class: 'note' });
  g.append(line, t0, t1, label, note);
  ink.append(g);
  return {
    move(p) {
      line.setAttribute('x2', p.x); line.setAttribute('y2', p.y);
      t1.setAttribute('cx', p.x); t1.setAttribute('cy', p.y);
      const d = Math.round(Math.hypot(p.x - p0.x, p.y - p0.y));
      const mx = (p0.x + p.x) / 2, my = (p0.y + p.y) / 2;
      label.setAttribute('x', mx + 10); label.setAttribute('y', my - 12);
      label.textContent = `${d} mm`;
      note.setAttribute('x', mx + 10); note.setAttribute('y', my + 14);
      const notes = t('measureNotes');
      // Une « traduction » amusante de la distance : tasse ≈ 80 mm, touche ≈ 19 mm, trombone ≈ 33 mm.
      const per = [80, 19, 33, 0][Math.floor(d / 150) % 4];
      note.textContent = d > 40 ? notes[Math.floor(d / 150) % 4].replace('{n}', per ? Math.max(1, Math.round(d / per)) : '') : '';
    },
    end() { sound.click(1.2); if (Number(label.textContent.split(' ')[0]) > 20) emit('achieve', 'measure'); }
  };
}
export function clearMeasure() { $('#measure')?.remove(); }

/* ---------- Crayon : trait jaune façon mine de graphite ----------
   Aucun motif répété : tout est tiré au hasard à chaque segment (longueur, épaisseur, opacité,
   et surtout le pointillé irrégulier qui crée les zones « effacées »). Un second passage décalé,
   avec son propre pointillé aléatoire, donne l'aspect croquis. Rien ne se répète, même sur un long dessin. */
const rand = (a, b) => a + Math.random() * (b - a);
const smooth = (pts) => {
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  if (pts.length > 1) { const l = pts[pts.length - 1]; d += ` L${l.x.toFixed(1)} ${l.y.toFixed(1)}`; }
  return d;
};

/** Pointillé irrégulier : longs traits pleins, petites coupures de taille variable (le grain du papier). */
function grain(density) {
  const parts = [];
  for (let i = 0; i < 24; i++) parts.push(rand(4, 60 * density).toFixed(1), rand(0.4, 3.5 / density).toFixed(1));
  return parts.join(' ');
}

export function startStroke(p0) {
  const g = mk('g', { class: 'sketch' });
  $('#ink').append(g);
  let seg = null;
  const newSeg = (from) => {
    const main = mk('path', {
      class: 'stroke', 'stroke-opacity': rand(0.5, 1).toFixed(2), 'stroke-width': rand(2.4, 4.6).toFixed(1),
      'stroke-dasharray': grain(rand(0.6, 1.4)), 'stroke-dashoffset': rand(0, 40).toFixed(1)
    });
    const ghost = mk('path', {
      class: 'stroke ghost', 'stroke-opacity': rand(0.18, 0.5).toFixed(2), 'stroke-width': rand(0.8, 2).toFixed(1),
      'stroke-dasharray': grain(rand(0.4, 1)), 'stroke-dashoffset': rand(0, 40).toFixed(1),
      transform: `translate(${rand(-2.5, 2.5).toFixed(1)} ${rand(-2.5, 2.5).toFixed(1)})`
    });
    g.append(ghost, main);
    // chaque segment dure un nombre de points différent : la « pression » ne change jamais au même rythme
    seg = { main, ghost, pts: from ? [from] : [], max: Math.round(rand(6, 24)) };
  };
  newSeg(null);
  seg.pts.push(p0);
  return {
    move(p) {
      const last = seg.pts[seg.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 2.5) return;
      const jit = rand(0.3, 1.1);                     // tremblement de la main, d'intensité variable
      const q = { x: p.x + rand(-jit, jit), y: p.y + rand(-jit, jit) };
      seg.pts.push(q);
      const d = smooth(seg.pts);
      seg.main.setAttribute('d', d); seg.ghost.setAttribute('d', d);
      if (seg.pts.length >= seg.max) newSeg(q);
      sound.scratch();
    },
    end() { emit('ink', null); if (g.querySelectorAll('path').length > 2 || seg.pts.length > 4) emit('achieve', 'pencil'); }
  };
}
export function clearInk() { $('#ink').querySelectorAll('.sketch, .stroke').forEach((p) => p.remove()); clearMeasure(); emit('ink', null); }

/* ---------- Choix d'outil et papier calque ---------- */
export function setTool(tool) {
  if (state.tool === tool) return;
  state.tool = tool;
  $('#app').dataset.tool = tool;
  if (tool !== 'measure') clearMeasure();
  emit('tool', tool);
}

export function setTracing(onOff) {
  state.tracing = onOff;
  $('#app').classList.toggle('tracing', onOff);
  emit('tracing', onOff);
}
