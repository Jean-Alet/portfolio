// Zone C : parcours piloté par un engrenage, et révisions du cartouche.
// Tourner l'engrenage (glisser, molette, flèches) change de « révision » : la frise avance et le plan
// n'affiche que les projets qui existaient à cette époque.

import { state, emit } from './store.js';
import { t, L } from './i18n.js';
import { $, $$, esc, monthNum, reducedMotion } from './util.js';
import { objects } from './plan.js';
import * as sound from './sound.js';

const STEP_DEG = 90;
let drag = null, extra = 0;   // rotation en cours de glissement (degrés)

export function defaultRevision() {
  const tl = state.data.profile.timeline;
  let i = tl.length - 1;
  while (i > 0 && tl[i].planned) i--;
  return i;
}

export function renderTimeline() {
  const tl = state.data.profile.timeline;
  $('#z-timeline').innerHTML = `
    <div class="tl-head">
      <h3 class="cond tl-title">${esc(t('timelineTitle'))}</h3>
      <p class="hand mute">${esc(t('gearHint'))}</p>
    </div>
    <div class="tl-main">
      <div class="gears">
        <svg class="gear" width="300" height="230" viewBox="0 0 300 230" role="slider" tabindex="0"
             aria-label="${esc(t('gearLabel'))}" aria-valuemin="0" aria-valuemax="${tl.length - 1}">
          <g class="g-big"><g class="g-spin"><circle cx="100" cy="115" r="70" class="teeth" stroke-dasharray="10.996 10.996"/><circle cx="100" cy="115" r="52" class="rim"/><circle cx="100" cy="115" r="12" class="rim"/>
            <path d="M100 63v104M48 115h104" class="spoke"/><path d="M63 78l74 74M137 78l-74 74" class="spoke thin"/></g></g>
          <g class="g-small"><g class="g-spin rev"><circle cx="208.5" cy="115" r="46" class="g-hit"/><circle cx="208.5" cy="115" r="38.5" class="teeth y" stroke-dasharray="10.996 10.996"/><circle cx="208.5" cy="115" r="24" class="rim y"/><circle cx="208.5" cy="115" r="7" class="rim y"/></g></g>
          <text x="100" y="121" class="gear-rev" text-anchor="middle"></text>
        </svg>
        <div class="gear-btns">
          <button type="button" class="btn-line" data-rev="-1">← ${esc(t('prevRev'))}</button>
          <button type="button" class="btn-line" data-rev="1">${esc(t('nextRev'))} →</button>
        </div>
      </div>
      <ol class="track" style="--n:${tl.length}">
        ${tl.map((s, i) => `<li class="tl-step${s.planned ? ' planned' : ''}" data-i="${i}">
            <button type="button" class="tl-node" data-goto="${i}" aria-label="${esc(t('revision'))} ${s.rev} — ${esc(L(s.title))}"><span>${s.rev}</span></button>
            <span class="tl-date mono">${esc(s.from.replace('-', '/'))}</span>
            <span class="tl-name">${esc(L(s.title))}</span>
          </li>`).join('')}
      </ol>
    </div>
    <div class="tl-card" aria-live="polite"></div>`;

  bindGear();
  $('#z-timeline').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rev], [data-goto]'); if (!b) return;
    if (b.dataset.rev) setRevision(state.revision + Number(b.dataset.rev));
    else setRevision(Number(b.dataset.goto));
  });
  update(false);
}

export function renderCartouche() {
  const p = state.data.profile, tl = p.timeline;
  $('#cartouche').innerHTML = `
    <div class="ct-title cond">Portfolio — ${esc(p.name)}<span class="caret">_</span></div>
    <div class="ct-cell"><span class="mute">${esc(t('drawnBy'))}</span>${esc(p.name)}</div>
    <div class="ct-cell"><span class="mute">${esc(t('place'))}</span>${esc(p.location)}</div>
    <div class="ct-cell"><span class="mute">${esc(t('contact'))}</span><a href="#contact" data-fly="contact">${esc(p.email)}</a></div>
    <div class="ct-cell"><span class="mute">${esc(t('links'))}</span><a href="${esc(p.links.github)}" target="_blank" rel="noopener">GitHub</a> · <a href="${esc(p.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></div>
    <div class="ct-cell ct-visa"></div>
    <span class="approved-stamp cond" aria-hidden="true"></span>
    <div class="ct-revs" role="group" aria-label="${esc(t('revisions'))}"><span class="mute">${esc(t('revisions'))}</span>
      ${tl.map((s, i) => `<button type="button" class="ct-rev" data-goto="${i}" title="${esc(L(s.title))}">${s.rev}</button>`).join('')}
    </div>`;
  $('#cartouche').addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) setRevision(Number(b.dataset.goto)); });
  update(false);
}

