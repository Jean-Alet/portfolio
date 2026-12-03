// Vue de détail d'un projet : s'ouvre « en iris » depuis la fiche cliquée.
// Contient : schéma d'architecture qui se trace (avec des paquets qui circulent), vue éclatée en texte,
// pile de versions à feuilleter, comparateur avant / après.

import { state, emit } from './store.js';
import { t, L } from './i18n.js';
import { $, esc, reducedMotion } from './util.js';
import { objects } from './plan.js';
import { icon } from './icons.js';
import * as sound from './sound.js';

let opener = null, currentId = null, verIndex = 0;
export const openId = () => currentId;

export function initDetail() {
  const dlg = $('#detail');
  // Clic sur le voile (hors du panneau) = fermer.
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('d-scrim')) dlg.close(); });
  dlg.addEventListener('close', () => {
    currentId = null;
    if (location.hash.startsWith('#projet-')) history.replaceState(null, '', location.pathname + location.search);
    opener?.focus({ preventScroll: true });
  });
}

export function openDetail(id, from) {
  const p = state.data.projects.find((x) => x.id === id);
  if (!p) return;
  const dlg = $('#detail');
  if (currentId === id && dlg.open) return;
  opener = from || document.activeElement;
  currentId = id; verIndex = Math.max(0, (p.versions?.length || 1) - 1);
  dlg.innerHTML = html(p);
  if (!dlg.open) dlg.showModal();
  emit('achieve', 'proj:' + id);
  if (location.hash !== '#projet-' + id) history.replaceState(null, '', '#projet-' + id);

  // Point d'origine de l'iris : le centre de la fiche à l'écran (ou le centre de l'écran à défaut).
  const o = objects.get(id);
  const r = o?.el.getBoundingClientRect();
  const onScreen = r && r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  const ox = onScreen ? r.left + r.width / 2 : innerWidth / 2;
  const oy = onScreen ? r.top + Math.min(r.height / 2, 200) : innerHeight / 2;
  const panel = dlg.querySelector('.d-panel'), mark = dlg.querySelector('.d-mark');
  const pr = panel.getBoundingClientRect();
  const lx = ox - pr.left, ly = oy - pr.top;
  // Rayon final = distance au coin du panneau le plus éloigné : l'iris finit exactement quand tout est visible.
  const far = Math.max(...[[0, 0], [pr.width, 0], [0, pr.height], [pr.width, pr.height]].map(([x, y]) => Math.hypot(x - lx, y - ly)));
  panel.style.setProperty('--ox', lx + 'px');
  panel.style.setProperty('--oy', ly + 'px');
  panel.style.setProperty('--or', Math.ceil(far) + 'px');
  mark.style.left = (ox - 90) + 'px'; mark.style.top = (oy - 90) + 'px';
  panel.classList.add('iris'); mark.classList.add('pop');
  dlg.querySelector('.d-close').focus({ preventScroll: true });
  sound.whoosh();
  bind(dlg, p);
}

function html(p) {
  const n = String(state.data.projects.indexOf(p) + 1).padStart(2, '0');
  const row = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`;
  const links = [
    p.links?.repo ? `<a href="${esc(p.links.repo)}" target="_blank" rel="noopener">${esc(t('repo'))} ↗</a>` : '',
    p.links?.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener">${esc(t('demo'))} ↗</a>` : ''
  ].join('');
  return `
  <div class="d-scrim"></div>
  <div class="d-mark" aria-hidden="true"><span>A</span></div>
  <article class="d-panel" aria-labelledby="d-title">
    <header class="d-bar">
      <span>${esc(t('detail'))} A — ${esc(t('detailScale'))} — ${esc(t('fig'))} ${n}</span>
      <button type="button" class="d-close" aria-label="${esc(t('close'))}">${icon('close', 18)}<span>${esc(t('close'))}</span></button>
    </header>
    <div class="d-body">
      <div class="d-top">
        <div>
          <p class="mono yellow small">${esc(L(p.kind).toUpperCase())} · ${esc(p.date.replace('-', '/'))}</p>
          <h2 id="d-title" class="cond d-name">${esc(p.name)}</h2>
          <p class="d-pitch">${esc(L(p.pitch))}</p>
          <div class="d-links">${links}</div>
        </div>
        <dl class="d-facts">
          ${row('problem', esc(L(p.problem)))}
          ${row('role', esc(L(p.role)))}
          ${row('stack', esc(p.stack.join(', ')))}
          ${row('result', esc(L(p.result)))}
        </dl>
      </div>

      ${p.architecture ? `<section class="d-sec"><h3 class="d-h">① ${esc(t('schema'))}</h3><div class="arch">${archSVG(p.architecture)}</div></section>` : ''}

      <section class="d-sec"><h3 class="d-h">② ${esc(t('exploded'))}</h3>
        <ol class="d-layers">${p.layers.map((ly, i) => `<li style="--i:${i}"><span class="cond">${esc(L(ly.name))}</span><span class="mono">${esc(ly.tech)}</span></li>`).join('')}</ol>
      </section>

      ${p.versions?.length ? `<section class="d-sec"><h3 class="d-h">③ ${esc(t('versions'))}</h3><div class="versions">${versionsHTML(p)}</div></section>` : ''}

      ${p.beforeAfter ? `<section class="d-sec"><h3 class="d-h">④ ${esc(t('beforeAfter'))}</h3>${baHTML(p)}</section>` : ''}
    </div>
  </article>`;
}

