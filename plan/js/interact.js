// Interactions pointeur sur le plan : déplacer la vue, zoomer, déplacer/lancer les objets,
// aimantation, fantôme de déplacement, coup de compas, réticule. Souris, stylet et tactile (pincer pour zoomer).

import { state, emit, on } from './store.js';
import { cam, toWorld, local, panBy, zoomAt, zoomCenter, flyTo, stop as stopCam } from './camera.js';
import { objects, place, getLayout, liveRect } from './plan.js';
import { clamp, reducedMotion, $ } from './util.js';
import { t } from './i18n.js';
import * as sound from './sound.js';
import { startMeasure, startStroke } from './tools.js';

let vp, topZ = 50, spaceHeld = false;
const pointers = new Map();   // pointeurs actifs (pour le pincement à deux doigts)
let gesture = null;            // { type: 'pan' | 'drag' | 'pinch' | 'tool', ... }
const flying = new Map();      // objets lancés : id → { vx, vy }
let loopOn = false;

export function initInteract(viewport) {
  vp = viewport;
  vp.addEventListener('pointerdown', onDown);
  vp.addEventListener('pointermove', onMove);
  vp.addEventListener('pointerup', onUp);
  vp.addEventListener('pointercancel', onUp);
  vp.addEventListener('pointerleave', () => crosshair(null));
  vp.addEventListener('wheel', onWheel, { passive: false });
  vp.addEventListener('keydown', onKey);
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !typing(e)) { if (!spaceHeld) { spaceHeld = true; vp.classList.add('space'); } if (e.target === vp || vp.contains(e.target)) e.preventDefault(); } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') { spaceHeld = false; vp.classList.remove('space'); } });

  // Navigation au clavier : quand un élément du plan reçoit le focus, la caméra va le chercher.
  vp.addEventListener('focusin', (e) => {
    if (e.target === vp || !e.target.matches(':focus-visible')) return;
    const host = e.target.closest('.obj, .zone-body, .cartouche, .title-block');
    if (host) ensureVisible(rectOf(host));
  });
}

const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;

/** Rectangle monde d'un élément du plan (positionné en left/top dans le monde). */
export function rectOf(el) {
  const o = el.dataset.id && objects.get(el.dataset.id);
  if (o) return liveRect(o);
  return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
}

function ensureVisible(r) {
  const s = cam.s, W = vp.clientWidth, H = vp.clientHeight;
  const sx = r.x * s + cam.x, sy = r.y * s + cam.y;
  const inside = sx >= 0 && sy >= 0 && sx + r.w * s <= W && sy + r.h * s <= H && s >= 0.55;
  if (!inside) flyTo(r, { pad: 80, maxScale: 1 });
}

/* ---------------- pointeur ---------------- */

function onDown(e) {
  if (e.button === 2) return;
  stopCam();
  pointers.set(e.pointerId, local(e));

  // Deux doigts : pincer pour zoomer (on abandonne le geste en cours).
  if (pointers.size === 2) {
    endGesture(true);
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    return;
  }
  if (pointers.size > 2) return;

  const p = local(e);
  const panMode = e.button === 1 || spaceHeld || state.tool === 'hand';
  if (panMode) return beginPan(e, p, false);

  if (state.tool === 'measure') { gesture = { type: 'tool', h: startMeasure(toWorld(p.x, p.y)) }; return capture(e); }
  if (state.tool === 'pencil') { gesture = { type: 'tool', h: startStroke(toWorld(p.x, p.y)) }; return capture(e); }

  // Outil sélection : les contrôles (liens, boutons, champs) gardent leur comportement normal.
  if (e.target.closest('a, button, input, select, textarea, label, [data-nodrag], .gear')) return;
  const objEl = e.target.closest('.obj');
  if (objEl) return beginDrag(e, p, objEl);
  if (e.target.closest('.zone-body, .cartouche, dialog')) return beginPan(e, p, false);
  beginPan(e, p, true);   // fond du plan : glisser = déplacer la vue, simple clic = compas
}

