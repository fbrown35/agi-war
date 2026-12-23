#!/bin/sh
# 배포용 DMG 두 개(애플 실리콘, 인텔)를 dist/에 만든다.
set -e
cd "$(dirname "$0")"
mkdir -p dist
make() { # 아키텍처, 파일 이름
  D="$(mktemp -d)"
  ./build.sh "$1" "$D"
  ln -s /Applications "$D/Applications"
  hdiutil create -quiet -ov -volname "AGI WAR" -srcfolder "$D" -format UDZO "dist/$2"
}
make arm64 AGI-WAR-apple-silicon.dmg & a=$!
make x86_64 AGI-WAR-intel.dmg & b=$!
wait $a; wait $b
cd dist && shasum -a 256 *.dmg | tee SHA256SUMS.txt
