// Mise en page du plan, en coordonnées « monde » (1 unité = 1 px à l'échelle 1:1, affichée comme 1 mm).
// Tout est calculé à partir du nombre de projets : un projet ajouté dans le JSON trouve sa place tout seul.

export const SIZES = {
  note: { w: 300, h: 210 },
  photo: { w: 220, h: 310 },
  school: { w: 330, h: 170 },
  badge: { w: 230, h: 220 },
  sticker: { w: 160, h: 160 },
  tape: { w: 300, h: 250 },
  fiche: { w: 300, h: 450 }
};

const COLS = 5, GAP_X = 40, GAP_Y = 60;

export function computeLayout(projects) {
  const L = { zones: {}, objects: {} };

  // Colonne gauche : identité puis projets (qui grandit vers le bas).
  L.zones.identity = { x: 60, y: 90, w: 1740, h: 680 };
  L.title = { x: 90, y: 140 };
  const o = L.objects;
  // Le grand nom occupe la gauche de la zone ; les objets d'identité sont posés à droite, un peu de travers.
  o.photo = { x: 1000, y: 120, r: 4, ...SIZES.photo };
  o.note = { x: 1260, y: 150, r: -3, ...SIZES.note };
  o.sticker = { x: 1610, y: 150, r: 0, ...SIZES.sticker };
  o.school = { x: 1000, y: 465, r: -2, ...SIZES.school };
  o.badge = { x: 1400, y: 410, r: 5, ...SIZES.badge };
  o.tape = { x: 90, y: 500, r: -2, ...SIZES.tape };   // lecteur de la musique d'ambiance

  const rows = Math.max(1, Math.ceil(projects.length / COLS));
  const py = 860;
  L.zones.projects = { x: 60, y: py, w: 1740, h: 70 + rows * (SIZES.fiche.h + GAP_Y) };
  projects.forEach((p, i) => {
    const c = i % COLS, r = Math.floor(i / COLS);
    // Petit désordre déterministe : chaque fiche est légèrement de travers, toujours de la même façon.
    const rot = [3, -4, 2, -2, 5, -3][i % 6];
    o[p.id] = { x: 90 + c * (SIZES.fiche.w + GAP_X), y: py + 70 + r * (SIZES.fiche.h + GAP_Y), r: rot, ...SIZES.fiche, project: true };
  });

  // Zone F : mini-jeu, sous les projets (se décale si on ajoute des projets).
  L.zones.game = { x: 60, y: L.zones.projects.y + L.zones.projects.h + 90, w: 900, h: 520 };
  o.game = { x: 60, y: L.zones.game.y, r: 0, w: 900, h: 520, panel: true };

  // Colonne droite : parcours, nomenclature, contact.
  const rx = 1960, rw = 1000;
  L.zones.timeline = { x: rx, y: 90, w: rw, h: 680 };
  const skillCount = new Set([...projects.flatMap((p) => p.stack)]).size;
  const bomH = 150 + Math.max(skillCount, 4) * 41;
  L.zones.bom = { x: rx, y: 860, w: rw, h: bomH };
  L.zones.contact = { x: rx, y: 860 + bomH + 70, w: rw, h: 640 };

  // Nomenclature et contact sont des feuilles déplaçables, posées sur leur emplacement d'origine.
  o.bom = { x: rx, y: L.zones.bom.y, r: 0, w: rw, h: bomH, panel: true };
  o.contact = { x: rx, y: L.zones.contact.y, r: 0, w: rw, h: 640, panel: true };

  const bottom = Math.max(L.zones.game.y + L.zones.game.h, L.zones.contact.y + L.zones.contact.h);
  L.world = { w: rx + rw + 80, h: bottom + 300 };
  L.cartouche = { x: L.world.w - 560, y: L.world.h - 290, w: 500, h: 250 };

  // « Rangé » : orientation nulle, positions alignées sur la grille.
  for (const v of Object.values(o)) { v.home = { x: v.x, y: v.y, r: v.r }; v.tidy = { x: Math.round(v.x / 20) * 20, y: Math.round(v.y / 20) * 20, r: 0 }; }
  return L;
}

/** Rectangle englobant de la vue d'accueil : identité + première rangée de projets. */
export function homeRect(L) {
  const z = L.zones;
  // Sur petit écran, on cadre seulement le nom et l'accroche : le reste se découvre en se déplaçant.
  if (window.innerWidth < 760) return { x: L.title.x - 20, y: L.title.y - 20, w: 900, h: 460 };
  return { x: z.identity.x - 20, y: z.identity.y - 20, w: z.identity.w + 40, h: z.projects.y + 70 + SIZES.fiche.h - z.identity.y + 60 };
}