function capture(e) { try { vp.setPointerCapture(e.pointerId); } catch { /* ignoré */ } }

function beginPan(e, p, compass) {
  gesture = { type: 'pan', last: p, start: p, moved: false, compass };
  vp.classList.add('panning');
  capture(e);
}

function beginDrag(e, p, el) {
  const id = el.dataset.id, o = objects.get(id);
  flying.delete(id); gv.delete(id);
  const w = toWorld(p.x, p.y);
  o.el.style.zIndex = ++topZ;
  o.el.classList.remove('settle');
  o.el.classList.add('dragging');
  o.el.style.setProperty('--tilt', '0deg');
  gesture = { type: 'drag', id, o, off: { x: w.x - o.x, y: w.y - o.y }, origin: { x: o.x, y: o.y }, last: { ...w, t: performance.now() }, v: { x: 0, y: 0 } };
  capture(e);
}

function onMove(e) {
  const p = local(e);
  if (e.pointerType === 'mouse') crosshair(p);
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, p);
  if (!gesture) return;

  if (gesture.type === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    panBy(m.x - gesture.m.x, m.y - gesture.m.y);
    zoomAt(m.x, m.y, d / gesture.d);
    gesture.d = d; gesture.m = m;
    return;
  }
  if (gesture.type === 'pan') {
    if (Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 4) gesture.moved = true;
    panBy(p.x - gesture.last.x, p.y - gesture.last.y);
    gesture.last = p;
    return;
  }
  if (gesture.type === 'tool') { gesture.h.move(toWorld(p.x, p.y)); return; }
  if (gesture.type === 'drag') dragMove(p);
}

