# Portfolio — Jean Alet (plan interactif « blueprint »)

Site statique : HTML, CSS et JavaScript (modules ES), **aucune dépendance**, aucune étape de build.
Le contenu (profil, projets, textes FR/EN) est dans `data/` : on ajoute un projet sans toucher au code.

## Lancer en local

Les données sont chargées avec `fetch()`, qui ne fonctionne pas en ouvrant `index.html` directement depuis le disque :

```bash
cd portfolio
python3 -m http.server 8000
# puis http://localhost:8000
```

## Arborescence

```
index.html            squelette, balises SEO / Open Graph, sortie <noscript>
css/
  base.css            couleurs, polices, boutons, accessibilité (focus, reduced-motion)
  plan.css            le plan : grille, zones, objets, fiches, outils, intro animée
  panels.css          barre d'outils, calques, mini-carte, palette Ctrl+K, vue de détail
  recruiter.css       vue recruteur (document clair)
  print.css           impression = CV d'une page
js/
  main.js             point d'entrée, routage (#recruteur, #projet-<id>, #contact)
  store.js            état global + bus d'événements (les modules ne s'appellent pas en dur)
  data.js / i18n.js   chargement JSON, traduction FR/EN
  layout.js           calcule la position de tout à partir du nombre de projets
  plan.js             construit le plan (zones, objets, fiches, vue éclatée)
  camera.js           zoom / déplacement (pan) / vol animé vers un élément
  interact.js         pointeur : glisser, lancer (inertie), aimantation, compas, réticule, pincer
  tools.js            mètre, crayon, papier calque
  toolbar.js          navigation « table à dessin » : cartouche compact, barre d'outils en bas avec échelle graphique, aide
  music.js            musique d'ambiance générative (Web Audio), pilotée par le lecteur de cassette posé sur le plan
  minimap.js          mini-carte
  palette.js          palette de commandes Ctrl+K (ARIA combobox)
  project-icons.js    icônes animées des fiches (SVG + CSS)
  detail.js           vue de détail : iris, schéma d'archi tracé, versions, avant/après
  bom.js              nomenclature = filtre par compétence
  timeline.js         engrenage du parcours + révisions du cartouche
  contact.js          bon de commande
  eggs.js             easter eggs « 1987 » (tirage d'archive) et « sudo rm -rf / » (palette)
  ghost.js            visiteur fantôme : main qui montre quoi faire après 20 s d'inactivité
  achievements.js     carnet de visite et tampon final « PLAN APPROUVÉ »
  game.js             mini-jeu « Routage » : tourner les câbles pour relier les postes au serveur
  recruiter.js        vue recruteur
  sound.js            sons synthétisés (Web Audio), désactivés par défaut
  intro.js, icons.js, util.js
data/
  profile.js        identité, parcours, compétences, notes cachées
  projects.js       les projets (exemples fictifs à remplacer)
  i18n.js           textes d'interface FR / EN
assets/
  favicon.svg, og-image.png, cv-jean-alet.pdf (à ajouter)
```

## Ajouter ou modifier un projet

Ajoute un objet dans `data/projects.js`. Champs :

