// Carnet de visite et signature finale.
// Chaque découverte coche une case ; quand tout est coché, un tampon « PLAN APPROUVÉ — BON POUR EMBAUCHE »
// s'imprime sur le cartouche du plan. Le carnet est mémorisé dans le navigateur.

import { state, on, emit } from './store.js';
import { t } from './i18n.js';
import { $, esc, store } from './util.js';
import { icon } from './icons.js';
import * as sound from './sound.js';

const KEY = 'jalet-visa';
let done = new Set(store.get(KEY, []));
let toastFn = null, onApproved = null;

/** Liste des cases. Les secrets restent masqués tant qu'ils ne sont pas trouvés. */
function items() {
  const projects = state.data.projects;
  const seen = projects.filter((p) => done.has('proj:' + p.id)).length;
  return [
    { key: 'projects', ok: seen === projects.length, label: `${t('visaProjects')} (${seen}/${projects.length})` },
    { key: 'throw', ok: done.has('throw'), label: t('visaThrow') },
    { key: 'measure', ok: done.has('measure'), label: t('visaMeasure') },
    { key: 'pencil', ok: done.has('pencil'), label: t('visaPencil') },
    { key: 'tracing', ok: done.has('tracing'), label: t('visaTracing') },
    { key: 'music', ok: done.has('music'), label: t('visaMusic') },
    { key: 'game', ok: done.has('game'), label: state.gameUnlocked || done.has('game') ? t('visaGame') : t('visaGameHidden') },
    { key: 'egg', ok: done.has('egg'), label: done.has('egg') ? t('visaEgg') : (clueLevel ? t('visaEggClue') : t('visaEggHidden')) }
  ];
}
const progress = () => { const it = items(); return { n: it.filter((i) => i.ok).length, total: it.length }; };

// Indices progressifs pour le dernier secret (« 1987 ») : ils n'apparaissent que lorsque tout le reste est coché.
// Niveau 1 : une date d'archive à trou « 19·7 » dans le cartouche. Niveau 2 (une minute plus tard) : la réponse.
let clueLevel = 0, clueTimer = null;
const onlyEggLeft = () => items().every((i) => i.ok || i.key === 'egg') && !done.has('egg');
function updateClue() {
  if (!onlyEggLeft()) { clueLevel = 0; clearTimeout(clueTimer); return; }
  if (clueLevel === 0) {
    clueLevel = 1;
    setTimeout(() => toastFn?.(t('clue1Toast')), 900);
    clueTimer = setTimeout(() => { if (onlyEggLeft()) { clueLevel = 2; renderVisa(); } }, 60000);
  }
}
export const isApproved = () => done.has('approved');

export function initAchievements(toast, approvedCb) {
  toastFn = toast; onApproved = approvedCb;
  setTimeout(() => { updateClue(); renderVisa(); }, 4000); // visite suivante : l'indice revient si c'est le dernier secret
  on('achieve', mark);
  on('music', (v) => v && mark('music'));
  on('tracing', (v) => v && mark('tracing'));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="visa"]')) toggleCarnet();
    else if (e.target.closest('.carnet [data-close]')) toggleCarnet(false);
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#carnet').hidden) toggleCarnet(false); });
}

function mark(key) {
  if (done.has(key)) return;
  const before = progress().n;
  done.add(key);
  store.set(KEY, [...done]);
  const p = progress();
  if (p.n > before) { toastFn?.(`${t('visaStep')} ${p.n}/${p.total}`); emit('visa', p); }
  updateClue();
  renderVisa();
  if (p.n === p.total && !done.has('approved')) {
    done.add('approved'); store.set(KEY, [...done]);
    setTimeout(approve, 600);
  }
}

/** Case « VISA » du cartouche + tampon si le plan est approuvé. */
export function renderVisa() {
  const p = progress();
  const cell = $('#cartouche .ct-visa');
  if (cell) cell.innerHTML = `<span class="mute">${esc(t('visa'))}</span>
    <button type="button" class="visa-btn" data-act="visa" aria-expanded="${!$('#carnet').hidden}" aria-controls="carnet">
      <span class="visa-boxes" aria-hidden="true">${Array.from({ length: p.total }, (_, i) => `<i class="${i < p.n ? 'on' : ''}"></i>`).join('')}</span>
      <span>${p.n}/${p.total}</span></button>
    ${clueLevel ? `<span class="ct-clue${clueLevel === 2 ? ' strong' : ''}">${esc(t(clueLevel === 2 ? 'clue2' : 'clue1'))}</span>` : ''}`;
  $('#cartouche')?.classList.toggle('approved', isApproved());
  const st = $('#cartouche .approved-stamp');
  if (st) st.textContent = t('approved');
  if (!$('#carnet').hidden) renderCarnet();
}

function renderCarnet() {
  const p = progress();
  $('#carnet').innerHTML = `
    <div class="help-head"><h2 class="cond">${esc(t('carnetTitle'))}</h2><button type="button" class="sb-btn" data-close aria-label="${esc(t('close'))}">${icon('close', 18)}</button></div>
    <p>${esc(t('carnetIntro'))}</p>
    <ul class="carnet-list">${items().map((i) => `<li class="${i.ok ? 'ok' : ''}"><span class="box" aria-hidden="true"></span><span>${esc(i.label)}</span><span class="sr-only">${i.ok ? t('visaDone') : t('visaTodo')}</span></li>`).join('')}</ul>
    <p class="mono small yellow">${p.n}/${p.total}${isApproved() ? ' · ' + esc(t('approved')) : ''}</p>`;
}

function toggleCarnet(force) {
  const c = $('#carnet');
  const open = force ?? c.hidden;
  c.hidden = !open;
  if (open) { renderCarnet(); c.querySelector('button')?.focus(); }
  $('#cartouche .visa-btn')?.setAttribute('aria-expanded', String(open));
}

function approve() {
  sound.stamp();
  renderVisa();
  const big = document.createElement('div');
  big.className = 'nicetry approved-big';
  big.setAttribute('role', 'status');
  big.innerHTML = `<span>${esc(t('approved'))}</span><small>${esc(t('approvedSub'))}</small>`;
  document.body.appendChild(big);
  setTimeout(() => big.remove(), 3200);
  onApproved?.();
}
