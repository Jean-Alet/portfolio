// Zone D : nomenclature (la liste des pièces d'un plan) = les compétences.
// Sélectionner une pièce met en évidence, sur le plan, les projets qui l'utilisent. C'est un filtre par techno.

import { state, emit } from './store.js';
import { t, L } from './i18n.js';
import { $, $$, esc } from './util.js';
import { objects } from './plan.js';
import { flyTo } from './camera.js';
import * as sound from './sound.js';

export function skillsTable() {
  const { profile, projects } = state.data;
  const cat = new Map(profile.skills.map((s) => [s.name, s.cat]));
  const names = new Set([...profile.skills.map((s) => s.name), ...projects.flatMap((p) => p.stack)]);
  return [...names].map((name) => {
    const used = projects.filter((p) => p.stack.includes(name));
    return { name, cat: cat.get(name) || { fr: 'Autre', en: 'Other' }, used };
  }).sort((a, b) => b.used.length - a.used.length || a.name.localeCompare(b.name));
}

export function renderBom() {
  const rows = skillsTable();
  $('#z-bom').innerHTML = `
    <div class="bom-head">
      <h3 class="cond">${esc(t('bomTitle'))}</h3>
      <p class="hand mute">${esc(t('bomHint'))}</p>
      <button type="button" class="btn-line bom-clear" ${state.bom ? '' : 'hidden'}>${esc(t('bomClear'))}</button>
    </div>
    <div class="scroll">
      <table class="bom">
        <thead><tr><th scope="col">${esc(t('bomRep'))}</th><th scope="col">${esc(t('bomName'))}</th><th scope="col">${esc(t('bomCat'))}</th><th scope="col" class="num">${esc(t('bomQty'))}</th><th scope="col">${esc(t('usedIn'))}</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `<tr data-skill="${esc(r.name)}">
            <td class="mono">${String(i + 1).padStart(2, '0')}</td>
            <td>${r.used.length ? `<button type="button" class="bom-pick" data-skill="${esc(r.name)}" aria-pressed="${state.bom === r.name}">${esc(r.name)}</button>` : `<span class="bom-nopick">${esc(r.name)}</span>`}</td>
            <td class="mute">${esc(L(r.cat))}</td>
            <td class="num mono">${r.used.length || '—'}</td>
            <td class="small">${esc(r.used.map((p) => p.name).join(', '))}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  $('#z-bom').addEventListener('click', (e) => {
    const b = e.target.closest('.bom-pick');
    if (b) { selectSkill(state.bom === b.dataset.skill ? null : b.dataset.skill); return; }
    if (e.target.closest('.bom-clear')) selectSkill(null);
  });
  applyHighlight(false);
}

/** Sélection d'une compétence (aussi appelée depuis la palette Ctrl+K). */
export function selectSkill(name, { fly = true } = {}) {
  state.bom = name;
  $$('#z-bom .bom-pick').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skill === name)));
  $$('#z-bom tr[data-skill]').forEach((tr) => tr.classList.toggle('on', tr.dataset.skill === name));
  const clear = $('#z-bom .bom-clear'); if (clear) clear.hidden = !name;
  applyHighlight(fly);
  sound.click(1.1);
}

function applyHighlight(fly) {
  const name = state.bom;
  const hits = [];
  for (const p of state.data.projects) {
    const o = objects.get(p.id); if (!o) continue;
    const hit = !!name && p.stack.includes(name);
    o.el.classList.toggle('hl', hit);
    o.el.classList.toggle('faded', !!name && !hit);
    if (hit) hits.push(o);
  }
  emit('highlight', name);
  if (fly && hits.length) {
    const x = Math.min(...hits.map((o) => o.x)), y = Math.min(...hits.map((o) => o.y));
    const x2 = Math.max(...hits.map((o) => o.x + o.w)), y2 = Math.max(...hits.map((o) => o.y + o.h));
    flyTo({ x, y, w: x2 - x, h: y2 - y }, { pad: 90, maxScale: 1 });
  }
}
