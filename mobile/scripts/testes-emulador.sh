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
# diagnóstico: abre o app, espera, tira um print e guarda o log do Android
adb logcat -c
adb shell monkey -p br.com.suaadega24hrs.app -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > capturas/00-abertura.png
adb logcat -d -v brief ReactNative:V ReactNativeJS:V AndroidRuntime:E ExpoModulesCore:V expo:V "*:F" > logcat-abertura.txt || true
grep -iE "error|exception|fatal" logcat-abertura.txt | head -40 || true
adb shell am force-stop br.com.suaadega24hrs.app
"$HOME/.maestro/bin/maestro" test .maestro "${EXTRA[@]}" --format junit --output relatorio-maestro.xml --test-output-dir saida-maestro
STATUS=$?
echo "maestro terminou com status $STATUS"
exit $STATUS
