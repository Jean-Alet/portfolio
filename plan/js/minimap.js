// Mini-carte : vue d'ensemble du plan avec un rectangle « vous êtes ici ». Cliquer ou glisser déplace la vue.
// Doublon visuel de la palette (Ctrl+K) et des zones : elle est masquée aux lecteurs d'écran.

import { on, state } from './store.js';
import { cam, vpSize, apply } from './camera.js';
import { objects, getLayout } from './plan.js';
import { $ } from './util.js';

const MW = 180;
let k = 1, svg, view, objG;

export function renderMinimap() {
  const L = getLayout(), box = $('#minimap');
  k = MW / L.world.w;
  const H = Math.round(L.world.h * k);
  box.setAttribute('aria-hidden', 'true');
  const zones = Object.entries(L.zones).filter(([k]) => k !== 'game' || state.gameUnlocked).map(([, z]) => z).map((z) => `<rect class="mm-zone" x="${z.x * k}" y="${z.y * k}" width="${z.w * k}" height="${z.h * k}"/>`).join('');
  box.innerHTML = `<svg width="${MW}" height="${H}" viewBox="0 0 ${MW} ${H}">
    <rect class="mm-sheet" x="0.5" y="0.5" width="${MW - 1}" height="${H - 1}"/>${zones}<g class="mm-objs"></g><rect class="mm-view"/></svg>`;
  svg = box.querySelector('svg'); view = box.querySelector('.mm-view'); objG = box.querySelector('.mm-objs');
  drawObjects(); drawView();

  let dragging = false;
  const go = (e) => {
    const r = svg.getBoundingClientRect();
    const wx = (e.clientX - r.left) / k, wy = (e.clientY - r.top) / k;
    const { w, h } = vpSize();
    cam.x = w / 2 - wx * cam.s; cam.y = h / 2 - wy * cam.s; apply();
  };
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); go(e); });
  svg.addEventListener('pointermove', (e) => { if (dragging) go(e); });
  svg.addEventListener('pointerup', () => { dragging = false; });
}

function drawObjects() {
  if (!objG) return;
  objG.innerHTML = [...objects.values()].filter((o) => o.el.offsetParent).map((o) =>
    `<rect class="${o.project ? 'mm-proj' : 'mm-obj'}${o.el.classList.contains('hl') ? ' hl' : ''}" x="${o.x * k}" y="${o.y * k}" width="${o.w * k}" height="${o.h * k}"/>`).join('');
}

function drawView() {
  if (!view) return;
  const { w, h } = vpSize();
  view.setAttribute('x', (-cam.x / cam.s) * k);
  view.setAttribute('y', (-cam.y / cam.s) * k);
  view.setAttribute('width', (w / cam.s) * k);
  view.setAttribute('height', (h / cam.s) * k);
}

on('camera', drawView);
on('objects', drawObjects);
on('highlight', drawObjects);
