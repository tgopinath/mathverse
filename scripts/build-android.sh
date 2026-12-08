#!/bin/zsh
# Builds MathVerse for Android.  Usage: scripts/build-android.sh [debug|release]
#   debug   → android/app/build/outputs/apk/debug/app-debug.apk (install on any phone)
#   release → android/app/build/outputs/bundle/release/app-release.aab (Google Play; needs android/keystore.properties)
set -e
cd ${0:A:h}/..
MODE=${1:-debug}
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}" ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
npm run build
npx cap sync android
INIT=()
[ -f ../android-wrappers/maven-mirror.gradle ] && INIT=(--init-script ../../android-wrappers/maven-mirror.gradle)
cd android
if [ $MODE = release ]; then
  [ -f keystore.properties ] || { echo "Missing android/keystore.properties — see docs/RELEASE.md"; exit 1; }
  ./gradlew --no-daemon $INIT bundleRelease
  echo "BUILT android/app/build/outputs/bundle/release/app-release.aab"
else
  ./gradlew --no-daemon $INIT assembleDebug
  echo "BUILT android/app/build/outputs/apk/debug/app-debug.apk"
fi
