// Easter eggs :
//  - « 1987 » tapé au clavier : le plan devient un vieux tirage d'archive (papier jauni, trait violet de diazo,
//    taches et pliures) et la musique passe en cassette usée. Retaper « 1987 » revient au bleu.
//  - « sudo rm -rf / » dans la palette Ctrl+K, ou simplement « sudo » tapé sur le plan : le plan tremble, tout tombe, un tampon « NICE TRY » s'imprime,
//    puis chaque objet reprend sa place.

import { state, emit } from './store.js';
import { t } from './i18n.js';
import { $, reducedMotion } from './util.js';
import { setArchive } from './music.js';
import { setGravity, shakeAll, setTidy } from './interact.js';
import { fitAll } from './toolbar.js';
import * as sound from './sound.js';

export function initEggs(toast) {
  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || state.recruiter) return;
    typed = (typed + e.key.toLowerCase()).slice(-8);
    if (typed.endsWith('1987')) { typed = ''; toggleArchive(toast); }
    // « sudo » tapé directement sur le plan marche aussi : utile quand Ctrl+K est capturé par le navigateur
    // ou par la page qui affiche le site (le raccourci n'arrive alors jamais jusqu'au plan).
    else if (typed.endsWith('sudo')) { typed = ''; sudoChaos(toast); }
  });
}

export function toggleArchive(toast) {
  state.archive = !state.archive;
  $('#app').classList.toggle('archive', state.archive);
  setArchive(state.archive);
  sound.stamp();
  toast(state.archive ? t('archiveOn') : t('archiveOff'));
  if (state.archive) emit('achieve', 'egg');
}

let chaosRunning = false;
export function sudoChaos(toast) {
  if (chaosRunning) return;
  chaosRunning = true;
  emit('achieve', 'egg');
  const app = $('#app');
  const stamp = document.createElement('div');
  stamp.className = 'nicetry';
  stamp.setAttribute('role', 'status');
  stamp.innerHTML = `<span>${t('niceTry')}</span><small>${t('niceTrySub')}</small>`;

  if (reducedMotion()) {           // version calme : seulement le tampon
    document.body.appendChild(stamp); sound.stamp();
    setTimeout(() => { stamp.remove(); chaosRunning = false; }, 2200);
    return;
  }
  toast(t('sudoRunning'));
  fitAll();
  app.classList.add('quake');
  setTimeout(() => { setGravity(true); shakeAll(30); }, 700);
  setTimeout(() => app.classList.remove('quake'), 1300);
  setTimeout(() => { document.body.appendChild(stamp); sound.stamp(); }, 2600);
  setTimeout(() => { setTidy(false); }, 4000);                   // tout reprend sa place (et la gravité s'arrête)
  setTimeout(() => { stamp.remove(); chaosRunning = false; }, 4600);
}
