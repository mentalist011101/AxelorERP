#!/bin/sh
# General Sans (Indian Type Foundry, licence ITF Free Font) : usage commercial et auto-hébergement permis,
# mais PAS la redistribution, y compris dans un dépôt public. Les fichiers ne sont donc pas commités :
# ce script les télécharge depuis Fontshare dans public/fonts/ (ignoré par git), sans les modifier.
set -e
cd "$(dirname "$0")/.."
[ -f public/fonts/GeneralSans-Regular.woff2 ] && [ -f public/fonts/GeneralSans-Semibold.woff2 ] && exit 0
mkdir -p public/fonts
tmp=$(mktemp -d)
curl -fsSL -m 120 -o "$tmp/gs.zip" "https://api.fontshare.com/v2/fonts/download/general-sans"
for w in Regular Semibold; do
  unzip -o -j -q "$tmp/gs.zip" "GeneralSans_Complete/Fonts/WEB/fonts/GeneralSans-$w.woff2" -d public/fonts
done
rm -rf "$tmp"
echo "General Sans : Regular et Semibold dans public/fonts/"
