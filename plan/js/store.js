// État global de l'application + bus d'événements.
// Chaque module lit l'état et écoute les événements qui le concernent : aucun module n'en appelle un autre « en dur »
// pour des mises à jour d'affichage, ce qui évite les dépendances circulaires.

import { store } from './util.js';

export const state = {
  lang: 'fr',
  tool: 'select',            // select | hand | measure | pencil
  tracing: false,            // papier calque posé ?
  sound: false,              // bruitages, désactivés par défaut
  music: false,              // musique d'ambiance, désactivée par défaut
  gameUnlocked: false,       // mini-jeu caché jusqu'à l'easter egg
  gravity: false,            // les objets tombent
  archive: false,            // easter egg « 1987 » : tirage d'archive
  tidy: false,               // plan rangé ?
  revision: 0,               // index de la révision affichée (dernière par défaut, fixé au chargement)
  bom: null,                 // compétence sélectionnée dans la nomenclature
  layers: { projects: true, identity: true, timeline: true, bom: true, contact: true, game: true, notes: true, dims: true, grid: true },
  data: null                 // { profile, projects, i18n } chargé au démarrage
};

const bus = new EventTarget();
export const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
export const on = (name, fn) => bus.addEventListener(name, (e) => fn(e.detail));

/** Préférences qu'on retrouve d'une visite à l'autre (si le navigateur le permet). */
export function loadPrefs() {
  const p = store.get('jalet-prefs', {});
  if (p.lang === 'fr' || p.lang === 'en') state.lang = p.lang;
  if (typeof p.sound === 'boolean') state.sound = p.sound;
  if (typeof p.music === 'boolean') state.music = p.music;
}
// Le mini-jeu n'est pas mémorisé : il redevient secret à chaque visite.
export function savePrefs() { store.set('jalet-prefs', { lang: state.lang, sound: state.sound, music: state.music }); }
