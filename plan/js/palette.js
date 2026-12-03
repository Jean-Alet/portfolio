// Palette de commandes (Ctrl+K) : on tape un projet, une zone, une compétence ou une action,
// la vue glisse jusqu'à l'élément. Motif ARIA « combobox + listbox » pour rester utilisable au clavier et au lecteur d'écran.

import { state } from './store.js';
import { t, L } from './i18n.js';
import { $, esc, norm } from './util.js';
import { objects, areaRect, liveRect } from './plan.js';
import { flyTo } from './camera.js';
import { skillsTable, selectSkill } from './bom.js';
import { icon } from './icons.js';
import * as sound from './sound.js';

let items = [], filtered = [], active = 0, actions = null;

export function initPalette(acts) {
  actions = acts;
  const dlg = $('#palette');
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (dlg._return) dlg._return.focus({ preventScroll: true }); });
}

function build() {
  const { projects, profile } = state.data;
  const zone = (key, label) => ({ group: 'groupZones', label: t(label), kw: key + (key === 'game' ? ' jeu game puzzle reseau' : ''), run: () => goZone(key) });
  items = [
    ...projects.map((p) => ({ group: 'groupProjects', label: p.name, sub: L(p.pitch), kw: p.stack.join(' ') + ' ' + L(p.kind), run: () => goObject(p.id) })),
    zone('identity', 'zoneId'), zone('projects', 'zoneProjects'), zone('timeline', 'zoneTimeline'), zone('bom', 'zoneBom'), zone('contact', 'zoneContact'), ...(state.gameUnlocked ? [zone('game', 'zoneGame')] : []),
    ...skillsTable().filter((s) => s.used.length).map((s) => ({ group: 'groupSkills', label: `${t('filterBy')} ${s.name}`, sub: s.used.map((p) => p.name).join(', '), kw: s.name, run: () => { goZone('bom', false); selectSkill(s.name); } })),
    { group: 'groupActions', label: t('recruiter'), kw: 'recruteur recruiter cv simple', run: () => { location.hash = 'recruteur'; } },
    { group: 'groupActions', label: t('cv'), kw: 'pdf resume', run: () => window.open(profile.links.cv, '_blank', 'noopener') },
    { group: 'groupActions', label: t('langSwitchLabel'), kw: 'langue language english français', run: () => actions.setLang(state.lang === 'fr' ? 'en' : 'fr') },
    { group: 'groupActions', label: state.tidy ? t('untidy') : t('tidy'), kw: 'ranger tidy', run: () => actions.tidy() },
    { group: 'groupActions', label: t('fit'), kw: 'zoom fit tout', run: () => actions.fit() },
    { group: 'groupActions', label: t('tracing'), kw: 'calque tracing notes', run: () => actions.tracing() },
    { group: 'groupActions', label: t('measure'), kw: 'mesure measure regle', run: () => actions.tool('measure') },
    { group: 'groupActions', label: t('pencil'), kw: 'crayon pencil dessin', run: () => actions.tool('pencil') },
    { group: 'groupActions', label: t('sound'), kw: 'son sound audio', run: () => actions.sound() },
    { group: 'groupActions', label: t('print'), kw: 'imprimer print pdf', run: () => actions.print() }
  ];
}

function goZone(key, focus = true) {
  const z = areaRect(key);
  flyTo(z, { pad: 50, maxScale: 1 }).then(() => {
    if (!focus) return;
    const host = { identity: '.title-block', projects: '.obj.layer-projects', timeline: '#z-timeline', bom: '#z-bom', contact: '#z-contact', game: '#z-game .g-grid' }[key];
    const f = $(host)?.querySelector('button, a, input, [tabindex="0"]');
    f?.focus({ preventScroll: true });
  });
  sound.whoosh();
}

function goObject(id) {
  const o = objects.get(id);
  flyTo(liveRect(o), { pad: 120, maxScale: 1.15 }).then(() => {
    o.el.classList.remove('pulse'); void o.el.offsetWidth; o.el.classList.add('pulse');
    o.el.querySelector('.open-detail')?.focus({ preventScroll: true });
  });
  sound.whoosh();
}

export function openPalette() {
  const dlg = $('#palette');
  if (dlg.open) return;
  build();
  dlg._return = document.activeElement;
  dlg.innerHTML = `
    <div class="pal-box">
      <div class="pal-input">${icon('search')}
        <input type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off"
               placeholder="${esc(t('palettePlaceholder'))}" aria-label="${esc(t('search'))}">
        <kbd>Esc</kbd></div>
      <ul id="pal-list" role="listbox" aria-label="${esc(t('search'))}"></ul>
    </div>`;
  dlg.showModal();
  const input = dlg.querySelector('input');
  input.addEventListener('input', () => { active = 0; render(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, filtered.length - 1); render(input.value, true); }
    if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); render(input.value, true); }
    if (e.key === 'Enter') { e.preventDefault(); run(filtered[active]); }
  });
  dlg.querySelector('#pal-list').addEventListener('click', (e) => {
    const li = e.target.closest('[role="option"]'); if (li) run(filtered[Number(li.dataset.i)]);
  });
  active = 0; render('');
  input.focus();
}

function run(item) {
  if (!item) return;
  const dlg = $('#palette');
  dlg._return = null;            // on ne revient pas au bouton : la commande décide du focus
  dlg.close();
  item.run();
}

function render(q, keepScroll) {
  const tokens = norm(q).split(/\s+/).filter(Boolean);
  if (tokens[0] === 'sudo') {   // easter egg : « sudo rm -rf / »
    filtered = [{ group: 'groupActions', label: q.trim(), sub: t('sudoSub'), run: () => actions.sudo() }];
  } else filtered = items.filter((it) => { const hay = norm(`${it.label} ${it.sub || ''} ${it.kw || ''} ${t(it.group)}`); return tokens.every((tk) => hay.includes(tk)); });
  const ul = $('#pal-list'), input = $('#palette input');
  if (!filtered.length) { ul.innerHTML = `<li class="pal-empty" role="presentation">${esc(t('paletteEmpty'))}</li>`; input.removeAttribute('aria-activedescendant'); return; }
  let html = '', last = null;
  filtered.forEach((it, i) => {
    if (it.group !== last) { html += `<li class="pal-group" role="presentation">${esc(t(it.group))}</li>`; last = it.group; }
    html += `<li role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === active}"><span>${esc(it.label)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</li>`;
  });
  ul.innerHTML = html;
  input.setAttribute('aria-activedescendant', 'pal-' + active);
  const cur = ul.querySelector(`#pal-${active}`);
  if (cur && keepScroll) cur.scrollIntoView({ block: 'nearest' });
}
