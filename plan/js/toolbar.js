// Navigation façon table à dessin (remplace une barre d'outils classique) :
//  - cartouche-menu en haut à droite (identité, langue, vue recruteur, CV) ;
//  - palette d'outils flottante à gauche (outils, calques, recherche, musique, bruitages, rangement, aide) ;
//  - échelle graphique en bas à gauche pour le zoom ;
//  - carte d'aide avec les raccourcis clavier.

import { state, emit, on, savePrefs } from './store.js';
import { t } from './i18n.js';
import { $, $$, esc, reducedMotion } from './util.js';
import { icon } from './icons.js';
import { cam, zoomCenter, flyTo, scaleLabel } from './camera.js';
import { setTool, setTracing, clearInk } from './tools.js';
import { setTidy, setGravity } from './interact.js';
import { getLayout } from './plan.js';
import { homeRect } from './layout.js';
import * as sound from './sound.js';

const LAYERS = [
  ['projects', 'layerProjects'], ['identity', 'layerIdentity'], ['timeline', 'layerTimeline'], ['bom', 'layerBom'],
  ['contact', 'layerContact'], ['game', 'layerGame'], ['notes', 'layerNotes'], ['dims', 'layerDims'], ['grid', 'layerGrid']
];

/* ---------------- rendu ---------------- */

export function renderToolbar() {
  renderTitleblock();
  renderDock();
  renderLayers();
  renderStatus();
  renderHelp();
}

function renderTitleblock() {
  const p = state.data.profile;
  // Cartouche compact : une seule ligne de cases, légendes en infobulle pour gagner de la place.
  $('#titleblock').innerHTML = `
    <button type="button" class="tb-cell tb-title" data-act="home" title="${esc(t('homeHint'))}"><span class="tb-name">${esc(p.name)}<span class="caret">_</span></span></button>
    <span class="tb-cell seg" role="group" aria-label="${esc(t('langCell'))}">
      <button type="button" data-act="lang" data-lang="fr" aria-pressed="${state.lang === 'fr'}" lang="fr">FR</button><button type="button" data-act="lang" data-lang="en" aria-pressed="${state.lang === 'en'}" lang="en">EN</button>
    </span>
    <a class="tb-cell tb-back" href="../index.html" title="e-Portfolio">← e-Portfolio</a>
    <a class="tb-cell tb-read" href="#recruteur">${esc(t('recruiter'))} →</a>
    <a class="tb-cell tb-cv" href="${esc(p.links.cv)}" target="_blank" rel="noopener" aria-label="${esc(t('cv'))}">${icon('download', 16)} CV</a>`;
}

function renderDock() {
  const b = (attrs, ic, label, key, cls = '') =>
    `<button type="button" class="dk ${cls}" ${attrs} ${key ? `aria-keyshortcuts="${key}"` : ''}>${icon(ic, 18)}<span class="dk-tip">${esc(label)}${key ? ` <kbd>${key.replace('Control+', 'Ctrl ')}</kbd>` : ''}</span></button>`;
  const tool = (id, ic, key) => b(`data-tool="${id}" aria-pressed="${state.tool === id}" aria-label="${esc(t(id))}"`, ic, t(id), key);
  const dock = $('#dock');
  dock.setAttribute('aria-label', t('tools'));
  // Barre d'outils fine, posée en bas comme une règle : outils | calques | réglages | zoom avec échelle graphique.
  dock.innerHTML = `
    <div class="dk-group" role="group" aria-label="${esc(t('tools'))}">
      ${tool('select', 'select', 'V')}${tool('hand', 'hand', 'H')}${tool('measure', 'measure', 'M')}${tool('pencil', 'pencil', 'P')}
      ${b(`data-act="erase" aria-label="${esc(t('clear'))}" hidden`, 'erase', t('clear'), '', 'dk-erase')}
    </div>
    <div class="dk-group">
      ${b(`data-act="tracing" aria-pressed="${state.tracing}" aria-label="${esc(t('tracing'))}"`, 'tracing', t('tracing'), 'T')}
      ${b(`data-act="layers" aria-expanded="false" aria-controls="layersPanel" aria-label="${esc(t('layers'))}"`, 'layers', t('layers'))}
      ${b(`data-act="palette" aria-label="${esc(t('search'))}"`, 'search', t('search'), 'Control+K')}
    </div>
    <div class="dk-group">
      ${b(`data-act="sound" aria-pressed="${state.sound}" aria-label="${esc(t('sound'))}"`, state.sound ? 'soundOn' : 'soundOff', state.sound ? t('soundOn') : t('soundOff'))}
      ${b(`data-act="gravity" aria-pressed="${state.gravity}" aria-label="${esc(t('gravity'))}"`, 'gravity', state.gravity ? t('gravityOff') : t('gravity'))}
      ${b(`data-act="tidy" aria-pressed="${state.tidy}" aria-label="${esc(state.tidy ? t('untidy') : t('tidy'))}"`, 'tidy', state.tidy ? t('untidy') : t('tidy'))}
      ${b(`data-act="help" aria-expanded="false" aria-controls="help" aria-label="${esc(t('help'))}"`, 'help', t('help'), '?')}
    </div>
    <div class="dk-group dk-zoom" role="group" aria-label="Zoom">
      ${b(`data-act="zoomOut" aria-label="${esc(t('zoomOut'))}"`, 'minus', t('zoomOut'), '-')}
      <div class="sb-bar" aria-hidden="true"><div class="sb-segs"><i></i><i></i><i></i><i></i></div><span class="sb-max"></span></div>
      <output class="sb-label"></output>
      ${b(`data-act="zoomIn" aria-label="${esc(t('zoomIn'))}"`, 'plus', t('zoomIn'), '+')}
      ${b(`data-act="fit" aria-label="${esc(t('fit'))}"`, 'fit', t('fit'), '0')}
    </div>`;
  updateErase();
  updateScalebar();
}

