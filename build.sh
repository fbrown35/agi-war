#!/bin/sh
# AGI WAR.app 만들기. Xcode 명령줄 도구만 있으면 된다. ./build.sh [arm64|x86_64] [만들 폴더]
set -e
cd "$(dirname "$0")"
ARCH="${1:-$(uname -m)}"; APP="${2:-.}/AGI WAR.app"; A="$APP/Contents"
mkdir -p "$A/MacOS" "$A/Resources/game/music"
cp game/*.html game/*.js "$A/Resources/game/"
cp game/music/*.m4a "$A/Resources/game/music/"
cat > "$A/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>agiwar</string>
<key>CFBundleIdentifier</key><string>local.agiwar</string>
<key>CFBundleName</key><string>AGI WAR</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.1</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSDesktopFolderUsageDescription</key><string>바탕화면의 파일과 폴더 이름을 읽어 미네랄과 가스로 보여줍니다. 파일은 바꾸지 않습니다.</string>
<key>NSAppleEventsUsageDescription</key><string>아이콘이 놓인 위치를 Finder에 물어 같은 자리에 자원을 놓습니다.</string>
</dict></plist>
P
swiftc -O -target "$ARCH-apple-macos14.0" app/main.swift -o "$A/MacOS/agiwar"
codesign --force --sign - "$APP"
echo "완성: $APP ($ARCH)"
