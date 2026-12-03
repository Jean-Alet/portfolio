#!/bin/sh
# Regroupe les modules JavaScript en un seul fichier classique par site.
# Pourquoi : les navigateurs refusent les modules ES quand on ouvre index.html en double-cliquant (file://).
# À relancer seulement après une modification du code dans js/ ou plan/js/ (pas pour le texte : il est dans data/*.js).
# Nécessite bun (https://bun.sh) ou esbuild.
set -e
cd "$(dirname "$0")"
bun build js/eportfolio.js --outfile js/eportfolio.bundle.js --format iife --target browser
bun build plan/js/main.js --outfile plan/js/main.bundle.js --format iife --target browser