function onUp(e) {
  pointers.delete(e.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch') { if (pointers.size < 2) gesture = null; return; }
  endGesture(false, e);
}

function endGesture(cancel, e) {
  const g = gesture; gesture = null;
  vp.classList.remove('panning');
  if (!g) return;
  if (g.type === 'pan' && !cancel && !g.moved && g.compass && e) compass(local(e));
  if (g.type === 'tool') g.h.end();
  if (g.type === 'drag') dragEnd(g, cancel);
}

function onWheel(e) {
  if (e.target.closest('dialog')) return;
  e.preventDefault();
  stopCam();
  const p = local(e);
  if (e.shiftKey) { panBy(-e.deltaY, 0); return; }
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  zoomAt(p.x, p.y, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
}

function onKey(e) {
  if (e.target !== vp) return;   // les touches fléchées des contrôles internes gardent leur rôle
  const step = 80;
  const k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
  if (k) { e.preventDefault(); panBy(k[0], k[1]); return; }
  if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomCenter(1.2); }
  if (e.key === '-') { e.preventDefault(); zoomCenter(1 / 1.2); }
}

/* ---------------- glisser, aimanter, lancer ---------------- */

function dragMove(p) {
  const g = gesture, o = g.o, w = toWorld(p.x, p.y), now = performance.now();
  const dt = Math.max(now - g.last.t, 1);
  g.v = { x: (w.x - g.last.x) / dt * 16, y: (w.y - g.last.y) / dt * 16 };   // vitesse en unités monde par image
  g.last = { ...w, t: now };

  let nx = w.x - g.off.x, ny = w.y - g.off.y;
  const m = magnet(g.id, nx, ny, o.w, o.h);
  o.x = m.x; o.y = m.y;
  place(o);
  // Inclinaison selon la vitesse ; plus l'objet est large, moins il s'incline (une grande feuille reste lisible).
  o.el.style.setProperty('--tilt', (reducedMotion() ? 0 : clamp(g.v.x * 0.9, -14, 14) * Math.min(1, 320 / o.w)) + 'deg');
  drawGhost(g);
  emit('dragrect', { x: o.x, y: o.y, w: o.w, h: o.h });
}

function dragEnd(g, cancel) {
  const o = g.o;
  o.el.classList.remove('dragging');
  clearGhost();
  emit('dragrect', null);
  $('#guides').innerHTML = '';
  const stale = performance.now() - g.last.t > 90;
  const v = stale || cancel ? { x: 0, y: 0 } : g.v;
  const thrown = Math.hypot(v.x, v.y) > 2.5;
  if (thrown) emit('achieve', 'throw');
  if (state.gravity) {                       // en mode gravité, l'objet lâché retombe (feuilles comprises)
    gv.set(g.id, { vx: clamp(v.x, -40, 40), vy: clamp(v.y, -40, 40) });
  } else if (!reducedMotion() && thrown) {
    flying.set(g.id, { vx: clamp(v.x, -70, 70), vy: clamp(v.y, -70, 70) });
    o.el.classList.add('flying');
    startLoop();
  } else settle(g.id);
  emit('objects', null);
}

/** Calage sur la grille de 20 avec un petit rebond (transition CSS sur left/top). */
function settle(id) {
  const o = objects.get(id);
  o.el.classList.remove('flying');
  o.el.classList.add('settle');
  // Calage sur la grille, et retour dans la feuille si l'objet a été lâché (même sans élan) hors du plan.
  const W = getLayout().world, r = liveRect(o);
  o.x = Math.max(20, Math.min(W.w - r.w - 20, Math.round(o.x / 20) * 20));
  o.y = Math.max(20, Math.min(W.h - r.h - 20, Math.round(o.y / 20) * 20));
  o.el.style.setProperty('--tilt', '0deg');
  place(o);
  sound.click();
  emit('objects', null);
}

/** Inertie : l'objet lancé glisse, ralentit, rebondit sur les bords du plan, puis se cale. */
function startLoop() {
  if (loopOn) return; loopOn = true;
  const W = getLayout().world;
  const tick = () => {
    for (const [id, v] of flying) {
      const o = objects.get(id);
      o.x += v.vx; o.y += v.vy; v.vx *= 0.94; v.vy *= 0.94;
      if (!o.panel) o.r = clamp(o.r + v.vx * 0.1, -14, 14);   // les feuilles larges ne tournent pas en vol
      if (o.x < 20) { o.x = 20; v.vx = -v.vx * 0.6; sound.click(1.3); }
      if (o.y < 20) { o.y = 20; v.vy = -v.vy * 0.6; sound.click(1.3); }
      if (o.x > W.w - o.w - 20) { o.x = W.w - o.w - 20; v.vx = -v.vx * 0.6; sound.click(1.3); }
      if (o.y > W.h - o.h - 20) { o.y = W.h - o.h - 20; v.vy = -v.vy * 0.6; sound.click(1.3); }
      place(o);
      if (Math.hypot(v.vx, v.vy) < 0.4) { flying.delete(id); settle(id); }
    }
    emit('objects', null);
    if (flying.size) requestAnimationFrame(tick); else loopOn = false;
  };
  requestAnimationFrame(tick);
}

/** Aimantation : si un bord ou un centre passe près de celui d'un autre objet, on aligne et on trace un repère. */
function magnet(id, x, y, w, h) {
  const th = 10 / cam.s;
  let best = { dx: th, dy: th, gx: null, gy: null };
  const me = { xs: [x, x + w / 2, x + w], ys: [y, y + h / 2, y + h] };
  for (const [oid, o] of objects) {
    if (oid === id || !o.el.offsetParent) continue;   // objets masqués par un calque : ignorés
    const xs = [o.x, o.x + o.w / 2, o.x + o.w], ys = [o.y, o.y + o.h / 2, o.y + o.h];
    me.xs.forEach((a, i) => xs.forEach((b) => { const d = Math.abs(a - b); if (d < best.dx) best = { ...best, dx: d, sx: b - a, gx: { x: b, y1: Math.min(y, o.y), y2: Math.max(y + h, o.y + o.h) } }; }));
    me.ys.forEach((a, i) => ys.forEach((b) => { const d = Math.abs(a - b); if (d < best.dy) best = { ...best, dy: d, sy: b - a, gy: { y: b, x1: Math.min(x, o.x), x2: Math.max(x + w, o.x + o.w) } }; }));
  }
  const g = $('#guides'); let html = '';
  if (best.gx) { x += best.sx; html += `<i class="guide v" style="left:${best.gx.x}px;top:${best.gx.y1}px;height:${best.gx.y2 - best.gx.y1}px"></i>`; }
  if (best.gy) { y += best.sy; html += `<i class="guide h" style="top:${best.gy.y}px;left:${best.gy.x1}px;width:${best.gy.x2 - best.gy.x1}px"></i>`; }
  g.innerHTML = html;
  return { x, y };
}

/** Fantôme de la position d'origine + vecteur de déplacement, comme la commande DÉPLACER d'un logiciel de DAO. */
function drawGhost(g) {
  const o = g.o, el = $('#ghost');
  const dx = Math.round(o.x - g.origin.x), dy = Math.round(o.y - g.origin.y);
  if (Math.abs(dx) + Math.abs(dy) < 8) { el.innerHTML = ''; return; }
  const x1 = g.origin.x + o.w / 2, y1 = g.origin.y + o.h / 2, x2 = o.x + o.w / 2, y2 = o.y + o.h / 2;
  const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
  const sg = (n) => (n >= 0 ? '+' : '') + n;
  el.innerHTML = `<i class="ghost-box" style="left:${g.origin.x}px;top:${g.origin.y}px;width:${o.w}px;height:${o.h}px"></i>
    <i class="ghost-line" style="left:${x1}px;top:${y1}px;width:${L}px;transform:rotate(${a}rad)"></i>
    <span class="ghost-label" style="left:${(x1 + x2) / 2 + 12}px;top:${(y1 + y2) / 2 - 14}px">${t('move')} Δx ${sg(dx)} Δy ${sg(dy)}</span>`;
}
function clearGhost() { $('#ghost').innerHTML = ''; }

/** Rangement : tous les objets glissent vers une grille propre (ou reviennent au désordre). */
export function setTidy(tidy) {
  if (state.gravity) setGravity(false);
  state.tidy = tidy;
  flying.clear();
  let i = 0;
  for (const o of objects.values()) {
    const target = tidy ? o.tidy : o.home;
    o.el.classList.add('settle');
    o.el.style.transitionDelay = reducedMotion() ? '0s' : (i++ * 0.04) + 's';
    Object.assign(o, target);
    place(o);
    setTimeout(() => { o.el.style.transitionDelay = ''; }, 900);
  }
  sound.click(0.8);
  emit('objects', null);
  emit('tidy', tidy);
}

/* ---------------- compas et réticule ---------------- */

function compass(p) {
  if (reducedMotion()) return;
  const w = toWorld(p.x, p.y);
  const el = document.createElement('div');
  el.className = 'ripple';
  el.style.left = (w.x - 75) + 'px'; el.style.top = (w.y - 75) + 'px';
  el.innerHTML = `<svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" pathLength="1"></circle><path d="M69 75h12M75 69v12"></path><path class="rad" d="M75 75L120 30"></path></svg><span>R 64</span>`;
  $('#ripples').appendChild(el);
  sound.click(0.7);
  setTimeout(() => el.remove(), 1200);
}

let chTarget = null, chPos = null, chRaf = null;
function crosshair(p) {
  const ch = $('#crosshair');
  if (!p || state.tool === 'hand') { ch.classList.remove('on'); chTarget = null; emit('cursor', null); return; }
  ch.classList.add('on');
  chTarget = p;
  if (!chPos || reducedMotion()) chPos = { ...p };
  if (!chRaf) chRaf = requestAnimationFrame(chStep);
}
function chStep() {
  chRaf = null;
  if (!chTarget) return;
  chPos.x += (chTarget.x - chPos.x) * 0.35; chPos.y += (chTarget.y - chPos.y) * 0.35;
  const ch = $('#crosshair'), w = toWorld(chPos.x, chPos.y);
  ch.style.setProperty('--cx', chPos.x + 'px'); ch.style.setProperty('--cy', chPos.y + 'px');
  emit('cursor', { x: chPos.x, y: chPos.y });
  ch.querySelector('.ch-label').textContent = `X ${String(Math.max(0, Math.round(w.x))).padStart(4, '0')} · Y ${String(Math.max(0, Math.round(w.y))).padStart(4, '0')}`;
  if (Math.abs(chTarget.x - chPos.x) > 0.3 || Math.abs(chTarget.y - chPos.y) > 0.3) chRaf = requestAnimationFrame(chStep);
}

on('tool', () => crosshair(null));

/* ---------------- gravité ----------------
   Tous les petits objets tombent vers le bas de la feuille, rebondissent et s'empilent les uns sur les autres
   (collision par rectangles). Les grandes feuilles (nomenclature, contact, jeu) ne tombent pas : elles servent d'étagères. */
const gv = new Map();   // id → vitesse
let gLoop = false;

export function setGravity(on) {
  if (on && reducedMotion()) { emit('gravity', false); return false; }
  state.gravity = on;
  gv.clear();
  if (on) {
    for (const [id, o] of objects) {
      if (!o.el.offsetParent) continue;   // tout tombe, nomenclature, bon de commande et routage compris
      flying.delete(id);
      o.el.classList.remove('settle', 'flying');
      gv.set(id, { vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 6 });   // petite secousse au départ
    }
    if (!gLoop) { gLoop = true; requestAnimationFrame(gravTick); }
  }
  emit('gravity', on);
  return on;
}

/** Impulsion aléatoire sur tous les objets (utilisé par l'easter egg « sudo »). */
export function shakeAll(force = 25) {
  for (const v of gv.values()) { v.vx += (Math.random() - 0.5) * force; v.vy -= Math.random() * force; }
}

function gravTick() {
  if (!state.gravity) { gLoop = false; return; }
  const W = getLayout().world;
  const L = getLayout();
  // Le cartouche est fixe : il sert aussi de sol, pour que les grandes feuilles ne passent pas dessous.
  const solids = [...objects.values()].filter((o) => o.el.offsetParent).concat(L.cartouche ? [L.cartouche] : []);
  // Les objets les plus bas d'abord : ceux du dessus se posent ensuite sur une pile déjà à jour.
  const order = [...gv.keys()].sort((a, b) => { const A = objects.get(a), B = objects.get(b); return (B ? B.y + B.h : 0) - (A ? A.y + A.h : 0); });
  for (const id of order) {
    const v = gv.get(id), o = objects.get(id);
    if (!o || !o.el.offsetParent) continue;
    v.vy = Math.min(v.vy + 0.9, 40); v.vx *= 0.985;
    const prevBottom = o.y + o.h;
    o.x += v.vx; o.y += v.vy;
    if (o.x < 20) { o.x = 20; v.vx = -v.vx * 0.5; }
    if (o.x > W.w - o.w - 20) { o.x = W.w - o.w - 20; v.vx = -v.vx * 0.5; }
    if (o.y < 20) { o.y = 20; v.vy = 0; }
    // Sol : le bas de la feuille, ou le dessus d'un objet situé juste en dessous.
    let floor = W.h - 20;
    if (v.vy >= 0) for (const b of solids) {
      if (b === o || o.x + o.w <= b.x + 6 || o.x >= b.x + b.w - 6) continue;
      // Marge de tolérance : l'objet du dessous peut lui-même rebondir, il ne faut pas « passer à travers ».
      if (prevBottom <= b.y + 24 && b.y < floor) floor = b.y;
    }
    if (o.y + o.h > floor) {
      o.y = floor - o.h;
      if (v.vy > 4) { v.vy = -v.vy * 0.32; sound.click(1.5); } else v.vy = 0;
      v.vx *= 0.82;
    }
    place(o);
  }
  emit('objects', null);
  requestAnimationFrame(gravTick);
}
