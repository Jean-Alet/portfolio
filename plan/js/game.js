// Zone F : mini-jeu « Routage ». Le réseau est mélangé : on tourne les câbles pour relier tous les postes au serveur.
// Génération : un arbre couvrant aléatoire (parcours en profondeur) garantit qu'une solution existe toujours,
// puis chaque case est tournée au hasard. Victoire quand toutes les cases sont alimentées depuis le serveur.
// Jouable à la souris, au toucher et au clavier (flèches pour se déplacer, Entrée ou Espace pour tourner).

import { t } from './i18n.js';
import { $, esc, store, reducedMotion } from './util.js';
import { state, savePrefs, emit } from './store.js';
import * as sound from './sound.js';

const SIZES = { s: [5, 4], m: [7, 5], l: [9, 6] };
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // N, E, S, O (bits 1, 2, 4, 8)
const rotBits = (b, r) => { r %= 4; return ((b << r) | (b >> (4 - r))) & 15; };

let g = null;          // partie en cours : { cols, rows, cells: [{ base, rot, turns }], src, moves, t0, won, size }
let focus = 0, timer = null;

function newGame(size = g?.size || 'm') {
  const [cols, rows] = SIZES[size];
  const n = cols * rows, base = new Array(n).fill(0), seen = new Array(n).fill(false);
  const src = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  // Parcours en profondeur aléatoire depuis le serveur : chaque case est reliée une seule fois → arbre, sans boucle.
  const stack = [src]; seen[src] = true;
  while (stack.length) {
    const i = stack[stack.length - 1], x = i % cols, y = Math.floor(i / cols);
    const opts = [0, 1, 2, 3].filter((d) => { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx]; });
    if (!opts.length) { stack.pop(); continue; }
    const d = opts[Math.floor(Math.random() * opts.length)], j = (y + DIRS[d][1]) * cols + x + DIRS[d][0];
    base[i] |= 1 << d; base[j] |= 1 << ((d + 2) % 4); seen[j] = true; stack.push(j);
  }
  const cells = base.map((b) => ({ base: b, rot: Math.floor(Math.random() * 4), turns: 0 }));
  g = { cols, rows, cells, src, moves: 0, t0: null, won: false, size };
  if (powered().size === n) cells[(src + 1) % n].rot += 1;   // jamais résolu d'avance
  focus = src;
}

const conn = (c) => rotBits(c.base, c.rot);

/** Cases alimentées : parcours depuis le serveur, en ne suivant que les câbles qui se font face. */
function powered() {
  const on = new Set([g.src]), q = [g.src];
  while (q.length) {
    const i = q.shift(), x = i % g.cols, y = Math.floor(i / g.cols), c = conn(g.cells[i]);
    for (let d = 0; d < 4; d++) {
      if (!(c & (1 << d))) continue;
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows) continue;
      const j = ny * g.cols + nx;
      if (!on.has(j) && (conn(g.cells[j]) & (1 << ((d + 2) % 4)))) { on.add(j); q.push(j); }
    }
  }
  return on;
}

const bitsCount = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1) + ((b >> 3) & 1);
const dirNames = () => t('gameDirs');

function tileSVG(c, i) {
  const arms = [0, 1, 2, 3].filter((d) => c.base & (1 << d)).map((d) => {
    const [dx, dy] = DIRS[d];
    return `<path d="M32 32L${32 + dx * 32} ${32 + dy * 32}"/>`;
  }).join('');
  const kind = i === g.src ? 'src' : bitsCount(c.base) === 1 ? 'leaf' : 'node';
  const center = kind === 'src' ? '<rect x="20" y="20" width="24" height="24" class="g-src"/>'
    : kind === 'leaf' ? '<rect x="22" y="24" width="20" height="14" rx="2" class="g-leaf"/><path d="M28 42h8" class="g-thin"/>'
    : '<circle cx="32" cy="32" r="4" class="g-dot"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><g class="g-rot" style="transform:rotate(${(c.rot + c.turns * 4) * 90}deg)">${arms}${center}</g></svg>`;
}

