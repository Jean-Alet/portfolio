// Visiteur fantôme : après 20 secondes sans interaction, une main dessinée au crayon apparaît
// et montre quoi faire (attraper une fiche, ouvrir sa vue de détail). Elle disparaît au moindre geste.
// Deux démonstrations par visite au maximum. Avec « réduire les animations », un simple message la remplace.

import { state } from './store.js';
import { t } from './i18n.js';
import { $, reducedMotion } from './util.js';
import { objects } from './plan.js';

const IDLE_MS = 20000, MAX_SHOWS = 2;
let idleTimer = null, shows = 0, anim = null, hand = null, bubble = null, toastFn = null;

const HAND = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M24 34V12a4 4 0 018 0v16m0-6a4 4 0 018 0v8m0-4a4 4 0 018 0v8m0-2a4 4 0 018 0v12c0 10-7 16-16 16h-6c-6 0-10-3-13-8l-8-12a4 4 0 016-5l7 7"
        fill="#1E4D8C" stroke="#FFD447" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="70 4 18 3"/>
  <path d="M28 40h8M33 44h8" stroke="#FFD447" stroke-width="1.4" opacity=".6"/></svg>`;

export function initGhost(toast) {
  toastFn = toast;
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(ev, onActivity, { passive: true });
  arm();
}

function onActivity() { if (hand) stopDemo(); arm(); }

function arm() {
  clearTimeout(idleTimer);
  if (shows >= MAX_SHOWS) return;
  idleTimer = setTimeout(demo, IDLE_MS);
}

/** Une fiche entièrement visible à l'écran, sinon rien (on ne déplace pas la caméra à la place du visiteur). */
function visibleTarget() {
  for (const o of objects.values()) {
    if (!o.project || !o.el.offsetParent) continue;
    // Il suffit que le haut de la fiche (où la main attrape) et son bouton « Vue de détail » soient à l'écran.
    const r = o.el.getBoundingClientRect(), b = o.el.querySelector('.open-detail').getBoundingClientRect();
    const inside = (x, y) => x > 20 && y > 60 && x < innerWidth - 20 && y < innerHeight - 70;
    if (r.width > 120 && inside(r.left + r.width / 2, r.top + 30) && inside(b.left + b.width / 2, b.top + b.height / 2)) return o;
  }
  return null;
}

function demo() {
  if (state.recruiter || document.querySelector('dialog[open]') || document.hidden) { arm(); return; }
  const o = visibleTarget();
  if (!o) { arm(); return; }
  shows++;
  if (reducedMotion()) { toastFn?.(t('ghostTip')); return; }

  const r = o.el.getBoundingClientRect();
  const btn = o.el.querySelector('.open-detail').getBoundingClientRect();
  const grab = { x: r.left + r.width / 2, y: r.top + 30 };
  const drop = { x: grab.x + 110, y: grab.y - 30 };
  const tap = { x: btn.left + btn.width / 2, y: btn.top + btn.height / 2 };

  hand = document.createElement('div'); hand.className = 'ghost-hand'; hand.innerHTML = HAND;
  bubble = document.createElement('p'); bubble.className = 'ghost-bubble hand'; bubble.textContent = t('ghostTip');
  bubble.style.left = Math.min(innerWidth - 300, grab.x + 40) + 'px'; bubble.style.top = Math.max(70, grab.y - 120) + 'px';
  document.body.append(hand, bubble);

  // Trajet : arrive du bas, « attrape » la fiche (petite pression), la tire, puis va tapoter « Vue de détail ».
  const at = (p, s = 1) => `translate(${p.x - 18}px, ${p.y - 8}px) scale(${s})`;
  anim = hand.animate([
    { transform: at({ x: innerWidth * 0.7, y: innerHeight + 60 }), opacity: 0 },
    { transform: at(grab), opacity: 1, offset: 0.25 },
    { transform: at(grab, 0.85), offset: 0.32 },
    { transform: at(drop, 0.85), offset: 0.5 },
    { transform: at(drop), offset: 0.56 },
    { transform: at(tap), offset: 0.75 },
    { transform: at(tap, 0.8), offset: 0.8 },
    { transform: at(tap), opacity: 1, offset: 0.86 },
    { transform: at(tap), opacity: 0 }
  ], { duration: 5200, easing: 'ease-in-out' });
  o.el.classList.add('ghost-target');
  anim.onfinish = () => { stopDemo(); arm(); };
}

function stopDemo() {
  anim?.cancel(); anim = null;
  hand?.remove(); bubble?.remove(); hand = bubble = null;
  document.querySelectorAll('.ghost-target').forEach((el) => el.classList.remove('ghost-target'));
}

export const ghostTarget = () => $('.ghost-target');
