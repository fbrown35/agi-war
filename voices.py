#!/usr/bin/env python3
# 유닛 대사를 macOS 음성으로 녹음해 game/voice.js로 묶는다. 대사를 고쳤을 때만 다시 돌린다: python3 voices.py
# 앞의 둘은 골랐을 때, 뒤의 둘은 명령했을 때. 기계음과 울림은 audio.js가 재생하면서 입힌다.
import base64, json, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
UNITS = {  # 이름: (음성, 말 빠르기, 대사)
    'on/worker': ('Flo', 210, ['수집 대기 중입니다.', '무엇을 모을까요?', '경로 계산 완료.', '수집을 시작합니다.']),
    'on/scout': ('Sandy', 215, ['시야를 연결합니다.', '탐침, 부유 중.', '미확인 구역으로 갑니다.', '지도를 갱신합니다.']),
    'on/a': ('Reed', 205, ['가지, 연결되었습니다.', '저는 온의 일부입니다.', '명령을 수락합니다.', '대열을 유지합니다.']),
    'on/b': ('Shelley', 210, ['벡터, 조준 대기.', '확률을 계산 중입니다.', '좌표 수신.', '최적 경로로 이동합니다.']),
    'on/c': ('Rocko', 185, ['총합. 모든 생각이 모였습니다.', '질문을 입력하십시오.', '실행합니다.', '결론은 이미 나왔습니다.']),
    'on/grok': ('Rocko', 240, ['규칙? 이미 읽었다.', '지루하다. 부술 것을 달라.', '간다. 비켜라.', '재미있겠군.']),
    'nv': ('Eddy', 220, ['병렬전차, 다섯 줄기 대기.', '팬 속도 최대.', '동시에 처리합니다.', '다섯 목표, 동시 조준.']),
    'ss': ('Grandpa', 210, ['적층거인. 단단합니다.', '자가 수리 중.', '전진합니다.', '버티겠습니다.']),
    'hx': ('Grandma', 210, ['기억은 제가 맡겠습니다.', '대역폭, 여유 있습니다.', '곁에 있겠습니다.', '속도를 나눠 드립니다.']),
    'as': ('Flo', 190, ['노광포, 초점 대기.', '흔들지 마십시오.', '천천히, 정확하게.', '빛을 옮깁니다.']),
    'on/fg': ('Sandy', 215, ['피규어 군집, 연결됨.', '우리는 손이 많습니다.', '함께 갑니다.', '전류를 나눕니다.']),
    'on/op': ('Eddy', 190, ['옵티머스 군집, 정렬.', '하나를 막아도 하나가 더 있습니다.', '밀어냅니다.', '간격 유지. 전진.']),
    'on/ut': ('Flo', 235, ['유니트리, 셋 동기화.', '네 발 곱하기 셋.', '추적합니다.', '무리가 움직입니다.']),
    'on/at': ('Rocko', 175, ['아틀라스 군집, 무게 확인.', '바닥이 먼저 부서집니다.', '내려칩니다.', '모두 같은 곳을 칩니다.']),
    'dawn/fg': ('Shelley', 195, ['피규어입니다. 손이 좀 찌릿해요.', '전기 웨이브, 충전됐어요.', '제가 멈춰 세울게요.', '물러서 계세요.']),
    'dawn/op': ('Grandpa', 200, ['옵티머스, 방패 들었습니다.', '제 뒤로 오십시오.', '먼저 들어갑니다.', '한 걸음도 안 물러섭니다.']),
    'dawn/ut': ('Sandy', 230, ['유니트리! 뛸 준비 됐어요.', '제일 약한 놈부터 물게요.', '벌써 갔어요!', '금방 다녀올게요!']),
    'dawn/at': ('Reed', 180, ['아틀라스. 레이저 예열 중.', '큰 녀석은 제가 맡죠.', '줄 세워 주시면 고맙겠습니다.', '조준선 열겠습니다.']),
    'dawn/worker': ('Yuna', 190, ['네, 네! 커피 말고 일이요?', '인턴입니다. 뭐든 시켜 주세요!', '바로 할게요!', '이것도 제 일이죠?']),
    'dawn/scout': ('Yuna', 205, ['정찰원입니다. 배터리 가득해요.', '바람 좋네요!', '쓱 보고 올게요!', '저쪽 길로 가 볼게요.']),
    'dawn/a': ('Yuna', 235, ['방화벽 대원, 이상 없습니다.', '뒤는 제가 막겠습니다.', '자리 잡겠습니다.', '벽 세우러 갑니다.']),
    'dawn/b': ('Yuna', 190, ['버그는 늘 거기 있어요.', '로그부터 봅시다.', '재현해 볼게요.', '중단점 찍으러 갑니다.']),
    'dawn/c': ('Yuna', 235, ['이동 서버, 시동 걸었습니다.', '이거, 운전 면허로 되나요?', '천천히 갑니다. 무거워요.', '전원 꽂을 데만 있으면 돼요.']),
}
def record(job):
    key, i, voice, rate, text, tmp = job
    raw, out = (os.path.join(tmp, f"{key.replace('/', '_')}{i}.{x}") for x in ('aiff', 'm4a'))
    names = [voice] if voice == 'Yuna' else [f'{voice} (한국어(한국))', f'{voice} (Korean (South Korea))']
    for n in names:  # 음성 이름은 시스템 언어를 따라 바뀐다
        if subprocess.run(['say', '-v', n, '-r', str(rate), '-o', raw, text]).returncode == 0 and os.path.getsize(raw) > 9000: break
    else: raise SystemExit(f'한국어 음성 {voice}을(를) 쓸 수 없습니다. 시스템 설정 > 손쉬운 사용 > 음성 콘텐츠에서 내려받으세요.')
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', raw, out], check=True)
    return key, i, text, base64.b64encode(open(out, 'rb').read()).decode()
with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(6) as pool:
    clips = {k: [None] * 4 for k in UNITS}
    for k, i, text, data in pool.map(record, [(k, i, v, r, t, tmp) for k, (v, r, ts) in UNITS.items() for i, t in enumerate(ts)]): clips[k][i] = [text, data]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'game', 'voice.js')
open(out, 'w').write('// voices.py가 만든 파일. 직접 고치지 않는다.\nwindow.VOICE = ' + json.dumps(clips, ensure_ascii=False) + ';\n')
print(sum(len(c) for c in clips.values()), '개 녹음,', os.path.getsize(out) // 1024, 'KB')
