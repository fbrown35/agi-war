# AGI WAR

내 바탕화면이 전장이 되는 맥용 실시간 전략 게임. 파일은 미네랄, 폴더는 가스가 됩니다.
우글떼(벌레), 자율체 온(인공지능), 새벽연구소(인간)가 전기와 칩, 그리고 다음 모델을 두고 싸웁니다.

- 홈페이지와 설명서: https://agi-war.vercel.app
- [애플 실리콘용 내려받기](https://github.com/fbrown35/agi-war/releases/latest/download/AGI-WAR-apple-silicon.dmg)
- [인텔용 내려받기](https://github.com/fbrown35/agi-war/releases/latest/download/AGI-WAR-intel.dmg)

지금 버전은 1.1 베타입니다. 아직 시험 중이라 밸런스와 기능이 바뀔 수 있습니다.

macOS 14 이상. Apple 공증을 받지 않은 앱이라 처음 열 때 시스템 설정의 "개인정보 보호 및 보안"에서 "그래도 열기"를 눌러야 합니다.
게임은 바탕화면 아이콘의 이름, 종류, 크기, 위치만 읽고, 파일을 바꾸거나 인터넷으로 보내지 않습니다.

## 직접 만들기

Xcode 명령줄 도구만 있으면 됩니다.

```sh
./build.sh        # 이 맥에 맞는 앱
./release.sh      # DMG 두 개를 dist/에
node test.js rules
```

브라우저로는 `game/index.html`을 열면 됩니다.

## 알림

회사와 제품 이름은 각 소유자의 상표이며, 이 게임은 그 회사들과 관련이 없습니다.
음악은 Suno로, 유닛 목소리는 macOS 내장 음성으로 만들었습니다. 두 소리는 각 제공자의 이용 조건을 따릅니다.
