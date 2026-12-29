#!/usr/bin/env bash
# Formed: crea la app «Formed Chatwoot» con la extensión de Safari y la deja en /Applications.
# Correr en un Mac con Xcode instalado (App Store):  bash safari/crear-app-safari.sh
# Opcional: EQUIPO=<Team ID de Apple Developer> firma con la cuenta de Formed y la extensión
# queda activada para siempre. Sin EQUIPO se firma solo para este Mac (ver README de safari).
set -euo pipefail

APP="Formed Chatwoot"
BUNDLE_ID="cl.formedchile.chatwoot-reservo"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

command -v xcodebuild >/dev/null || { echo "Falta Xcode: instálalo desde la App Store y ábrelo una vez."; exit 1; }

# Solo los archivos de la extensión (sin la carpeta interna de Chrome ni esta carpeta).
mkdir -p "$TMP/extension"
cp "$RAIZ"/manifest.json "$RAIZ"/*.js "$RAIZ"/*.css "$TMP/extension/"
cp -R "$RAIZ/reglas" "$TMP/extension/"

xcrun safari-web-extension-converter "$TMP/extension" \
  --project-location "$TMP/proyecto" --app-name "$APP" --bundle-identifier "$BUNDLE_ID" \
  --macos-only --swift --copy-resources --no-open --no-prompt --force

PROYECTO="$(find "$TMP/proyecto" -maxdepth 3 -name '*.xcodeproj' | head -1)"
if [ -n "${EQUIPO:-}" ]; then
  FIRMA=(DEVELOPMENT_TEAM="$EQUIPO" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates)
else
  FIRMA=(CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= PROVISIONING_PROFILE_SPECIFIER=)
fi

xcodebuild -project "$PROYECTO" -scheme "$APP" -configuration Release \
  -derivedDataPath "$TMP/build" "${FIRMA[@]}" build | tail -3

rm -rf "/Applications/$APP.app"
cp -R "$TMP/build/Build/Products/Release/$APP.app" /Applications/
open "/Applications/$APP.app"
echo "Listo: /Applications/$APP.app. Ahora actívala en Safari → Ajustes → Extensiones."
