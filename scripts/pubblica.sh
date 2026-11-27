#!/bin/sh
# Compila l'app e la pubblica su GitHub Pages (ramo gh-pages).
set -e
cd "$(dirname "$0")/.."
npm run build
touch dist/.nojekyll
REMOTO=$(git remote get-url origin)
VERSIONE=$(git rev-parse --short HEAD)
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Pubblica $VERSIONE"
git push -q -f "$REMOTO" gh-pages
rm -rf .git
echo "Pubblicato: versione $VERSIONE"
