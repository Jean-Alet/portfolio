// Icônes animées des fiches projets, dessinées au trait comme le reste du plan.
// Chaque projet choisit la sienne avec le champ "icon" de projects.json :
//   stack (pile de couches, vue éclatée au survol) · vision · radar · database · chat
// Animations : CSS (coupées par prefers-reduced-motion) ; les trajectoires en SMIL ne sont pas générées si l'utilisateur réduit les animations.

import { reducedMotion } from './util.js';

export const ICONS = ['stack', 'vision', 'radar', 'database', 'chat'];

export function projectIcon(p) {
  const kind = ICONS.includes(p.icon) ? p.icon : 'stack';
  return { kind, html: BUILD[kind](p) };
}

const BUILD = {
  /** Pile de couches isométrique : s'écarte au survol (vue éclatée). */
  stack(p) {
    const slabs = p.layers.map((_, j) => `<div class="slab" style="--j:${p.layers.length - 1 - j}"></div>`).join('');
    return `<div class="stack" aria-hidden="true">${slabs}</div>`;
  },

  /** Vision : un ballon suit une trajectoire, une boîte de détection le suit avec son score. */
  vision() {
    const path = 'M14 92 Q38 8 60 52 Q80 92 106 30';
    const motion = reducedMotion() ? '' : `<animateMotion dur="2.4s" repeatCount="indefinite" path="${path}" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
    return `<svg class="pi pi-vision" viewBox="0 0 120 120" aria-hidden="true">
      <path class="pi-dash" d="${path}"/>
      <path d="M6 104h108"/><path class="pi-net" d="M60 104V62"/><path d="M52 62h16"/>
      <g class="pi-track" ${reducedMotion() ? 'transform="translate(60 52)"' : ''}>${motion}
        <circle r="7"/><path class="pi-seam" d="M-7 0q7 -4 14 0M0 -7q-4 7 0 14"/>
        <rect class="pi-box" x="-14" y="-14" width="28" height="28"/>
        <text class="pi-score" x="-14" y="-18">ball .97</text>
      </g>
      <path class="pi-corner" d="M4 18V4h14M102 4h14v14M116 102v14h-14M18 116H4v-14"/>
    </svg>`;
  },

  /** Radar : balayage tournant, nœuds du réseau qui clignotent quand le faisceau passe. */
  radar() {
    const blips = [[84, 34, 0.35], [36, 46, 1.3], [78, 84, 2.1], [42, 82, 2.7]];
    return `<svg class="pi pi-radar" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="34" class="pi-thin"/><circle cx="60" cy="60" r="18" class="pi-thin"/>
      <path class="pi-thin" d="M60 8v104M8 60h104"/>
      <path class="pi-link" d="M84 34L36 46L42 82L78 84z"/>
      <g class="pi-sweep"><path class="pi-wedge" d="M60 60L60 10A50 50 0 0 1 95.4 24.6z"/><path class="pi-beam" d="M60 60L60 10"/></g>
      ${blips.map(([x, y, d]) => `<circle class="pi-blip" cx="${x}" cy="${y}" r="4" style="animation-delay:${d}s"/>`).join('')}
      <circle cx="60" cy="60" r="3" class="pi-fill"/>
    </svg>`;
  },

  /** Base de données : trois disques ; une requête descend et chaque disque s'allume à son passage. */
  database() {
    const disk = (y, i) => `<g class="pi-disk" style="--k:${i}">
        <path class="pi-side" d="M28 ${y}v18a32 9 0 0 0 64 0v-18"/>
        <ellipse class="pi-top" cx="60" cy="${y}" rx="32" ry="9" style="animation-delay:${[0.25, 0.55, 0.85][i]}s"/>
      </g>`;
    return `<svg class="pi pi-db" viewBox="0 0 120 120" aria-hidden="true">
      ${disk(78, 2)}${disk(54, 1)}${disk(30, 0)}
      <path class="pi-query" d="M104 10v86"/>
      <circle class="pi-drop" cx="104" cy="10" r="4"/>
      <text class="pi-sql" x="6" y="114">SELECT *</text>
    </svg>`;
  },

  /** Assistant : bulle dont les lignes s'écrivent, curseur, et ondes de voix. */
  chat() {
    return `<svg class="pi pi-chat" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M12 14h96v58H46l-18 16v-16H12z"/>
      <path class="pi-line" d="M24 30h62" pathLength="1" style="animation-delay:0s"/>
      <path class="pi-line" d="M24 44h72" pathLength="1" style="animation-delay:.5s"/>
      <path class="pi-line" d="M24 58h40" pathLength="1" style="animation-delay:1s"/>
      <rect class="pi-caret" x="68" y="53" width="3" height="10"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect class="pi-bar" x="${62 + i * 10}" y="88" width="5" height="22" style="animation-delay:${i * 0.13}s"/>`).join('')}
    </svg>`;
  }
};