export function renderGame() {
  if (!g) newGame('m');
  const best = store.get('jalet-route-best', {});
  const on = powered(), n = g.cells.length;
  const names = dirNames();
  $('#z-game').innerHTML = `
    <div class="game-head">
      <h3 class="cond">${esc(t('gameTitle'))}</h3>
      <p class="hand mute">${esc(t('gameHint'))}</p>
    </div>
    <div class="game-main">
      <div class="g-grid${g.won ? ' won' : ''}" role="group" aria-label="${esc(t('gameGrid'))}" style="--cols:${g.cols}">
        ${g.cells.map((c, i) => {
          const dirs = [0, 1, 2, 3].filter((d) => conn(c) & (1 << d)).map((d) => names[d]).join(', ');
          const role = i === g.src ? t('gameServer') : bitsCount(c.base) === 1 ? t('gameTerminal') : t('gameCable');
          return `<button type="button" class="g-tile${on.has(i) ? ' on' : ''}${i === g.src ? ' is-src' : ''}" data-i="${i}" tabindex="${i === focus ? 0 : -1}"
            aria-label="${esc(role)}, ${esc(t('gameRow'))} ${Math.floor(i / g.cols) + 1}, ${esc(t('gameCol'))} ${i % g.cols + 1} : ${esc(dirs)}. ${esc(on.has(i) ? t('gameOn') : t('gameOff'))}">${tileSVG(c, i)}</button>`;
        }).join('')}
      </div>
      <div class="g-side">
        <p class="g-stat"><span class="mute">${esc(t('gameLinked'))}</span><b class="mono">${on.size} / ${n}</b></p>
        <div class="g-meter" aria-hidden="true"><i style="width:${Math.round(on.size / n * 100)}%"></i></div>
        <p class="g-stat"><span class="mute">${esc(t('gameMoves'))}</span><b class="mono">${g.moves}</b></p>
        <p class="g-stat"><span class="mute">${esc(t('gameTime'))}</span><b class="mono g-time">${fmt(elapsed())}</b></p>
        <p class="g-stat"><span class="mute">${esc(t('gameBest'))}</span><b class="mono">${best[g.size] ? `${best[g.size].moves} · ${fmt(best[g.size].ms)}` : '—'}</b></p>
        <div class="g-size" role="group" aria-label="${esc(t('gameSize'))}">
          ${Object.keys(SIZES).map((k) => `<button type="button" class="btn-line" data-size="${k}" aria-pressed="${g.size === k}">${SIZES[k][0]}×${SIZES[k][1]}</button>`).join('')}
        </div>
        <button type="button" class="btn-solid g-new">${esc(t('gameNew'))}</button>
        <p class="g-status" role="status" aria-live="polite">${g.won ? esc(t('gameWon', { m: g.moves, s: fmt(elapsed()) })) : ''}</p>
      </div>
    </div>`;
  bind();
}

const elapsed = () => (g.t0 ? (g.won ? g.tEnd : performance.now()) - g.t0 : 0);
const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function bind() {
  const root = $('#z-game');
  root.querySelector('.g-grid').addEventListener('click', (e) => { const b = e.target.closest('.g-tile'); if (b) turn(Number(b.dataset.i)); });
  root.querySelector('.g-grid').addEventListener('keydown', onKey);
  root.querySelector('.g-new').addEventListener('click', () => { newGame(); renderGame(); sound.click(); });
  root.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => { newGame(b.dataset.size); renderGame(); sound.click(); }));
}

function turn(i) {
  if (g.won) return;
  if (!g.t0) { g.t0 = performance.now(); clearInterval(timer); timer = setInterval(tickTime, 1000); }
  const c = g.cells[i];
  c.rot += 1;
  if (c.rot === 4) { c.rot = 0; c.turns += 1; }   // l'angle affiché continue de croître : l'animation tourne toujours dans le même sens
  g.moves++;
  focus = i;
  sound.click(1.2);
  if (powered().size === g.cells.length) win();
  updateTiles();
}