/** Schéma d'architecture en SVG à partir des nœuds/arêtes du JSON. Les arêtes se tracent, puis des paquets circulent. */
function archSVG(a) {
  const pos = Object.fromEntries(a.nodes.map((nd) => [nd.id, nd]));
  const motion = !reducedMotion();
  const edges = a.edges.map(([s, d], i) => {
    const A = pos[s], B = pos[d]; if (!A || !B) return '';
    // On part du bord du bloc (largeur 110, hauteur 44) pour que la flèche ne rentre pas dans le texte.
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    const k1 = Math.min(55 / Math.abs(dx || 1e-6), 22 / Math.abs(dy || 1e-6));
    const x1 = A.x + dx * Math.min(k1, 0.5), y1 = A.y + dy * Math.min(k1, 0.5);
    const x2 = B.x - dx * Math.min(k1, 0.5), y2 = B.y - dy * Math.min(k1, 0.5);
    const path = `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    const packet = motion ? `<circle r="4" class="packet" visibility="hidden"><set attributeName="visibility" to="visible" begin="${(1.2 + i * 0.35).toFixed(2)}s"/><animateMotion dur="${(len / 140).toFixed(2)}s" begin="${(1.2 + i * 0.35).toFixed(2)}s" repeatCount="indefinite" path="${path}"/></circle>` : '';
    return `<path d="${path}" class="edge" pathLength="1" style="animation-delay:${(0.5 + i * 0.18).toFixed(2)}s" marker-end="url(#arrow)"/>${packet}`;
  }).join('');
  const nodes = a.nodes.map((nd, i) => `<g class="node" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s">
      <rect x="${nd.x - 55}" y="${nd.y - 22}" width="110" height="44" pathLength="1" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s"/>
      <text x="${nd.x}" y="${nd.y + 5}" text-anchor="middle">${esc(nd.label)}</text></g>`).join('');
  return `<svg viewBox="0 0 600 260" role="img" aria-label="${esc(t('schema'))} : ${esc(a.nodes.map((n) => n.label).join(', '))}">
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arrowhead"/></marker></defs>
    ${edges}${nodes}</svg>`;
}

function placeholder(label, cls = '') { return `<div class="ph ${cls}">${label ? `<span>${esc(label)}</span>` : ''}</div>`; }

function versionsHTML(p) {
  const vs = p.versions;
  return `<div class="v-stack" style="--n:${vs.length}">
      ${vs.map((v, i) => `<figure class="v-sheet" data-v="${i}">
        ${v.image ? `<img src="${esc(v.image)}" alt="${esc(p.name)} ${esc(v.v)}">` : placeholder(`${p.name} ${v.v} — ${t('noImage')}`)}
        <figcaption><b class="cond">${esc(v.v)}</b> <span class="mono small">${esc(v.date.replace('-', '/'))}</span> ${esc(L(v.note))}</figcaption>
      </figure>`).join('')}
    </div>
    <div class="v-nav">
      <button type="button" class="btn-line" data-vnav="-1">${icon('arrowL', 16)} ${esc(t('prev'))}</button>
      <span class="v-count mono" aria-live="polite"></span>
      <button type="button" class="btn-line" data-vnav="1">${esc(t('next'))} ${icon('arrowR', 16)}</button>
    </div>`;
}

function baHTML(p) {
  const b = p.beforeAfter;
  const img = (src, label, cls) => (src ? `<img src="${esc(src)}" alt="${esc(label)}">` : placeholder('', cls));
  return `<figure class="ba" style="--pos:50%">
      <div class="ba-layer ba-before">${img(b.before, t('before'), 'ph-before')}</div>
      <div class="ba-layer ba-after">${img(b.after, t('after'), 'ph-after')}</div>
      <i class="ba-handle" aria-hidden="true"></i>
      <span class="ba-tag l mono small">${esc(t('before'))}</span><span class="ba-tag r mono small">${esc(t('after'))}</span>
      <figcaption class="small mute">${esc(L(b.label))}</figcaption>
    </figure>
    <label class="ba-range"><span class="sr-only">${esc(t('beforeAfter'))}</span><input type="range" min="0" max="100" value="50"></label>`;
}

function bind(dlg, p) {
  dlg.querySelector('.d-close').addEventListener('click', () => dlg.close());

  // Pile de versions : la version courante passe devant, les autres s'empilent derrière avec un décalage.
  const sheets = [...dlg.querySelectorAll('.v-sheet')];
  const showV = () => {
    sheets.forEach((s, i) => {
      const d = (verIndex - i + sheets.length) % sheets.length;   // 0 = devant
      s.style.setProperty('--d', d);
      s.setAttribute('aria-hidden', String(d !== 0));
    });
    const c = dlg.querySelector('.v-count'); if (c) c.textContent = `${p.versions[verIndex].v} · ${verIndex + 1}/${sheets.length}`;
  };
  if (sheets.length) {
    showV();
    dlg.querySelectorAll('[data-vnav]').forEach((b) => b.addEventListener('click', () => {
      verIndex = (verIndex + Number(b.dataset.vnav) + sheets.length) % sheets.length; showV(); sound.click(1.4);
    }));
  }

  // Avant / après : le curseur règle la découpe de l'image « après ».
  const range = dlg.querySelector('.ba-range input');
  if (range) {
    const fig = dlg.querySelector('.ba');
    range.addEventListener('input', () => fig.style.setProperty('--pos', range.value + '%'));
    // On peut aussi glisser directement sur l'image.
    let on = false;
    const set = (e) => { const r = fig.getBoundingClientRect(); const v = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100); range.value = v; fig.style.setProperty('--pos', v + '%'); };
    fig.addEventListener('pointerdown', (e) => { on = true; fig.setPointerCapture(e.pointerId); set(e); });
    fig.addEventListener('pointermove', (e) => { if (on) set(e); });
    fig.addEventListener('pointerup', () => { on = false; });
  }
}
