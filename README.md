# Jean Alet — e-Portfolio (CAM L3 FISA, Module 1)

Deux sites dans le même dépôt :

| Chemin | Rôle |
|---|---|
| `/` (racine) | **L'e-portfolio noté** : six planches (Welcome, Projects, Career, Mobility, Passions, Civic Engagement) + une planche bonus. |
| `/plan/` | **Le plan interactif « blueprint »** (bonus), atteint depuis la planche 7 et le pied de page. Voir `plan/README.md`. |

## Remplir le contenu

Tout le texte de l'e-portfolio est dans **`data/portfolio.js`** (ouvre-le avec un éditeur de texte, modifie le texte entre guillemets, garde les virgules et les accolades).

- Toute valeur qui commence par `TODO:` s'affiche comme une case jaune « TO COMPLETE » et est comptée dans le pied de page (« Draft: N items to complete »). Cliquer ce compteur liste tout ce qui reste, onglet par onglet. **Objectif : zéro avant le 3 décembre 2026, 18 h.**
- Une ligne réelle suivie d'un `TODO:` (ex. « Before N7… TODO: … ») affiche la partie réelle et une case pour la suite.
- Photos : dépose-les dans `assets/photos/` et écris le chemin dans le champ `photo` / `src` correspondant.
- Documents : dépose `cv-en.pdf`, `cv-fr.pdf`, `cover-letter-en.pdf`, `lettre-fr.pdf`, `job-ad.pdf` dans `assets/docs/`. Un fichier absent est signalé « missing » et compté dans les TODO.
- Vidéo du pitch : partage-la sur Google Drive en « Tous les utilisateurs disposant du lien », puis colle le lien normal dans `welcome.pitch.video` : le site le transforme en lecteur.

## Ouvrir le site

Double-clique simplement sur `index.html` : le site marche directement depuis le disque, sans serveur.
(Seule différence hors ligne : le site ne peut pas vérifier si les PDF existent, donc il ne les marque pas « missing ».)

## Modifier le code (pas le texte)

Le navigateur charge `js/eportfolio.bundle.js` et `plan/js/main.bundle.js`, qui regroupent les modules de `js/` et `plan/js/`.
Après une modification du **code**, relance `./build.sh` (nécessite [bun](https://bun.sh)). Pour le **texte**, rien à relancer : il est lu dans `data/*.js`.

## Avant le rendu (grille CAM)

- [ ] Compteur « Draft » à zéro (plus aucun texte bouche-trou).
- [ ] Career : offre réelle + CV + lettre adaptés, **EN et FR**, visibles ; LinkedIn à jour (poste actuel = apprenti) ; deux entretiens My Job Glasses rédigés (qui, pourquoi, ce que tu as appris — hors famille, maître d'apprentissage et équipe).
- [ ] Mobility : trois projets (destination, raisons, lien avec l'employeur).
- [ ] Tes propres photos, la première personne, une même UVP partout (site, CV, lettre, LinkedIn, pitch).
- [ ] Chaque lien testé **depuis un autre appareil** (téléphone en 4G) : PDF, vidéo Drive, LinkedIn, GitHub.
- [ ] Pitch de 3 min ± 30 s, parlé, ni lu ni récité, déposé avec le portfolio sur Moodle.

## Déploiement (GitHub Pages)

Même procédure que dans `plan/README.md` : pousse le dépôt, Settings → Pages → branche `main`, dossier `/ (root)`.
L'e-portfolio est servi à la racine, le plan à `…/plan/`.
