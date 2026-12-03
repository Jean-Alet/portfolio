// Chargement des données. Ajouter un projet = ajouter un objet dans data/projects.js, sans toucher au code.
// Les données sont dans des fichiers .js (window.PLAN_DATA) chargés par index.html : le site marche
// aussi bien en ligne qu'en ouvrant index.html directement depuis le disque.
export async function loadData() {
  const D = window.PLAN_DATA || {};
  if (!D.profile || !D.projects || !D.i18n) throw new Error('data/*.js not loaded');
  return { profile: D.profile, projects: D.projects, i18n: D.i18n };
}
