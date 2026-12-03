// Caméra du plan : déplacement (pan) et zoom, comme dans un logiciel de DAO.
// Convention : écran = monde × s + (x, y). Le monde est un seul élément transformé en CSS (rapide, net au zoom).

import { emit } from './store.js';
import { clamp, easeInOut, reducedMotion } from './util.js';

export const cam = { x: 0, y: 0, s: 1 };
export const MIN_S = 0.18, MAX_S = 2.5;
let viewport, world, anim = null;

export function initCamera(vp, w) { viewport = vp; world = w; apply(); }

export const vpSize = () => ({ w: viewport.clientWidth, h: viewport.clientHeight });

export function apply() {
  world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`;
  // La grille est dessinée par le fond du viewport : on la cale sur la caméra pour qu'elle suive le monde.
  const a = 100 * cam.s, b = 20 * cam.s;
  viewport.style.backgroundSize = `${a}px ${a}px, ${a}px ${a}px, ${b}px ${b}px, ${b}px ${b}px`;
  const p = `${cam.x}px ${cam.y}px`;
  viewport.style.backgroundPosition = `${p}, ${p}, ${p}, ${p}`;
  emit('camera', cam);
}

/** Coordonnées écran (relatives au viewport) → monde. */
export function toWorld(sx, sy) { return { x: (sx - cam.x) / cam.s, y: (sy - cam.y) / cam.s }; }
/** Position d'un évènement pointeur dans le viewport. */
export function local(e) { const r = viewport.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

export function stop() { if (anim) { cancelAnimationFrame(anim); anim = null; } }

export function panBy(dx, dy) { stop(); cam.x += dx; cam.y += dy; apply(); }

/** Zoom en gardant fixe le point (sx, sy) sous le curseur. */
export function zoomAt(sx, sy, factor) {
  stop();
  const ns = clamp(cam.s * factor, MIN_S, MAX_S);
  const k = ns / cam.s;
  cam.x = sx - (sx - cam.x) * k;
  cam.y = sy - (sy - cam.y) * k;
  cam.s = ns;
  apply();
}

export function zoomCenter(factor) { const { w, h } = vpSize(); zoomAt(w / 2, h / 2, factor); }

/** Cadre un rectangle du monde. Animation douce (interpolation du zoom en échelle logarithmique). */
/** Zone de l'écran réellement libre : la palette d'outils (gauche), le cartouche-menu (haut) et l'échelle (bas) la réduisent. */
export function freeArea() {
  const { w, h } = vpSize();
  const m = w < 760 ? { l: 0, t: 60, r: 0, b: 60 } : { l: 20, t: 60, r: 20, b: 60 };
  return { x: m.l, y: m.t, w: w - m.l - m.r, h: h - m.t - m.b };
}

export function flyTo(rect, { pad = 60, maxScale = 1.1, duration = 750 } = {}) {
  stop();
  const { w, h } = vpSize();
  const A = freeArea();
  const s = clamp(Math.min((A.w - pad * 2) / rect.w, (A.h - pad * 2) / rect.h, maxScale), MIN_S, MAX_S);
  const tx = A.x + A.w / 2 - (rect.x + rect.w / 2) * s;
  const ty = A.y + A.h / 2 - (rect.y + rect.h / 2) * s;
  emit('flight', null);
  if (reducedMotion() || duration === 0) { Object.assign(cam, { x: tx, y: ty, s }); apply(); return Promise.resolve(); }

  const from = { ...cam }, t0 = performance.now();
  // Pour un trajet naturel : on interpole le point du monde au centre de l'écran, pas la translation brute.
  const ax = A.x + A.w / 2, ay = A.y + A.h / 2;   // le centre visé est celui de la zone libre
  const c0 = { x: (ax - from.x) / from.s, y: (ay - from.y) / from.s };
  const c1 = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  return new Promise((resolve) => {
    const step = (now) => {
      const k = easeInOut(Math.min(1, (now - t0) / duration));
      // léger « recul » au milieu du trajet quand on va loin, comme une caméra qui prend de la hauteur
      const dist = Math.hypot(c1.x - c0.x, c1.y - c0.y);
      const dip = Math.min(0.35, dist / 6000) * Math.sin(Math.PI * k);
      const sc = Math.exp(Math.log(from.s) + (Math.log(s) - Math.log(from.s)) * k) * (1 - dip);
      const cx = c0.x + (c1.x - c0.x) * k, cy = c0.y + (c1.y - c0.y) * k;
      cam.s = sc; cam.x = ax - cx * sc; cam.y = ay - cy * sc;
      apply();
      if (k < 1) anim = requestAnimationFrame(step); else { anim = null; resolve(); }
    };
    anim = requestAnimationFrame(step);
  });
}

/** Étiquette d'échelle « 1:2 » / « 2:1 », comme dans un cartouche. */
export function scaleLabel() {
  const s = cam.s;
  return s < 1 ? `1:${(1 / s).toFixed(1).replace('.0', '')}` : `${s.toFixed(1).replace('.0', '')}:1`;
}