| Champ | Obligatoire | Rôle |
|---|---|---|
| `id` | oui | identifiant court, sans espace (`orbite`) — sert aussi à l'URL `#projet-orbite` |
| `name`, `date` (`"2025-11"`) | oui | nom affiché, date (sert aux révisions de la frise) |
| `kind`, `pitch`, `problem`, `role`, `result` | oui | textes `{ "fr": "...", "en": "..." }` |
| `stack` | oui | liste de technos ; alimente la nomenclature automatiquement |
| `links.repo`, `links.demo` | non | liens (laisser `""` si absent) |
| `icon` | non | icône animée de la fiche : `stack` (pile de couches, vue éclatée), `vision`, `radar`, `database`, `chat` |
| `layers` | oui | 2 à 4 couches (libellés au survol, pile de l'icône `stack`, section « vue éclatée » du détail) |
| `architecture` | non | `nodes` (x de 0 à 600, y de 0 à 260) + `edges` : le schéma tracé |
| `versions` | non | pile de versions `{ v, date, note, image }` |
| `beforeAfter` | non | `{ label, before, after }` (chemins d'images) ou `null` |
| `secret` | non | note visible seulement avec le papier calque |

Images : mets-les dans `assets/img/` et indique le chemin (`"assets/img/orbite-v2.png"`). Sans image, un aplat hachuré s'affiche.

Le plan se réorganise seul : 5 fiches par rangée, la zone grandit vers le bas.

## Avant le rendu (checklist)

- [ ] Remplacer les projets d'exemple et retirer la ligne `sampleNotice` de `profile.js` (ou la vider).
- [ ] Mettre le vrai e-mail, GitHub, LinkedIn dans `profile.js`, et le CV dans `../assets/docs/cv-en.pdf`.
- [ ] Ajouter ta photo (remplacer le cadre barré dans `js/plan.js`, objet `photo`) si tu le souhaites.
- [ ] Formulaire : créer un formulaire gratuit sur formspree.io et coller son URL dans `contactEndpoint`. Sans URL, le formulaire propose de copier le message ou d'écrire par e-mail (il n'affirme jamais avoir envoyé).
- [ ] `index.html` : remplacer `TON-COMPTE` dans les balises `og:url` / `og:image`, vérifier `description`.
- [ ] Régénérer `assets/og-image.png` (capture 1200×630 du plan) une fois les vrais projets en place.
- [ ] Tests : Chrome, Firefox, Safari ; téléphone (vue recruteur par défaut) ; navigation **uniquement au clavier** (Tab, Entrée, Échap, Ctrl+K) ; mode « réduire les animations » activé ; impression (Ctrl+P → CV) ; Lighthouse (Accessibilité, SEO, Performances).
- [ ] Vérifier les contrastes si tu changes les couleurs (texte ≥ 4,5:1).

## Déployer gratuitement sur GitHub Pages

1. Crée un dépôt public `portfolio` sur GitHub (ou `TON-COMPTE.github.io` pour avoir l'URL racine).
2. Envoie les fichiers :
   ```bash
   git init && git add . && git commit -m "Portfolio"
   git branch -M main
   git remote add origin https://github.com/TON-COMPTE/portfolio.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`, **Save**.
4. Après une minute : `https://TON-COMPTE.github.io/portfolio/`. Tous les chemins sont relatifs, rien à modifier.

Alternatives : Netlify ou Vercel (glisser-déposer le dossier, aucune configuration).

## Points à défendre à l'oral

- **Données séparées du code** : ajouter un projet = modifier un JSON ; la mise en page (`layout.js`), la nomenclature et la frise s'en déduisent.
- **Aucune librairie** : caméra, physique (inertie, rebonds, aimantation), schémas SVG et sons sont écrits à la main ; le site pèse quelques dizaines de Ko hors polices.
- **Musique générative** : aucun fichier audio ; un séquenceur en Web Audio programme nappes, basse, arpège en écho et batterie légère à 88 BPM (planification anticipée avec `ctx.currentTime`). Elle ne démarre qu'après un clic (règle des navigateurs), se met en pause quand l'onglet est caché, et le choix est mémorisé.
- **Navigation non conventionnelle mais accessible** : pas de barre d'onglets ; la barre d'outils du bas a des bulles d'aide et des raccourcis, le cartouche compact donne en un clic la vue recruteur et le CV. La musique est un objet du plan (cassette déplaçable).
- **Mini-jeu « Routage »** : la grille est un arbre couvrant aléatoire (parcours en profondeur), donc toujours soluble et sans boucle ; chaque case est ensuite tournée au hasard. La victoire est détectée par un parcours en largeur depuis le serveur. Jouable au clavier (flèches + Entrée), record mémorisé. **Caché par défaut** : la zone F s'affiche « accès restreint » ; on la déverrouille en tapant « ping » au clavier ou en cliquant trois fois sur la petite roue jaune du parcours (indice sous le papier calque). Il se recache à chaque nouvelle visite.
- **Gravité** (bouton de la barre) : chute, rebonds et empilement par collision de rectangles ; les grandes feuilles servent d'étagères. « Ranger le plan » remet tout en ordre.
- **Musique réactive** : le séquenceur prévient l'interface à chaque temps (`emit('beat')` programmé à l'heure exacte du son) ; engrenages, bobines et égaliseur tournent au tempo, la grille « respire » très discrètement sur le premier temps de chaque mesure.
- **Secrets** : taper « 1987 » transforme le plan en vieux tirage diazo (et la musique en cassette usée) ; « sudo rm -rf / » dans Ctrl+K fait tout tomber avant un tampon NICE TRY. Le visiteur fantôme apparaît après 20 s sans interaction (2 fois maximum).
- **Carnet de visite** (case VISA du cartouche) : 8 découvertes à cocher ; à la dernière, un tampon « PLAN APPROUVÉ — bon pour embauche » s'imprime sur le cartouche. Mémorisé dans le navigateur.
- **Crayon façon graphite** : trait jaune découpé en segments de longueur, d’épaisseur et d’opacité aléatoires, avec un pointillé irrégulier tiré au hasard (zones « effacées ») et un second passage décalé ; rien ne se répète, même sur un long dessin.
- **Architecture par événements** (`store.js`) : la mini-carte, la barre d'outils, etc. réagissent aux événements `camera`, `objects`, `tool`… sans dépendances circulaires.
- **Accessibilité** : lien d'évitement vers la version simple, tout est atteignable au clavier (la caméra suit le focus), palette ARIA combobox, engrenage `role="slider"`, dialogues natifs `<dialog>`, `prefers-reduced-motion` respecté (intro, inertie et paquets animés coupés), contrastes vérifiés.
- **Sorties de secours** : vue recruteur (lien permanent, défaut sur mobile), CV PDF, impression, `<noscript>`.
