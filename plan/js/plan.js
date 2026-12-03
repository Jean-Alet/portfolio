// Construction du plan (le « monde ») : cadre, zones, cartouche d'identité, objets déplaçables, fiches projets.
// Les zones Parcours, Nomenclature et Contact sont remplies par leurs propres modules.

import { state } from './store.js';
import { t, L } from './i18n.js';
import { esc } from './util.js';
import { projectIcon } from './project-icons.js';

/** Registre des objets déplaçables : id → { el, x, y, r, w, h, home, tidy, project } */
export const objects = new Map();
let layoutRef = null;

export function renderWorld(world, layout) {
  layoutRef = layout;
  const { profile, projects } = state.data;
  const W = layout.world.w, H = layout.world.h, z = layout.zones;
  world.style.width = W + 'px';
  world.style.height = H + 'px';

  const zone = (key, cls, label) => {
    const r = z[key];
    return `<div class="zone-box ${cls}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px" aria-hidden="true"></div>
      <h2 class="zone-label ${cls}" id="zl-${key}" style="left:${r.x}px;top:${r.y - 40}px">${esc(label)}</h2>`;
  };

  world.innerHTML = `
    <svg class="sheet-frame" width="${W}" height="${H}" aria-hidden="true"><rect x="12" y="12" width="${W - 24}" height="${H - 24}" pathLength="1"></rect></svg>
    <i class="cline h layer-notes" style="top:${z.projects.y - 30}px;width:${W}px" aria-hidden="true"></i>
    <i class="cline v layer-notes" style="left:${z.timeline.x - 80}px;height:${H}px" aria-hidden="true"></i>
    <i class="cline h layer-notes" style="top:${z.bom.y - 30}px;left:${z.timeline.x - 80}px;width:${W}px;animation-delay:.5s" aria-hidden="true"></i>

    ${zone('identity', 'layer-identity', t('zoneId'))}
    ${zone('projects', 'layer-projects', t('zoneProjects'))}
    ${zone('timeline', 'layer-timeline', t('zoneTimeline'))}
    ${zone('bom', 'layer-bom', t('zoneBom'))}
    ${zone('contact', 'layer-contact', t('zoneContact'))}
    ${zone('game', 'layer-game', t('zoneGame'))}
    <div class="zone-locked" style="left:${z.game.x}px;top:${z.game.y - 40}px;width:${z.game.w}px;height:${z.game.h + 40}px" aria-hidden="true">
      <p class="zone-label">${esc(t('zoneLocked'))} <span class="redact">████████</span></p>
      <div class="locked-box"><span class="locked-stamp cond">${esc(t('lockedStamp'))}</span><p class="hand mute">${esc(t('lockedNote'))}</p></div>
    </div>

    <div class="title-block layer-identity" style="left:${layout.title.x}px;top:${layout.title.y}px">
      <p class="sheet-no">${esc(t('sheet'))}</p>
      <h1 class="big-name" aria-label="${esc(profile.name)}">
        <span class="outline" aria-hidden="true" data-decode="${esc(profile.name.toUpperCase())}">${esc(profile.name.toUpperCase())}</span>
        <span class="fill" aria-hidden="true">${esc(profile.name.toUpperCase())}</span>
      </h1>
      <p class="hand role-line">${esc(L(profile.role))} · ENSEEIHT · ${esc(profile.company.name)}</p>
      <p class="tagline">${esc(L(profile.intro))}</p>
    </div>

    ${objectsHTML(profile, projects)}

    <div id="z-timeline" class="zone-body layer-timeline" style="${box(z.timeline)}"></div>
    ${panelHTML('bom', 'layer-bom', z.bom.w)}
    ${panelHTML('contact', 'layer-contact', z.contact.w)}
    ${panelHTML('game', 'layer-game', z.game.w)}
    <aside id="cartouche" class="cartouche" style="${box(layout.cartouche)}" aria-label="Cartouche"></aside>

    <div class="tracing-sheet" aria-hidden="true"></div>
    <div class="tracing-notes">${tracingHTML(profile, projects, layout)}</div>

    <svg id="ink" class="ink" width="${W}" height="${H}" aria-hidden="true">
    </svg>
    <div id="guides" class="guides" aria-hidden="true"></div>
    <div id="ghost" class="ghost" aria-hidden="true"></div>
    <div id="ripples" aria-hidden="true"></div>
  `;

  // (Re)câble le registre : les positions survivent à un changement de langue.
  const prev = new Map(objects);
  objects.clear();
  for (const [id, spec] of Object.entries(layout.objects)) {
    const el = world.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!el) continue;
    const old = prev.get(id);
    const o = { el, w: spec.w, h: spec.h, home: spec.home, tidy: spec.tidy, project: !!spec.project, panel: !!spec.panel, x: old ? old.x : spec.x, y: old ? old.y : spec.y, r: old ? old.r : spec.r };
    objects.set(id, o);
    place(o);
  }
}

