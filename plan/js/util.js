// Petites fonctions partagées par tous les modules.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Échappe le texte avant de l'insérer dans du HTML (les données JSON ne sont jamais injectées brutes). */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Préférence « réduire les animations » du système, suivie en direct. */
const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => rm.matches;

/** localStorage peut être absent ou lever une erreur (navigation privée, iframe) : on ne casse jamais. */
export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignoré */ } }
};

/** Normalise une chaîne pour la recherche : minuscules, sans accents. */
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Mois « 2025-11 » → nombre comparable. */
export const monthNum = (ym) => { const [y, m] = String(ym).split('-').map(Number); return y * 12 + (m || 1) - 1; };
