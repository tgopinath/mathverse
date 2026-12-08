#!/bin/zsh
# Builds MathVerse for the iOS Simulator. For the App Store, open ios/App/App.xcodeproj in Xcode,
# pick your team under Signing & Capabilities, then Product → Archive (see docs/RELEASE.md).
set -e
cd ${0:A:h}/..
npm run build
npx cap sync ios
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
echo "BUILT ios/App/build/Build/Products/Debug-iphonesimulator/App.app"