/** Mise à jour sans tout reconstruire : l'animation de rotation reste fluide et le focus ne bouge pas. */
function updateTiles() {
  const on = powered(), n = g.cells.length, names = dirNames();
  document.querySelectorAll('#z-game .g-tile').forEach((b) => {
    const i = Number(b.dataset.i), c = g.cells[i];
    b.classList.toggle('on', on.has(i));
    b.tabIndex = i === focus ? 0 : -1;
    b.querySelector('.g-rot').style.transform = `rotate(${(c.rot + c.turns * 4) * 90}deg)`;
    const dirs = [0, 1, 2, 3].filter((d) => conn(c) & (1 << d)).map((d) => names[d]).join(', ');
    b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/:.*$/, `: ${dirs}. ${on.has(i) ? t('gameOn') : t('gameOff')}`));
  });
  const stats = document.querySelectorAll('#z-game .g-stat b');
  stats[0].textContent = `${on.size} / ${n}`; stats[1].textContent = g.moves;
  $('#z-game .g-meter i').style.width = Math.round(on.size / n * 100) + '%';
  if (g.won) renderGame();
}

function tickTime() { const el = $('#z-game .g-time'); if (el && g && !g.won) el.textContent = fmt(elapsed()); }

function win() {
  g.won = true; g.tEnd = performance.now(); clearInterval(timer);
  const best = store.get('jalet-route-best', {}), cur = { moves: g.moves, ms: elapsed() };
  if (!best[g.size] || cur.moves < best[g.size].moves || (cur.moves === best[g.size].moves && cur.ms < best[g.size].ms)) { best[g.size] = cur; store.set('jalet-route-best', best); }
  sound.stamp();
  emit('achieve', 'game');
  if (!reducedMotion()) setTimeout(() => $('#z-game .g-grid')?.classList.add('flow'), 50);
}

function onKey(e) {
  const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.cols, ArrowDown: g.cols }[e.key];
  if (k !== undefined) {
    e.preventDefault(); e.stopPropagation();
    const x = focus % g.cols;
    if ((k === -1 && x === 0) || (k === 1 && x === g.cols - 1)) return;
    const j = focus + k; if (j < 0 || j >= g.cells.length) return;
    focus = j; updateTiles();
    document.querySelector(`#z-game .g-tile[data-i="${j}"]`)?.focus({ preventScroll: true });
  }
}

/* ---------- Easter egg : la zone F est verrouillée ----------
   Deux façons de l'ouvrir : taper « ping » au clavier (hors champ de saisie),
   ou cliquer trois fois de suite sur le petit engrenage jaune du parcours (pour le tactile).
   Le jeu se recache à chaque nouvelle visite (rien n'est mémorisé). */
export function initEasterEgg(onUnlock) {
  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (state.gameUnlocked || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'ping') unlock(onUnlock);
  });
  let clicks = 0, last = 0;
  // « pointerdown » en phase de capture : l'engrenage capture le pointeur pour pouvoir tourner, le « click » ne viserait plus la petite roue.
  document.addEventListener('pointerdown', (e) => {
    if (state.gameUnlocked || !e.target.closest('.g-small')) return;
    const now = performance.now();
    clicks = now - last < 900 ? clicks + 1 : 1; last = now;
    if (clicks >= 3) unlock(onUnlock);
  }, true);
}

function unlock(onUnlock) {
  state.gameUnlocked = true;
  savePrefs();
  document.getElementById('app').classList.add('game-unlocked', 'game-reveal');
  setTimeout(() => document.getElementById('app').classList.remove('game-reveal'), 2400);
  sound.stamp();
  emit('gameUnlocked', true);
  onUnlock?.();
}
