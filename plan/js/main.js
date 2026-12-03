// Point d'entrée : charge les données, construit chaque partie, branche le routage par #ancre.

import { state, loadPrefs, savePrefs, emit, on } from './store.js';
import { loadData } from './data.js';
import { t } from './i18n.js';
import { $, reducedMotion } from './util.js';
import { computeLayout, homeRect } from './layout.js';
import { renderWorld, getLayout, measureObjects, areaRect } from './plan.js';
import { initCamera, apply, flyTo } from './camera.js';
import { initInteract, setTidy } from './interact.js';
import { renderToolbar, initToolbar, applyLayers, toast, fitAll, renderStatus } from './toolbar.js';
import { renderMinimap } from './minimap.js';
import { renderTimeline, renderCartouche, defaultRevision } from './timeline.js';
import { renderBom } from './bom.js';
import { renderContact } from './contact.js';
import { renderGame, initEasterEgg } from './game.js';
import { initEggs, sudoChaos } from './eggs.js';
import { initGhost } from './ghost.js';
import { initAchievements, renderVisa } from './achievements.js';
import { initPalette, openPalette } from './palette.js';
import { initDetail, openDetail, openId } from './detail.js';
import { renderRecruiter, initRecruiter, showRecruiter } from './recruiter.js';
import { setTool, setTracing, clearInk } from './tools.js';
import { playIntro } from './intro.js';
import * as sound from './sound.js';
import { resumeOnGesture, setMusic, isPlaying, BEAT_SECONDS } from './music.js';

const actions = {
  openPalette,
  setLang,
  tidy: () => setTidy(!state.tidy),
  fit: fitAll,
  tracing: () => { setTracing(!state.tracing); toast(state.tracing ? t('tracingHint') : t('tracing')); },
  tool: setTool,
  sound: () => { state.sound = !state.sound; savePrefs(); renderToolbar(); toast(state.sound ? t('soundOn') : t('soundOff')); },
  print,
  closeRecruiter,
  sudo: () => sudoChaos(toast)
};

function renderAll() {
  document.documentElement.lang = state.lang;
  $('.skip').textContent = t('skip');
  $('#viewport').setAttribute('aria-label', t('planLabel'));
  renderToolbar();
  renderWorld($('#world'), getLayout() || computeLayout(state.data.projects));
  renderTimeline();
  renderCartouche();
  renderVisa();
  renderBom();
  renderContact();
  renderGame();
  renderMinimap();
  renderRecruiter();
  applyLayers();
  renderStatus();
  setTracing(state.tracing);
  $('#app').classList.toggle('game-unlocked', state.gameUnlocked);
  syncTape();
  measureObjects();   // en dernier : nomenclature, contact et jeu ont maintenant leur contenu
}

/** Lecteur de cassette du plan : bobines qui tournent, bouton Lecture / Stop. */
function syncTape() {
  const o = $('[data-id="tape"]'); if (!o) return;
  const playing = state.music && isPlaying();
  o.classList.toggle('playing', playing);
  const b = o.querySelector('.tape-btn');
  b.textContent = playing ? '■ ' + t('stop') : '▶ ' + t('play');
  b.setAttribute('aria-pressed', String(playing));
  b.setAttribute('aria-label', `${t('music')} : ${playing ? t('stop') : t('play')}`);
  o.querySelector('.tape-state').textContent = playing ? t('tapePlaying') : t('tapeStopped');
}

function setLang(lang) {
  state.lang = lang;
  savePrefs();
  const reopen = openId();
  renderAll();
  if (reopen) { $('#detail').close(); openDetail(reopen); }
  toast(lang === 'fr' ? 'Français' : 'English');
}

function print() {
  if (!state.recruiter) showRecruiter(true);
  try { window.print(); } catch { /* bloqué dans certains cadres */ }
  toast(t('printBlocked'));
}

function closeRecruiter() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  showRecruiter(false);
  apply();
  $('#viewport').focus({ preventScroll: true });
}

/** Routage par ancre : #recruteur, #projet-<id>, #contact. */
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'recruteur') { showRecruiter(true); return; }
  if (state.recruiter) { showRecruiter(false); apply(); }
  if (h.startsWith('projet-')) { openDetail(h.slice(7)); return; }
  if (h === 'contact') goContact();
}

