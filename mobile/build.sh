#!/bin/bash
# Builds the Android app in Docker; nothing is installed on this machine.
#
#   mobile/build.sh            test build → mobile/dist/ironlog-debug.apk
#   mobile/build.sh <command>  run any command in the build container
#
# The ironlog-android-key volume holds the key that signs test builds. Android
# only updates an app in place if the key matches, so do not delete it.
set -eu
cd "$(dirname "$0")"
D="docker --context default"

$D build -q -t ironlog-android - < Dockerfile > /dev/null
run() {
  $D run --rm --init -v "$(cd .. && pwd):/repo" \
    -v ironlog-gradle:/home/node/.gradle -v ironlog-android-key:/home/node/.android \
    ironlog-android "$@"
}

if [ "$#" -gt 0 ]; then run "$@"; exit; fi

run bash -ec '
  npm ci --no-audit --no-fund
  npm run sync
  cd android
  ./gradlew --no-daemon testDebugUnitTest assembleDebug
'
mkdir -p dist
cp android/app/build/outputs/apk/debug/app-debug.apk dist/ironlog-debug.apk
echo "Built mobile/dist/ironlog-debug.apk"
