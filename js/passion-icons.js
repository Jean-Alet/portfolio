// Icônes des passions : tracés au trait, style plan (encre + un accent jaune).
// Dessins originaux, aucun logo ni symbole de marque. Animées au survol de la carte.
const S = (body) => `<svg class="pi" viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const PASSION_ICONS = {
  // Ballon de volley qui rebondit sur une ligne de sol, avec son ombre.
  volleyball: S(`
    <g class="pi-bounce">
      <circle cx="48" cy="40" r="24"/>
      <path d="M48 40Q47 26 58 18"/>
      <path d="M41 39Q42 25 51 16.5"/>
      <path d="M48 40Q35 43 27 55" class="pi-accent"/>
      <path d="M52 46Q40 51 34 61"/>
      <path d="M48 40Q59 46 70 50"/>
      <path d="M44 33Q58 36 71 33"/>
    </g>
    <ellipse class="pi-shadow" cx="48" cy="82" rx="16" ry="3"/>
    <path d="M14 84h68" stroke-dasharray="3 5"/>`),
  // Disque vinyle qui tourne, bras de lecture.
  music: S(`
    <g class="pi-spin">
      <circle cx="44" cy="50" r="30"/>
      <circle cx="44" cy="50" r="22" stroke-dasharray="2 4"/>
      <circle cx="44" cy="50" r="15" stroke-dasharray="1 5"/>
      <circle cx="44" cy="50" r="7" class="pi-accent"/>
      <path d="M44 36v4"/>
    </g>
    <path d="M84 14v26l-14 14" />
    <rect x="64" y="52" width="8" height="6" rx="1" transform="rotate(45 68 55)"/>`),
  // Page de manga : cases et bulle de dialogue qui « parle ».
  manga: S(`
    <rect x="16" y="12" width="64" height="72" rx="2"/>
    <path d="M16 40h64M48 40v44M16 62h32"/>
    <g class="pi-pop">
      <path d="M26 18h28a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H38l-6 5v-5h-6a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6z" class="pi-accent"/>
      <path d="M30 26h18" />
    </g>
    <path d="M56 70l8-14 8 14" />
    <path d="M24 50l6 6 8-10"/>`),
  // Deux cartes à jouer : celle de devant s'« engage » (tourne d'un quart).
  cards: S(`
    <rect x="18" y="20" width="36" height="52" rx="4" transform="rotate(-10 36 46)"/>
    <g class="pi-tap">
      <rect x="40" y="22" width="36" height="52" rx="4"/>
      <rect x="45" y="27" width="26" height="20" rx="1"/>
      <path d="M58 52l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" class="pi-accent"/>
    </g>`),
  // Étiquette de prix avec flèches de réemploi qui tournent.
  secondhand: S(`
    <path d="M14 46V18a4 4 0 0 1 4-4h28l36 36-32 32z"/>
    <circle cx="28" cy="28" r="5"/>
    <g class="pi-spin pi-loop">
      <path d="M44 50a12 12 0 0 1 20-8" class="pi-accent"/>
      <path d="M64 36v6h-6" class="pi-accent"/>
      <path d="M64 58a12 12 0 0 1-20 8"/>
      <path d="M44 72v-6h6"/>
    </g>`)
};
