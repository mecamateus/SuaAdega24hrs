#!/usr/bin/env bash
# Executado dentro do emulador Android (GitHub Actions): instala o APK e roda os testes de sistema (Maestro).
set -uo pipefail
cd "$(dirname "$0")/.."
adb install -r apk/SuaAdega24hrs.apk
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
EXTRA=()
# fluxos que dependem das rotas novas do servidor (/api/app) só rodam depois do merge na main
if [ "${GITHUB_REF_NAME:-}" != "main" ]; then EXTRA=(--exclude-tags servidor); fi
mkdir -p capturas
"$HOME/.maestro/bin/maestro" test .maestro "${EXTRA[@]}" --format junit --output relatorio-maestro.xml
STATUS=$?
echo "maestro terminou com status $STATUS"
exit $STATUS
