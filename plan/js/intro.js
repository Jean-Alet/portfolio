// Introduction « traceur » au premier chargement : la feuille se trace, les traits de construction filent,
// chaque élément est dessiné puis rempli, le nom se déchiffre, et la caméra plonge sur la zone d'identité.
// Rien de tout ça si l'utilisateur a demandé à réduire les animations.

import { $ } from './util.js';
import { reducedMotion } from './util.js';

export function playIntro(done) {
  const app = $('#app');
  if (reducedMotion()) { done(); return; }
  app.classList.add('intro');

  // Ligne de balayage du traceur, au niveau de l'écran.
  const scan = document.createElement('div');
  scan.className = 'scanline';
  $('#viewport').appendChild(scan);

  // Le nom se « déchiffre » : lettres aléatoires qui se figent une à une.
  const el = $('.big-name .outline');
  const target = el?.dataset.decode || '';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#0123456789';
  let tick = 0;
  const iv = setInterval(() => {
    tick++;
    if (el) el.textContent = [...target].map((c, i) => (c === ' ' || tick >= 8 + i * 3 ? c : A[(i * 7 + tick * 5) % A.length])).join('');
    if (tick > 8 + target.length * 3) clearInterval(iv);
  }, 45);

  setTimeout(done, 1300);                                     // la caméra plonge pendant que les objets finissent
  setTimeout(() => { app.classList.remove('intro'); scan.remove(); }, 3600);
}