function goContact() {
  const z = areaRect('contact');
  flyTo(z, { pad: 40, maxScale: 1 }).then(() => $('#z-contact input')?.focus({ preventScroll: true }));
  sound.whoosh();
}

async function start() {
  loadPrefs();
  try {
    state.data = await loadData();
  } catch (err) {
    $('#app').innerHTML = `<p class="load-error">Impossible de charger les données du portfolio (${String(err.message)}). Si vous ouvrez le fichier en local, lancez un petit serveur : <code>python3 -m http.server</code>.</p>`;
    return;
  }
  state.revision = defaultRevision();
  const layout = computeLayout(state.data.projects);
  renderWorld($('#world'), layout);   // premier rendu pour fixer la mise en page
  const vp = $('#viewport');
  initCamera(vp, $('#world'));
  renderAll();

  initInteract(vp);
  initToolbar(actions);
  initPalette(actions);
  initDetail();
  initRecruiter(actions);
  resumeOnGesture();
  on('music', syncTape);
  initEggs(toast);
  initGhost(toast);
  initAchievements(toast, () => {
    flyTo(areaRect('cartouche'), { pad: 120, maxScale: 1 });
  });

  // Musique réactive : bobines et engrenages au tempo, la grille « respire » sur chaque temps.
  $('#app').style.setProperty('--beat', BEAT_SECONDS + 's');
  on('music', (v) => $('#app').classList.toggle('music-on', !!v && isPlaying()));
  on('beat', (strong) => {
    if (reducedMotion()) return;
    const f = $('#beatflash');
    f.classList.remove('on', 'strong'); void f.offsetWidth;
    f.classList.add('on'); if (strong) f.classList.add('strong');
  });
  initEasterEgg(() => {
    setTool('select');   // « ping » commence par P, qui avait activé le crayon
    renderToolbar();   // le calque « Mini-jeu » apparaît dans la liste
    renderMinimap();
    toast(t('eggFound'));
    setTimeout(() => {
      measureObjects();
      flyTo(areaRect('game'), { pad: 40, maxScale: 1 }).then(() => $('#z-game .g-tile[tabindex="0"]')?.focus({ preventScroll: true }));
      sound.whoosh();
    }, 350);
  });

  // Un conteneur overflow:hidden défile quand même si un élément reçoit le focus : on annule, la caméra s'en charge.
  vp.addEventListener('scroll', () => { vp.scrollTop = 0; vp.scrollLeft = 0; });

  // Délégation des clics dans le plan.
  $('#world').addEventListener('click', (e) => {
    const mb = e.target.closest('[data-music]');
    if (mb) { setMusic(!(state.music && isPlaying())).then(() => toast(state.music ? t('musicOn') : t('musicOff'))); return; }
    const open = e.target.closest('[data-open]');
    if (open) { openDetail(open.dataset.open, open); return; }
    const fly = e.target.closest('[data-fly="contact"]');
    if (fly) { e.preventDefault(); goContact(); }
  });
  vp.addEventListener('dblclick', (e) => { if (state.tool === 'pencil') { e.preventDefault(); clearInk(); } });
  window.addEventListener('resize', () => { apply(); renderMinimap(); });
  window.addEventListener('hashchange', route);
  // Hauteurs réelles des objets une fois les polices chargées (pour l'aimantation et les rebonds).
  document.fonts?.ready.then(() => { measureObjects(); emit('objects', null); });
  measureObjects();
  emit('objects', null);

  // Vue de départ : sur téléphone, la vue recruteur ; sinon le plan avec son intro.
  const home = homeRect(layout);
  const W = layout.world;
  if (!location.hash && window.innerWidth < 760) { flyTo(home, { duration: 0, pad: 10 }); showRecruiter(true); return; }
  if (location.hash) { flyTo(home, { duration: 0, pad: 10, maxScale: 1 }); route(); return; }
  flyTo({ x: 0, y: 0, w: W.w, h: W.h }, { duration: 0, pad: 10 });
  playIntro(() => flyTo(home, { pad: 10, maxScale: 1, duration: 1400 }));
}

start();
