// Traduction FR/EN. Les textes d'interface sont dans data/i18n.json,
// les textes de contenu sont des objets { fr, en } dans profile.json et projects.json.

import { state } from './store.js';

/** Texte d'interface. `vars` remplace les {n} éventuels. */
export function t(key, vars) {
  const d = state.data.i18n[state.lang] || state.data.i18n.fr;
  let s = d[key] ?? state.data.i18n.fr[key] ?? key;
  if (vars && typeof s === 'string') for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

/** Contenu bilingue : { fr, en } → texte dans la langue courante (repli sur le français). */
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : o[state.lang] ?? o.fr ?? '');