function renderLayers() {
  const pnl = $('#layersPanel');
  pnl.setAttribute('role', 'group');
  pnl.setAttribute('aria-label', t('layers'));
  pnl.innerHTML = `<p class="pop-title">${esc(t('layers'))}</p>` + LAYERS.filter(([k]) => k !== 'game' || state.gameUnlocked).map(([k, label]) =>
    `<label class="check"><input type="checkbox" data-layer="${k}" ${state.layers[k] ? 'checked' : ''}><span class="box" aria-hidden="true"></span>${esc(t(label))}</label>`).join('');
}

export function renderStatus() {
  $('#shortcuts').textContent = t('shortcuts');
  updateScalebar();
}

function updateScalebar() {
  const nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  let v = nice[0];
  for (const n of nice) if (n * cam.s <= 90) v = n;
  const segs = $('.sb-segs'); if (!segs) return;
  segs.style.width = Math.round(v * cam.s) + 'px';
  $('.sb-max').textContent = v >= 1000 ? `${v / 1000} m` : `${v} mm`;
  $('.sb-label').textContent = scaleLabel();
}

function renderHelp() {
  const rows = [['Ctrl K', t('search')], ['V', t('select')], ['H ' + t('spaceDrag'), t('hand')], ['M', t('measure')], ['P', t('pencil')], ['T', t('tracing')], ['+ / −', t('zoomIn') + ' / ' + t('zoomOut')], ['0', t('fit')], ['← ↑ → ↓', t('panKeys')], ['Échap / Esc', t('close')]];
  $('#help').setAttribute('aria-label', t('help'));
  $('#help').innerHTML = `
    <div class="help-head"><h2 class="cond">${esc(t('help'))}</h2><button type="button" class="sb-btn" data-act="help" aria-label="${esc(t('close'))}">${icon('close', 18)}</button></div>
    <p>${esc(t('hint'))}</p>
    <p><button type="button" class="btn-line" data-act="visa">${icon('visa', 16)} ${esc(t('carnetTitle'))}</button></p>
    <dl>${rows.map(([k, v]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

/* ---------------- utilitaires partagés ---------------- */

export function applyLayers() {
  const app = $('#app');
  for (const [k] of LAYERS) app.classList.toggle(`hide-${k}`, !state.layers[k]);
  emit('layers', state.layers);
}

let toastTimer;
export function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

/* Cadrages : marges larges pour laisser de la place à la palette, au cartouche-menu et aux règles. */
export function fitAll() { const w = getLayout().world; flyTo({ x: 0, y: 0, w: w.w, h: w.h }, { pad: 10 }); sound.whoosh(); }
export function goHome() { flyTo(homeRect(getLayout()), { pad: 10, maxScale: 1 }); sound.whoosh(); }

function togglePopover(btn, panel, force) {
  const open = force ?? panel.hidden;
  panel.hidden = !open;
  btn?.setAttribute('aria-expanded', String(open));
  if (open && btn) {
    const r = btn.getBoundingClientRect();
    if (panel.id === 'layersPanel') {
      panel.style.left = Math.max(8, Math.min(r.left - 100, window.innerWidth - 280)) + 'px';
      panel.style.top = 'auto';
      panel.style.bottom = (window.innerHeight - r.top + 12) + 'px';
      panel.querySelector('input')?.focus();
    }
  }
}
const layersBtn = () => $('#dock [data-act="layers"]');
const helpBtn = () => $('#dock [data-act="help"]');

/* ---------------- évènements ---------------- */

export function initToolbar(actions) {
  const onClick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) { setTool(b.dataset.tool); return; }
    switch (b.dataset.act) {
      case 'home': goHome(); break;
      case 'tracing': setTracing(!state.tracing); toast(state.tracing ? t('tracingHint') : t('tracing')); break;
      case 'sound': state.sound = !state.sound; savePrefs(); renderDock(); toast(state.sound ? t('soundOn') : t('soundOff')); sound.click(); break;
      case 'erase': clearInk(); break;
      case 'layers': togglePopover(layersBtn(), $('#layersPanel')); break;
      case 'help': togglePopover(helpBtn(), $('#help')); if (!$('#help').hidden) $('#help button').focus(); else helpBtn()?.focus(); break;
      case 'palette': actions.openPalette(); break;
      case 'zoomIn': zoomCenter(1.25); break;
      case 'zoomOut': zoomCenter(1 / 1.25); break;
      case 'fit': fitAll(); break;
      case 'tidy': setTidy(!state.tidy); break;
      case 'gravity': { const want = !state.gravity, ok = setGravity(want); if (want && ok) { fitAll(); toast(t('gravityOn')); } else if (want) toast(t('gravityReduced')); break; }
      case 'lang': if (b.dataset.lang !== state.lang) actions.setLang(b.dataset.lang); break;
    }
  };
  for (const id of ['#dock', '#titleblock', '#help']) $(id).addEventListener('click', onClick);

  $('#layersPanel').addEventListener('change', (e) => {
    const k = e.target.dataset.layer; if (!k) return;
    state.layers[k] = e.target.checked; applyLayers();
  });
  document.addEventListener('pointerdown', (e) => {
    const pnl = $('#layersPanel');
    if (!pnl.hidden && !pnl.contains(e.target) && !e.target.closest('[data-act="layers"]')) togglePopover(layersBtn(), pnl, false);
  });

  // Raccourcis globaux (pas pendant la saisie dans un champ, ni quand une boîte de dialogue est ouverte).
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); actions.openPalette(); return; }
    if (e.key === 'Escape' && !$('#layersPanel').hidden) { togglePopover(layersBtn(), $('#layersPanel'), false); layersBtn()?.focus(); return; }
    if (e.key === 'Escape' && !$('#help').hidden) { togglePopover(helpBtn(), $('#help'), false); helpBtn()?.focus(); return; }
    const field = /^(TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox');
    if (field || document.querySelector('dialog[open]') || state.recruiter) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { setTool('select'); return; }
    const map = { v: 'select', h: 'hand', m: 'measure', p: 'pencil' };
    const k = e.key.toLowerCase();
    if (map[k]) { setTool(map[k]); return; }
    if (k === 't') { setTracing(!state.tracing); toast(state.tracing ? t('tracingHint') : t('tracing')); }
    if (e.key === '?') { togglePopover(helpBtn(), $('#help')); }
    if (e.key === '0') fitAll();
  });

  on('tool', (tool) => {
    $$('#dock [data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    if (tool === 'measure') toast(t('measureHint'));
    if (tool === 'pencil') toast(t('pencilHint'));
    updateErase();
  });
  on('tracing', (v) => $('#dock [data-act="tracing"]')?.setAttribute('aria-pressed', String(v)));
  on('ink', updateErase);
  on('tidy', () => renderDock());
  on('gravity', () => renderDock());
  on('camera', updateScalebar);
}

function updateErase() {
  const b = $('#dock .dk-erase'); if (!b) return;
  b.hidden = !(state.tool === 'pencil' || $('#ink .stroke') || $('#measure'));
}
