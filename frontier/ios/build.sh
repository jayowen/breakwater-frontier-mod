#!/bin/bash
set -e
cd "$(dirname "$0")"
# Game.html is generated and ignored by Git. Refresh it before XcodeGen scans resources.
(cd ../.. && npm run build)
mkdir -p ../qa
xcodegen generate
xcodebuild -project Breakwater.xcodeproj -scheme Breakwater -configuration Release -derivedDataPath Derived -destination 'generic/platform=iOS' build > ../qa/device-build.log 2>&1 || { tail -30 ../qa/device-build.log; exit 1; }
tail -5 ../qa/device-build.log
xcodebuild -project Breakwater.xcodeproj -scheme Breakwater -configuration Release -derivedDataPath Derived -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build > ../qa/simulator-build.log 2>&1 || { tail -25 ../qa/simulator-build.log; exit 1; }
tail -5 ../qa/simulator-build.log
