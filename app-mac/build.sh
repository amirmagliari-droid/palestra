#!/bin/bash
# Costruisce «Palestra.app» per il Mac.
#   npm run app                 costruisce in app-mac/build/
#   npm run app -- --installa   e la mette in /Applicazioni e nel Dock
# L'app apre la versione pubblicata (GitHub Pages): non va ricostruita quando cambia il sito.
set -euo pipefail
cd "$(dirname "$0")"
BUILD="build"
APP="$BUILD/Palestra.app"
INSTALL="/Applications/Palestra.app"

mkdir -p "$BUILD"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
echo "→ compilo"
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos13.0" -framework AppKit -framework WebKit \
  Palestra.swift -o "$APP/Contents/MacOS/Palestra"

echo "→ icona"
rm -rf "$BUILD/AppIcon.iconset" && mkdir -p "$BUILD/AppIcon.iconset"
for d in 16 32 128 256 512; do
  sips -z $d $d icona-1024.png --out "$BUILD/AppIcon.iconset/icon_${d}x${d}.png" >/dev/null
  sips -z $((d*2)) $((d*2)) icona-1024.png --out "$BUILD/AppIcon.iconset/icon_${d}x${d}@2x.png" >/dev/null
done
iconutil -c icns "$BUILD/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"

sed -e "s|__BUILD__|$(date +%Y%m%d%H%M)|" Info.plist > "$APP/Contents/Info.plist"
printf 'APPL????' > "$APP/Contents/PkgInfo"
codesign --force --sign - "$APP" >/dev/null 2>&1
codesign --verify "$APP"
echo "✓ pronta: $APP"

if [ "${1:-}" = "--installa" ]; then
  if pgrep -xq Palestra; then osascript -e 'quit app "Palestra"' || true; sleep 1; fi
  rm -rf "$INSTALL"
  ditto "$APP" "$INSTALL"
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$INSTALL" >/dev/null 2>&1 || true
  if ! defaults read com.apple.dock persistent-apps 2>/dev/null | grep -q "Palestra.app"; then
    echo "→ aggiungo l'icona al Dock"
    defaults write com.apple.dock persistent-apps -array-add \
      "<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>file:///Applications/Palestra.app/</string><key>_CFURLStringType</key><integer>15</integer></dict></dict></dict>"
    killall Dock
  fi
  echo "✓ installata: $INSTALL"
fi