const box = (r) => `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;

/** Applique la position d'un objet (left/top pour pouvoir animer un « calage » avec rebond en CSS). */
export function place(o) {
  o.el.style.left = o.x + 'px';
  o.el.style.top = o.y + 'px';
  o.el.style.setProperty('--r', o.r + 'deg');
}

export const getLayout = () => layoutRef;

/** Rectangle d'un objet avec sa taille réelle au moment de l'appel (le contenu a pu changer depuis la dernière mesure). */
export function liveRect(o) {
  const w = o.el.offsetWidth || o.w, h = o.el.offsetHeight || o.h;
  o.w = w; o.h = h;
  return { x: o.x, y: o.y, w, h };
}

/** Mesure la hauteur réelle de chaque objet (offsetHeight ignore les transformations CSS). */
export function measureObjects() {
  for (const o of objects.values()) { if (o.el.offsetHeight) { o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; } }
  // Si la police de titre manque (hors ligne), le nom peut déborder sur les objets : on réduit sa taille.
  const name = document.querySelector('.big-name');
  if (name) {
    name.style.fontSize = '';
    let size = parseFloat(getComputedStyle(name).fontSize);
    const max = name.parentElement.clientWidth;
    while (name.scrollWidth > max && size > 60) { size -= 6; name.style.fontSize = size + 'px'; }
  }
}

/** Nomenclature, bon de commande et mini-jeu : des feuilles déplaçables, habillées comme les fiches (cadre + bandeau FIG.). */
function panelHTML(key, layer, w) {
  const letter = { bom: 'D', contact: 'E', game: 'F' }[key];
  return `<div class="obj panel ${layer}" data-id="${key}" style="--i:${12 + ['bom', 'contact', 'game'].indexOf(key)};width:${w}px">
      <svg class="outline-draw" aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" pathLength="1"></rect></svg>
      ${dims(w)}
      <div class="obj-content">
        <div class="frame panel-frame">
          <div class="fiche-head" aria-hidden="true"><span>${esc(t('fig'))} ${letter}</span><span class="mute">${esc(t('drag').toUpperCase())}</span></div>
          <div id="z-${key}" class="panel-body"></div>
        </div>
      </div></div>`;
}

/** Rectangle d'une zone, ou de sa feuille si elle a été déplacée (nomenclature, contact). */
export function areaRect(key) {
  const o = objects.get(key);
  if (o) return liveRect(o);
  if (key === 'cartouche') return layoutRef.cartouche;
  return layoutRef.zones[key];
}

function dims(w) {
  return `<div class="cote layer-dims" aria-hidden="true"><i></i><b></b><span>${w} mm</span><b></b><i></i></div>`;
}

function objectsHTML(profile, projects) {
  const s = profile.school, c = profile.company;
  let i = 0;
  const wrap = (id, layer, inner, w, label) =>
    `<div class="obj ${layer}" data-id="${id}" style="--i:${i++}" ${label ? `aria-label="${esc(label)}" role="group"` : ''}>
      <svg class="outline-draw" aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" pathLength="1"></rect></svg>
      ${dims(w)}<div class="obj-content">${inner}</div></div>`;

  let html = '';
  html += wrap('note', 'layer-identity layer-notes', `
    <div class="frame note hand">
      <p class="note-title">${esc(t('noteTitle'))}</p>
      <p class="note-text">${esc(L(profile.tagline))}</p>
      <p class="mono small mute">${esc(t('noteHint'))}</p>
    </div>`, 300);
  html += wrap('photo', 'layer-identity', `
    <figure class="frame photo">
      <div class="ph-wrap"><img class="portrait" src="assets/photos/portrait.jpg" alt="Jean Alet" width="200" height="257" draggable="false"></div>
      <span class="scotch l" aria-hidden="true"></span><span class="scotch r" aria-hidden="true"></span>
      <figcaption class="hand">${esc(t('photoCaption'))}</figcaption>
    </figure>`, 220);
  html += wrap('school', 'layer-identity', `
    <div class="frame school">
      <span class="eyebrow">${esc(t('training'))}</span>
      <span class="cond big">${esc(s.name)}</span>
      <span class="small">${esc(L(s.program))} — ${esc(s.period)}</span>
      <span class="small soft sep">${esc(L(s.previous))}</span>
    </div>`, 330);
  html += wrap('badge', 'layer-identity', `
    <div class="frame badge">
      <span class="slot"></span>
      <span class="eyebrow">${esc(c.name)}</span>
      <span class="cond big">${esc(L(c.role))}</span>
      <span class="small">${esc(L(c.desc))}</span>
      <span class="tag">${esc(c.period)}</span>
    </div>`, 230);
  html += wrap('sticker', 'layer-identity layer-contact', `
    <div class="sticker">
      <span class="sticker-disc" aria-hidden="true"></span>
      <span class="ping"></span><span class="ping" style="animation-delay:.9s"></span>
      <a href="#contact" class="sticker-link" data-fly="contact">${esc(L(profile.available))} →</a>
    </div>`, 160);

  html += wrap('tape', 'layer-identity', `
    <div class="frame tape">
      <div class="tape-top"><span class="eyebrow">${esc(t('tapeSide'))}</span><span class="tape-state mono small"></span></div>
      <svg class="cassette" viewBox="0 0 260 128" aria-hidden="true">
        <rect x="3" y="3" width="254" height="122" rx="9"/>
        <rect x="20" y="13" width="220" height="38" rx="3" class="c-label"/>
        <text x="30" y="38" class="c-title">${esc(t('tapeLabel'))}</text>
        <path d="M24 60h212" class="c-thin"/>
        <rect x="64" y="66" width="132" height="36" rx="18" class="c-window"/>
        <path d="M98 102 Q130 112 162 102" class="c-tape"/>
        <g class="reel"><circle cx="98" cy="84" r="15"/><circle cx="98" cy="84" r="5"/><path d="M98 69v8M85 91.5l7-4M111 91.5l-7-4"/></g>
        <g class="reel"><circle cx="162" cy="84" r="15"/><circle cx="162" cy="84" r="5"/><path d="M162 69v8M149 91.5l7-4M175 91.5l-7-4"/></g>
        <path d="M58 125l10-16h124l10 16" class="c-thin"/>
        <circle cx="14" cy="14" r="2.5" class="c-screw"/><circle cx="246" cy="14" r="2.5" class="c-screw"/><circle cx="14" cy="114" r="2.5" class="c-screw"/><circle cx="246" cy="114" r="2.5" class="c-screw"/>
      </svg>
      <div class="tape-foot">
        <button type="button" class="tape-btn" data-music aria-pressed="false"></button>
        <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      </div>
      <p class="hand small mute tape-hint">${esc(t('tapeHint'))}</p>
    </div>`, 300, t('music'));

  projects.forEach((p, k) => {
    const n = String(k + 1).padStart(2, '0');
    const icon = projectIcon(p);
    const labels = p.layers.map((ly) => `<li><b>${esc(L(ly.name))}</b> ${esc(ly.tech)}</li>`).join('');
    html += wrap(p.id, 'layer-projects', `
      <article class="frame fiche" aria-labelledby="fn-${p.id}">
        <div class="fiche-head"><span>${esc(t('fig'))} ${n}</span><span class="mute">${esc(L(p.kind).toUpperCase())} · ${esc(p.date.slice(0, 4))}</span></div>
        <div class="explode icon-${icon.kind}" title="${esc(t('explodeHint'))}">
          <div class="icon-box">${icon.html}</div>
          <ol class="slab-labels">${labels}</ol>
          <span class="explode-hint mono small mute" aria-hidden="true">${esc(t('explodeHint'))}</span>
        </div>
        <div class="fiche-body">
          <h3 id="fn-${p.id}" class="cond fiche-name">${esc(p.name)}</h3>
          <p class="fiche-pitch">${esc(L(p.pitch))}</p>
          <p class="hand yellow">↳ ${esc(p.stack.join(', '))}</p>
          <button type="button" class="open-detail" data-open="${p.id}">${esc(t('openDetail'))} →</button>
        </div>
        <p class="future-tag mono small" aria-hidden="true">${esc(t('future'))}</p>
      </article>`, 300, p.name);
  });
  return html;
}

function tracingHTML(profile, projects, layout) {
  const notes = profile.tracingNotes.map((n) => `<p class="tnote hand" style="left:${n.x}px;top:${n.y}px">${esc(L(n.text))}</p>`);
  // Indice de l'easter egg, posé sur la zone F verrouillée (visible seulement avec le papier calque).
  const zg = layout.zones.game;
  notes.push(`<p class="tnote hand tnote-egg" style="left:${zg.x + 40}px;top:${zg.y + zg.h - 120}px;width:520px">${esc(t('eggHint'))}</p>`);
  projects.forEach((p) => {
    const o = layout.objects[p.id];
    if (p.secret) notes.push(`<p class="tnote hand" style="left:${o.x}px;top:${o.y + o.h + 8}px;width:${o.w}px">✎ ${esc(L(p.secret))}</p>`);
  });
  return notes.join('');
}