export function setRevision(i) {
  const n = state.data.profile.timeline.length;
  const next = Math.max(0, Math.min(n - 1, i));
  if (next === state.revision) { update(true); return; }
  state.revision = next;
  sound.click(0.9);
  update(true);
  emit('revision', next);
}

function update(animate) {
  const tl = state.data.profile.timeline, r = state.revision, step = tl[r];
  const g = $('#z-timeline .gear');
  if (g) {
    const deg = r * STEP_DEG + extra;
    g.classList.toggle('turning', animate && !drag && !reducedMotion());
    g.style.setProperty('--rot', deg + 'deg');
    g.style.setProperty('--rot2', (-deg * 20 / 11) + 'deg');
    g.setAttribute('aria-valuenow', r);
    g.setAttribute('aria-valuetext', `${t('revision')} ${step.rev} — ${L(step.title)}, ${step.place}`);
    g.querySelector('.gear-rev').textContent = step.rev;
    $$('#z-timeline .tl-step').forEach((li, i) => { li.classList.toggle('drawn', i <= r); li.classList.toggle('current', i === r); });
    $('#z-timeline .track').style.setProperty('--progress', tl.length > 1 ? r / (tl.length - 1) : 1);
    $('#z-timeline .tl-card').innerHTML = `
      <p class="mono yellow small">${esc(t('revision'))} ${step.rev} · ${esc(step.from.replace('-', '/'))}${step.planned ? ' · ' + esc(t('planned')) : ''}</p>
      <h4 class="cond">${esc(L(step.title))}</h4>
      <p class="tl-place">${esc(step.place)}</p>
      <p>${esc(L(step.desc))}</p>`;
    $$('#z-timeline [data-rev]').forEach((b) => { b.disabled = (b.dataset.rev === '-1' && r === 0) || (b.dataset.rev === '1' && r === tl.length - 1); });
  }
  $$('#cartouche .ct-rev').forEach((b, i) => b.setAttribute('aria-pressed', String(i === r)));

  // Projets « pas encore dessinés » à cette révision : date ≥ début de la révision suivante.
  const cutoff = tl[r + 1] ? monthNum(tl[r + 1].from) : Infinity;
  for (const p of state.data.projects) {
    const o = objects.get(p.id);
    if (o) o.el.classList.toggle('future', monthNum(p.date) >= cutoff);
  }
}

function bindGear() {
  const g = $('#z-timeline .gear');
  const center = () => { const r = g.getBoundingClientRect(); return { x: r.left + r.width * (100 / 300), y: r.top + r.height / 2 }; };
  const ang = (e, c) => Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI;

  g.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const c = center();
    drag = { c, a: ang(e, c) };
    g.setPointerCapture(e.pointerId);
    g.classList.add('grab');
  });
  g.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const a = ang(e, drag.c);
    let d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    drag.a = a; extra += d;
    // Un cran de 90° franchi à moitié = révision suivante / précédente.
    if (extra > STEP_DEG / 2 && state.revision < state.data.profile.timeline.length - 1) { extra -= STEP_DEG; setRevision(state.revision + 1); }
    else if (extra < -STEP_DEG / 2 && state.revision > 0) { extra += STEP_DEG; setRevision(state.revision - 1); }
    extra = Math.max(-STEP_DEG / 2, Math.min(STEP_DEG / 2, extra));
    update(false);
  });
  const end = () => { if (!drag) return; drag = null; extra = 0; g.classList.remove('grab'); update(true); };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', end);
  let wheelAt = 0;
  g.addEventListener('wheel', (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = performance.now();
    if (Math.abs(e.deltaY) > 4 && now - wheelAt > 350) { wheelAt = now; setRevision(state.revision + (e.deltaY > 0 ? 1 : -1)); }
  }, { passive: false });
  g.addEventListener('keydown', (e) => {
    const n = state.data.profile.timeline.length;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (k) { e.preventDefault(); setRevision(state.revision + k); }
    if (e.key === 'Home') { e.preventDefault(); setRevision(0); }
    if (e.key === 'End') { e.preventDefault(); setRevision(n - 1); }
  });
}

