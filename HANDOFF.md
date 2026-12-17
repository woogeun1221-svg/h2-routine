# 목표 문장을 2027 제목 바로 아래로 — 2026-12-17

## 현재 작업

사용자(원격 지시): "2027 바로 아래가 낫네 / 바로 배포해줘"

- `.y27-creed`를 2027 블록 맨 아래에서 제목 바로 아래(줄들 위)로 옮김(`src/views/y2027.js` `renderBrief`). 헤어라인은 문장 아래로(`src/styles.css`).

## 검증

- `npm test` 40 files / 483 tests, typecheck, build, `node scripts/browser_qa.cjs` 전체 통과(오류 0, 블록 순서가 제목, 목표 문장, 줄들).

## 남은 일

- 운영 반영(2026-12-17, 사용자가 같은 메시지에서 배포까지 지시): 커밋 8e39fb1(`git show --stat`으로 일곱 파일 확인), gh-pages 68ff12d → 2802945, `git push origin main` 1377860..8e39fb1.
  번들 index-qXiJNU8Q.js 약 40초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 제목 바로 아래 목표 문장).

---

# 2027 누적을 추이 맨 위로, 랩과 신뢰 명단 기록 삭제, 목표 문장 — 2026-12-17

## 현재 작업

사용자(원격 지시): "2027 누적을 맨 위로 올려주세요" / 저장된 랩과 명단 기록 "넵 지워주세요" / "2027 시트 아래에 목표를 적어주었으면: 폴라라이즈. 뾰족함을 목표로, 볼록한 베팅을 고르자. 극단적인 N과 S를 바탕으로 좋은 수익률 및 주변 지인들로부터의 신뢰를."

- 추이: `#y27Trends`를 `index.html`에서 추이 화면 맨 위(만족도 기록 위)로.
- 랩과 신뢰 명단 기록 삭제(사용자 확인 받음, 되돌릴 수 없음):
  - `src/y2027.js`: `Y27_COUNTERS`에서 `rap` 제거, `normalizeY2027`과 `mergeY2027`이 `log.rap`, `goals.rap`, `trust`를 더는 읽지 않는다. 결과 모양은 `{ goals, log, tok }`.
  - `main.js`: 시작할 때 저장된 값에 남아 있으면(`y27HasRetired`) 고쳐 읽은 값으로 바로 `persist`. 아무것도 누르지 않아도 저장소에서 사라진다.
  - 예전 내보내기 파일에 들어 있어도 가져오지 않는다(나머지 2027 기록은 합쳐진다). 사용자가 따로 보관한 내보내기 파일 속 내용은 앱이 손댈 수 없다.
- 목표 문장: `Y27_CREED`(사용자 글 그대로), 2027 블록 맨 아래(운동 줄 다음, 헤어라인 위)에 `.y27-creed`. 첫 낱말 "폴라라이즈."만 굵게.
- 결정(사용자 미확인):
  - "2027 시트 아래"를 2027 블록 안 맨 아래로 읽었다. "2027" 제목 바로 아래를 뜻했다면 한 줄 옮기면 된다.
  - 문장은 코드에 고정(설정에서 고치는 칸 없음).

## 검증

- `npm test` 40 files / 483 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 앞 버전 기록(랩, 명단, 랩 목표)을 저장소에 넣고 열면 바로 사라짐, 다른 2027 기록과 days는 그대로, 내보내기에 없음,
  그 기록이 든 예전 파일을 가져와도 안 들어옴, 목표 문장, 추이 맨 위, 판정 불변, 390과 320 넘침 0.
  QA에서 그림 누르기가 아래 탭 바에 가려 한 번 실패해 누르기 전에 화면 가운데로 스크롤하게 고쳤다(앱 문제가 아니라 점검 스크립트 문제).

## 남은 일

- 운영 반영(2026-12-17, 사용자 "배포해"): 커밋 ad40708(`git show --stat`으로 열 파일 확인), gh-pages 32085f5 → 68ff12d, `git push origin main` c16a248..ad40708.
  번들 index-Cp-nRtkD.js 약 30초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 블록 맨 아래 목표 문장, 추이 맨 위 2027 누적). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 폰의 랩과 명단 기록은 새 버전으로 앱을 여는 순간 지워진다(되돌릴 수 없음, 사용자 확인 받음).
- 사용자 답 대기: 목표 문장 자리(지금 블록 맨 아래, 제목 바로 아래를 원하면 옮김).

---

# UX 여섯 가지: 2027 블록 줄이기, 추이에 2027 누적 등 — 2026-12-17

## 현재 작업

사용자(원격 지시): "1-6 추천안 다 해줘" (직전 답장의 UX, UI 후보 여섯 개)

1. 2027 블록 줄이기(`src/views/y2027.js` `rowEl`, `counterRow`): 접힌 줄은 이름, 숫자, 막대, 버튼만. 줄 머리(`.y27-bmain`, `aria-expanded`)를 누르면 `.y27-bdetail`에 속도 문장, 글의 공유 줄, 기록 목록(토큰과 운동은 그 주, 그날 상태 한마디)이 펼쳐진다. '기록 n 보기' 버튼은 없앰. 블록 높이 약 640 → 약 400(390 폭).
2. 속도 문장: 접힌 줄에는 뒤처졌을 때만 "기대치보다 n개 뒤"(`.y27-bhint`). 글은 14일을 넘겼을 때만 "마지막 공유 후 n일". 전체 문장은 펼쳤을 때만.
3. +1 날짜: `main.js` `y27Handlers().add`가 `todayStr()` 대신 `targetDay()`. 지난 날을 열어 두면 그날로 들어간다(운동, 토큰의 O와 같은 기준). 접힌 토큰 줄은 지난 주를 볼 때 "3.8–3.14 주"를 보여 준다.
4. 연속 생존, 이달 정상(`.chips`): `index.html`에서 최근 14일 바로 아래(하루 만족도 위)로. 기존 QA의 "만족도가 chips보다 위" 단언은 "chips < 만족도 < 카드"로 바꿈.
5. 룰 설명: 포지션 숫자 한 줄만 보이고 나머지는 `details#ruleFold`("룰 보기").
6. 추이의 2027 누적(`#y27Trends`, 새 파일 `src/views/y2027Trends.js`, 계산은 `src/y2027.js` `y27Cumulative`, `y27TokWeeks`, `y27FxDays`): 월별 장부 아래, 담금질 장부 접는 칸 위.
   카운터 셋은 누적 실선과 기대치 점선(목표까지 직선), 끝 점, 오늘 한 줄. 클로드 토큰은 주별 칸 55개, 운동은 날짜별 칸 381개(세로 월~일, 가로 주).
   그림을 누르거나 문지르면 그날(그 주) 값이 그림 아래 한 줄에(`track`). 읽기 전용, 판정 색 미사용(밝기만: 한 것 밝게, 비운 것 중간, 남은 것 흐리게).
- 결정(사용자 미확인):
  - 접힌 줄에도 얇은 막대는 남겼다(높이 4px, 기대치 눈금 포함).
  - 2027 누적은 추이 맨 위가 아니라 월별 장부 아래에 뒀다(만족도 기록과 캘린더를 밀어내지 않게).
  - 6번은 "기록이 쌓인 뒤" 추천이었지만 다 하라는 지시라 지금 넣었다. 지금은 선이 거의 바닥이다.

## 검증

- `npm test` 40 files / 479 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 접힌 블록 높이 420 미만과 한마디, 펼침과 접힘, 지난 날 +1이 그날 날짜로, 화면 순서(2027 → 최근 14일 → chips → 만족도 → 카드), 룰 접는 칸,
  추이 2027 누적 다섯 칸과 누르기, 판정 불변, 390과 320 넘침 0, 판정 색 미사용(오늘 블록과 추이 누적 모두).
  화면 `/private/tmp/h2-routine-qa/y27-today-folded-390.png`, `y27-trends-390.png`, `y27-today-2027-03-15-320.png`.

## 남은 일

- 운영 반영(2026-12-17, 사용자 "배포해줘"): 커밋 543ccd8(새 파일 둘을 따로 `git add`, `git show --stat`으로 열두 파일 확인), gh-pages 9db5b0b → 32085f5, `git push origin main` ffd36ee..543ccd8.
  번들 index-BHNeeAWN.js 약 60초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 접힌 줄 다섯 개, chips가 최근 14일 아래, 룰 접는 칸, 추이 2027 누적 다섯 칸). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 답 대기: 2027 누적을 추이 맨 위로 올릴지, 최근 14일 자리, 폰에 저장된 랩과 명단 기록 삭제 여부.

---

# 클로드 토큰(매주 소진) 줄 추가 — 2026-12-17

## 현재 작업

사용자(원격 지시): "극단적 정량화를 위해서 클로드 토큰 일주일치를 매번 다 쓰는 것도 2027년 목표 안에 넣어줘. 글과 운동 사이로." + "추가로 더 바꿀만한 거 없나? UX, UI 관점" + "배포까지 바로해줘"

- 2027 블록에 클로드 토큰(매주 소진) 줄을 글과 운동 사이에 추가(`src/views/y2027.js` `tokRow`, `[data-y27="tok"]`). 다 쓴 주 수 / 지난 주 수, 막대, 주 범위, O 버튼.
- 저장: `y2027.tok` = 다 쓴 주의 월요일 날짜 배열(오름차순, 겹침 없음). `src/y2027.js` `cleanWeeks`, `y27TokCount`, `y27TokOn`, `y27TokInRange`, `y27TokToggle`. 합치기는 합집합.
  주는 월~일(`logic.mondayOf`), 첫 주는 시작일이 속한 2026-12-14 주, 마지막은 2027-12-27 주로 모두 55주.
- O는 보는 날이 속한 주를 켜고 끈다(`main.js` `tokInfo`). 지난 주는 그 주의 날을 열어 채운다. 기간 밖의 주는 잠김. 판정, 스트릭, days와 무관.
- 결정(사용자 미확인):
  - 주마다 "다 썼다 / 아니다" 한 번 누르는 방식. 사용률 숫자는 받지 않는다(폰 앱이 클로드 사용량을 읽을 길이 없고 한 번 탭이 원칙).
  - 주 경계는 앱의 다른 주 단위와 같은 월~일. 클로드 주간 한도의 실제 초기화 요일과 다를 수 있다.
  - 목표 숫자는 따로 두지 않는다(매주가 목표). 설정에 줄 없음.
- UX, UI 제안은 답장에 후보로만 보냈다(구현 안 함). 고르면 그때 구현.

## 검증

- `npm test` 39 files / 467 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 줄 순서(독서와 영화, 새로운 사람, 글, 클로드 토큰, 운동), 이번 주 O와 저장, 지난 주(3.8 주) 채우고 해제, 판정 불변, 내보내기에 `tok`, 390과 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-today-tok-on-390.png`.

## 남은 일

- 운영 반영(2026-12-17, 사용자가 같은 메시지에서 배포까지 지시): 커밋 36a8e5f(`git show --stat`으로 열 파일 확인), gh-pages 0707fc8 → 9db5b0b, `git push origin main` b9aefa7..36a8e5f.
  번들 index-CaBJ-qJf.js 약 40초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 2027 블록 다섯 줄, 클로드 토큰이 글과 운동 사이). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 답 대기: UX, UI 제안 중 고를 것, 최근 14일 자리, 폰에 저장된 랩과 명단 기록 삭제 여부.

---

# 운동(매일) 줄 되살림, 최근 14일을 위로 — 2026-12-16

## 현재 작업

사용자(원격 지시): "운동은 이전에 있던거 되살리고 / 최근14일 추이는 위로 올리면 좋을듯"

- 운동: 27 담금질 블록에 있던 운동 줄(매일, O 버튼, 런닝 기록 →)을 오늘 화면 맨 위 2027 블록의 네 번째 줄로 되살림(`src/views/y2027.js` `fxRow`, `[data-y27="fx"]`).
  값은 한 날 수 / 지난 일수(`src/y2027.js` `y27FxCount`, 2026-12-16부터 오늘까지, `logic.exercisedOn` 그대로: 운동 슬롯, 런닝, 손으로 누른 O).
  O는 보는 날의 기존 필드 `fx`만 바꾼다(`main.js` `setFx`, `openRun` 복원, `fxInfo`). 운동 슬롯이나 런닝을 기록한 날은 '완료'로 잠김. 판정, 스트릭과 무관.
- 최근 14일(`.strip-section`): `index.html`에서 맨 아래(카드 다음)에서 2027 블록 바로 아래, 하루 만족도 위로 옮김. 코드와 CSS는 그대로.
- 담금질 보관용 장부 보호: 운동 O가 다시 쓰이므로 접은 날(12.16) 뒤의 기록이 장부에 들어가지 않게 막음(`src/forge.js` `forgeEntries`, `src/views/forgeTrends.js` `forgeItemSummary`). 테스트가 기록 목록 쪽 누수를 잡아 같이 고침.
- 결정(사용자 미확인):
  - "이전에 있던 거"는 담금질 블록의 운동 줄로 읽었다(직전 보고에서 사라진다고 알린 '운동 O' 버튼).
  - 자리는 따로 카드가 아니라 2027 블록 네 번째 줄. 그 블록 규칙대로 중립 색(누르면 흰 버튼), 예전의 빨강 O와 날짜 칸 줄은 되살리지 않음.
  - 집계는 2026-12-16부터 새로 센다("지금부터 시작"과 같은 기준). 11.9부터 12.16까지의 기록은 추이 맨 아래 담금질 장부에 그대로.
  - 최근 14일은 2027 블록 바로 아래(맨 위는 2027 그대로).

## 검증

- `npm test` 39 files / 457 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 화면 순서(2027 → 최근 14일 → 만족도 → 카드), 운동 O 켜고 끄기와 `fx` 저장, 켠 상태에서 하루 상태와 스트릭과 14일 칸과 카드 불변,
  지난 날(3.14) 채우기, 운동 슬롯 한 날(3.11) 잠김, 런닝 기록 → 헬스 탭 런닝 화면, 390과 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-today-fx-on-390.png`, `y27-today-2027-03-15-320.png`.

## 남은 일

- 운영 반영(2026-12-16, 사용자 "배포 ㄱㄱ"): 커밋 7884607(`git show --stat`으로 열세 파일 확인), gh-pages 3b0e3ec → 0707fc8, `git push origin main` 822c7e6..7884607.
  번들 index-DrhJZHgp.js 약 40초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 2027 블록 네 줄과 운동 O, 최근 14일이 블록 바로 아래). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 아이폰 확인: 홈 화면 앱을 다시 열면 2027 블록 맨 아래에 운동 줄, 그 아래에 최근 14일.
- 사용자 답 대기: 최근 14일을 날짜 바로 아래 맨 위로 더 올릴지, 폰에 저장된 랩과 명단 기록까지 지울지.

---

# 랩과 신뢰 명단을 화면에서 뺌 — 2026-12-16

## 현재 작업

사용자(원격 지시): "랩과 신뢰 명단은 화면에서 빼주세요"

- 오늘 화면 아래 접는 칸 `#y27More`(랩 카드, 신뢰 명단)와 설정의 '신뢰 명단' 묶음을 삭제. 설정의 '2027 목표'는 세 줄(독서와 영화, 새로운 사람, 글).
- `src/views/y2027.js`는 맨 위 세 줄 블록만 남김. `src/views/y2027Settings.js`는 목표 세 줄만. `main.js` 핸들러는 `{ add, patch, text, remove, redraw }`와 `setGoal`.
- `src/y2027.js`: 랩 분기 칸, 명단 정렬과 편집 함수, `t:` 범위, 기본 명단 여덟 이름(`Y27_TRUST_DEFAULT`)을 삭제. 기록 함수는 카운터 키만 받는다.
- 저장된 값은 지우지 않는다: `log.rap`, `goals.rap`, `trust`는 `normalizeY2027`, `mergeY2027`, 내보내기에 그대로 실린다. `trust`는 저장된 배열이 없으면 빈 배열(기본 명단을 새로 만들지 않음).
  합치기에서 '기록 없는 기본 명단은 가져온 쪽을 따른다'는 규칙도 없앴다(가져온 순서가 앞, 이 기기에만 있는 사람은 뒤).
- 결정(사용자 미확인):
  - "화면에서 빼"로 읽어 저장된 기록은 지우지 않았다. 사용자 폰에는 앞 버전이 만든 명단 8줄(그리고 눌렀다면 랩, 건넨 기록)이 남아 내보내기에 실린다.
  - 기본 명단 이름은 소스와 번들에서 빠진다(README 예시의 이름도 바꿈). 공개 저장소의 앞선 커밋 기록에는 남는다.

## 검증

- `npm test` 39 files / 448 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 앞 버전이 저장한 랩과 명단 기록이 있는 기기에서 화면에 안 나옴(오늘, 설정), +1과 삭제와 목표 수정 뒤에도 그 기록 그대로,
  내보내기에 실리고 초기화와 가져오기로 복원, 새 기기와 초기화 뒤에는 `trust` 빈 배열, 판정 불변, 390과 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-today-*.png`, `y27-settings-*.png`.

## 남은 일

- 운영 반영(2026-12-16, 사용자 "배포해줘"): 커밋 bb0b88d(`git show --stat`으로 열두 파일 확인), gh-pages 63b0a76 → 3b0e3ec, `git push origin main` 3f7b219..bb0b88d.
  번들 index-DoZ3xZZD.js 약 30초 뒤 서빙, sw.js도 새 번들, 서빙 번들에 기본 명단 이름 없음. `--live-smoke` 통과(오류 0, 탭 다섯 개, 오늘 맨 위 세 줄, 랩과 명단 자리 없음, 설정 목표 세 줄). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 아이폰 확인: 홈 화면 앱을 다시 열면 '랩, 신뢰 명단' 접는 칸과 설정의 명단 편집이 사라진다.
- 사용자 답 대기: 폰에 저장된 랩과 명단 기록까지 지울지(지금은 화면 없이 내보내기에만 실림).

---

# 2027 탭 없애고 오늘 화면으로, 집계는 2026-12-16부터 — 2026-12-16

## 현재 작업

사용자(원격 지시): "2027을 다른 슬롯으로 할 필요는 없는 것 같아. 독서, 영화, 새로운 사람, 글은 각각 오늘로 넘겨줘. 그리고 지금부터 그냥 시작한다고 보자."

- 2027 탭 삭제(`index.html` 탭 버튼과 `#screen-y27`, `main.js` SCREENS). 탭은 다시 다섯 개.
- 오늘 화면 맨 위 `#y27Brief`: 독서와 영화, 새로운 사람, 글 세 줄(`Y27_TODAY`). 줄마다 현재 수 / 목표, 막대, 속도 한 줄, +1, '기록 n 보기'(그 줄 아래 목록, 날짜 수정과 삭제). 글 줄에는 마지막 공유 후 n일과 다음 차례.
- 오늘 화면 아래(최근 14일 다음) 접는 칸 `#y27More`: 랩 카드(`#y27Rap`, 분기 네 칸)와 신뢰 명단(`#y27Trust`). 화면은 `src/views/y2027.js` `renderY27Today` 하나.
- 시작을 당김: `Y27 = { start: '2026-12-16', end: '2027-12-31', days: 381 }`. 집계와 속도 모두 이 기간 기준(12.16 = 1일째). 블록은 기간 안에서만 보인다.
  랩 분기 칸은 2027년 달력 기준 그대로라 2026년 12월 기록은 수에만 들어간다. 목록 날짜는 2027년이 아니면 연도를 붙인다(26.12.20).
- 결정(사용자 미확인):
  - 사용자가 부른 것은 셋(독서와 영화, 새로운 사람, 글). 랩과 신뢰 명단은 언급이 없어 지우지 않고 오늘 화면 아래 접는 칸으로 옮겼다.
  - 셋은 카드 세 장이 아니라 맨 위 한 블록의 세 줄(하루 만족도 질문이 너무 밀려 내려가지 않게).
  - 목표(100, 20, 26, 4)는 그대로 두고 기간만 381일로 늘렸다. 속도 분모도 381일.
  - 설정의 2027 목표와 신뢰 명단 편집은 그대로.

## 검증

- `npm test` 39 files / 453 tests, typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0): 탭 다섯 개, 2026-12-10 숨김, 2026-12-20 5일째와 12월 기록 집계, 2027-03-15 90일째, 판정 불변, 내보내기와 초기화와 가져오기, 예전 형식 가져오기, 390과 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-today-*.png`.

## 남은 일

- 운영 반영(2026-12-16, 사용자 "배포해"): 커밋 52d2f1b(`git show --stat`으로 열 파일 확인), gh-pages 88e4ee2 → 63b0a76, `git push origin main` 3991363..52d2f1b.
  번들 index-BOTtUqiY.js 약 30초 뒤 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, 탭 다섯 개, 오늘 맨 위 세 줄, 랩 카드와 명단 8줄). 화면 `/private/tmp/h2-routine-qa/production-today-390.png`.
- 사용자 아이폰 확인: 홈 화면 앱을 다시 열면 오늘 맨 위에 세 줄('1일째 / 381일'), 최근 14일 아래에 '랩, 신뢰 명단' 접는 칸.
- 사용자 답 대기: 랩과 신뢰 명단을 접는 칸에 둘지, 화면에서 뺄지.

---

# 27 담금질 접기, 오늘 화면 맨 위에 2027 요약 — 2026-12-16

## 현재 작업

사용자(원격 지시): "27년 담금질을 이제는 없애고, 2027 내용을 맨 앞에 넣어도 되지 않을까?" 질문형이라 추천안으로 로컬 구현까지만 하고 배포는 보류.

- 오늘 화면: `#forgeBlock` 삭제, 그 자리에 `#y27Brief`(`src/views/y2027.js` `renderY27Brief`, `main.js` render의 오늘 분기에서 호출). `src/views/forge.js`, `setForge`, `openRun`, 오늘 블록 전용 CSS 삭제.
  2027 전에는 "시작까지 D-n"과 목표 한 줄만, 2027년에는 카운터 네 줄(현재 수 / 목표, 막대, 기대치와의 차이, +1)과 "전체 →"(2027 탭). 고치는 칸은 2027 탭과 같은 것(`ui.edit`, 탭을 옮기면 `closeY27Edit`).
- 담금질 장부: `FORGE.closed = '2026-12-16'`. 추이 맨 위에서 맨 아래 접는 칸 `#forgeFold`로 옮기고 판정은 접은 날에서 멈춤(`forgeItemSummary`). 기록(`bk`, `wr`, `stk`, `fx`)과 검증, `exercisedOn`의 fx는 그대로.
- 결정(사용자 미확인):
  - "맨 앞"을 오늘 화면 맨 위(담금질 자리)로 읽음. 탭 순서는 그대로.
  - 장부는 지우지 않고 추이 맨 아래에 접어 둠(읽은 책, 쓴 글, 본 종목 제목이 화면에서 사라지지 않게).
  - 집계는 그대로 2027-01-01부터라 그 전 16일은 맨 위가 D-n 한 줄뿐이다. 요약의 +1은 2027년부터 보인다.
  - 담금질의 운동 O 버튼과 종목 기록 칸은 대체물 없이 사라진다. 운동은 운동 슬롯과 런닝으로 기록한다.

## 검증

- `npm test` 39 files / 455 tests(담금질 오늘 블록 DOM 4건 삭제, 접은 장부 1건과 요약 3건, 문구 1건 추가). typecheck, build 통과.
- `node scripts/browser_qa.cjs` 전체 통과(오류 0). 오늘 첫 섹션 = `y27Brief`, `#forgeBlock` 없음, 2026-12-20 D-12, 2027-03-15 요약 +1과 판정 불변, 추이 `#forgeFold` 접힘과 '종료', 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-brief-*.png`.

## 남은 일

- 운영 반영(2026-12-16, 사용자 "배포해"): 커밋 97dd455, gh-pages 3956e9f → 88e4ee2, `git push origin main` 8e3e27f..97dd455.
  번들 index-D4l92GmR.js 서빙, sw.js도 새 번들. `--live-smoke` 통과(오류 0, `#forgeBlock` 없음, 오늘 첫 섹션 `y27Brief`).
- 배포 중 실수 하나: `git add`에 이미 `git rm`한 `src/views/forge.js`를 같이 적어 add 전체가 실패했고, 삭제 한 건만 든 커밋(a9ff401)으로 한 번 배포됐다(gh-pages 52386f3, 내용은 작업 폴더 빌드라 정상).
  푸시 전에 amend로 바로잡고 다시 배포했다. 지운 파일이 섞인 변경은 `git add -u`로 올리고 커밋 뒤 `git show --stat`으로 확인할 것.
- 사용자 아이폰 확인: 홈 화면 앱을 다시 열면 오늘 맨 위가 2027 요약, 추이 맨 아래에 '27 담금질 장부' 접는 칸.

---

# 2027 탭 (연간 카운터와 신뢰 명단) — 2026-12-16

## 현재 작업

사용자 명세(텔레그램 /code 원격 지시): 연간 목표를 세는 "2027" 탭 신설. 카운터와 속도만, 하루 판정과 완전히 분리.

- `src/y2027.js`(정의, 고쳐 읽기 `normalizeY2027`, 합치기 `mergeY2027`, 집계와 속도 `y27Pace`, 기록 바꾸기), `src/views/y2027.js`(탭 화면), `src/views/y2027Settings.js`(설정의 목표치와 명단 편집),
  `index.html`(`#screen-y27`, 탭 버튼 `data-tab="y27"`은 추이와 헬스 사이, 설정에 `#y27GoalRows`, `#y27TrustRows`), `src/main.js`(SCREENS, `y27Handlers`, 시작과 초기화와 가져오기 뒤 `ensureY2027`),
  `src/storage.js`(`mergeStates`가 `incoming.y2027`이 있을 때만 합침), `src/styles.css` 끝 `.y27-*`.
- 저장: 최상위 키 `y2027` 하나(`goals`, `log.{media,people,posts,rap}`, `trust[].log`). `days`, 활성일 필드, `settings`는 손대지 않음. statusOf, 스트릭, 알림, 봇 동기화에 안 들어감.
- `y2027`은 `validateState`에 넣지 않고 고쳐 읽는다. 검증에 넣으면 이 키 하나가 틀렸을 때 `load`가 루틴 기록 전체를 새로 만든다(.bak만 남음).
- 화면: 카드 넷(독서, 영화 100개 / 새로운 사람 20명 / 글 26편 / 랩 4벌스), 현재 수 / 목표, 막대(눈금 = 오늘까지 기대치), 속도 한 줄, +1(한 번 누르면 오늘 날짜로 저장, 제목과 종류는 아래 칸에서 선택),
  펼치면 목록(줄을 누르면 날짜, 제목, 종류 고치기와 삭제). 글은 마지막 공유 후 n일(14일 넘으면 숫자만 굵게)과 다음 차례, 랩은 분기 네 칸. 신뢰 명단은 오래된 순, 오늘 기록.
- 결정(사용자 미확인):
  - 명세의 가운뎃점은 쉼표로("독서, 영화", "지금 속도면 연말 72개, 기대치보다 6개 뒤").
  - 올해 지난 일수는 오늘을 넣어 센다(1월 1일 = 1일째, 3월 15일 = 74일째). 0으로 나누지 않기 위함.
  - 2027 전에 누른 +1도 저장은 되지만 집계 밖(목록에 '집계 밖' 표시, 날짜를 고치면 들어옴).
  - 가져오기는 루틴 기록처럼 합치기(같은 id는 가져온 쪽). 기본 명단 사람이 이 기기에 기록 없이 있고 가져온 파일에 없으면 되살리지 않음.
  - 2027 탭 활성 아이콘은 빨강 대신 흰색(이 탭에 판정 색을 쓰지 않는다는 원칙).
  - 명세의 "루틴 4종(푸쉬업, 스쿼트, 독서, 송은)"과 "탭 넷"은 예전 기준. 지금 앱은 일간 5종과 탭 다섯(헬스 포함)이라 2027은 여섯 번째 탭.
- 서비스 워커: 손으로 올리는 캐시 버전은 없음. vite-plugin-pwa가 빌드마다 파일 해시로 sw.js를 새로 만들어 배포하면 새 버전이 반영된다(새 번들 `index-DXs1qm2G.js`).

## 검증

- `npm test` 39 files / 454 tests(`test/y2027.test.js` 24, `test/y2027.dom.test.js` 12 추가, 기존 418건은 수정 없이 통과). `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs` 전체 통과(브라우저 오류 0). 새 시나리오 `y27Scenario`(`--y27-only`로 단독 실행): y2027 없는 기존 기록으로 열기, 2026-12-20 '시작까지 D-12', 2027-03-15 74일째 속도,
  +1과 날짜 수정과 삭제, 2027 기록 뒤 오늘 화면(스트릭, 이달 정상, 14일 칸, 카드, days) 불변, 내보내기 → 초기화 → 가져오기 복원, 예전 v1 JSON 가져오기, 390과 320 넘침 0, 판정 색 미사용.
  화면 `/private/tmp/h2-routine-qa/y27-*.png`.

## 남은 일

- 운영 반영(2026-12-16, 사용자 "배포해"): 커밋 a69aa01, gh-pages 4e32cf0 → 3956e9f, `git push origin main` b98613f..a69aa01.
  번들 index-DXs1qm2G.js 약 20초 뒤 서빙, sw.js도 새 번들을 가리킴. `--live-smoke` 통과(오류 0, 탭 여섯 개, 카드 네 장, 명단 8줄, '시작까지 D-16' 단언 추가). 화면 `/private/tmp/h2-routine-qa/production-y27-390.png`.
- 사용자 아이폰 확인: 홈 화면 앱을 다시 열면 2027 탭이 추이와 헬스 사이에 보인다.
- 알아 둘 것: 기본 신뢰 명단 여덟 이름은 소스와 번들에 들어 있어 공개 저장소와 공개 주소에서 보인다. 건넨 기록과 메모는 기기 안에만 있다.

---

# 추이와 담금질 UX 정리 7가지 — 2026-11-09 밤

사용자 요청: 제안한 1~7번 전부, 런닝 삭제 확인도.

- 습관 표 320px 한 줄(`.habit-section` nowrap, 좁은 폭 패딩), 담금질 기록과 지우기를 줄 안 `.forge-panel`(prompt, confirm 제거),
  `#archiveFold` 맨 아래 접기(`archive-jump`가 펼치고 이동), 캘린더 미응답 빈칸, `.note-fold` 기준 보기, 장부 머리 '12.31 마감'과 `.ft-note`,
  운동 줄 `.forge-link` → `openRun`(헬스 런닝), 런닝 삭제 `.run-confirm`.
- 검증: 418 tests, typecheck, build, 파이썬 테스트, browser_qa(폰 기본 창 0, 아카이브 펼침, 320 표 한 줄) 통과.
- 운영 반영: 커밋 d45979b, gh-pages f8ff527 → 4e32cf0, 번들 index-DfVU457C.js 서빙, `--live-smoke` 통과(오류 0).

---

# 추이에 27 담금질 장부 — 2026-11-09 밤

사용자 요청: "27년 담금질도 추이안에 들어가면 좋을 것 같아."

- `src/views/forgeTrends.js`(`renderForgeTrends`, `forgeItemSummary`), `index.html` `#forgeTrends`(추이 첫 섹션), `renderTrends`가 호출, styles `.forge-rate`, `.ft-log`.
- 달성률 = 완료 구간 / (완료 + 미달). 진행 중 구간은 완료했을 때만 분모. 시작 전 숨김, 마감 뒤에도 보관용으로 표시. 루틴 판정과 무관.
- 검증: 417 tests, typecheck, build, browser_qa(추이 첫 섹션과 4줄) 통과. 화면 `/private/tmp/h2-routine-qa/v2-trends-320.png`.
- 운영 반영: 커밋 41712d5, gh-pages 356c38a → f8ff527, 번들 index-CGQ8r-yS.js 서빙 확인, `--live-smoke` 통과(오류 0).

---

# 운동 안 함, 추이 운동, 캘린더 합치기, 손익비 은퇴, 런닝 — 2026-11-09 저녁

## 현재 작업

사용자 요청: "운동 슬롯 기준 안하는것도 있을텐데 이건 없네. 추이에 운동도 넣어줘. 하루 만족도와 루틴 달성이 따로따로 선택해야해서 잘 안보여.
더 직관적으로. 손익비 스냅샷은 제거. 헬스에 런닝도 기록."

- 운동 안 함 `e: 'off'`(storage 허용, `toggleSlot('off')`, `slotGuidance` 문구, `dayRecorded`, 오늘 슬롯 블록 `.slot-off` 버튼, `[data-slot]` 셋은 그대로).
- `exercisedOn`, `runsOf`(logic), `habitMonthStats().exercise`(운동 행, 런닝 행), trends 표에 이어 붙임.
- 캘린더 합침: `renderTrends`의 mode 제거, 칸 `.cal-cell.combo.{kind}.self-{o|x|none}`, `showReflectionDay(state, day, position)`. `index.html` 전환 버튼 삭제, `main.js` calendarMode 삭제.
- 손익비 은퇴: `RR_SNAPSHOT.endKey`, `START_KEYS`에 주간 endKey, `weeklyStatus`와 `weeklyMonthStats`가 종료일 이후 금요일 제외, 오늘 카드 숨김. 룰 노트 줄 삭제.
  `scripts/reminder_service.py` 금요일 문구(remind는 launchd가 매번 새로 실행해 재시작 없이 반영) + 파이썬 테스트 기대값.
- 런닝: `src/views/run.js`, `index.html` 헬스 머리와 `#ironMount`, `#runScreen`, `main.js` `renderHealth`, `addRun`, `removeRun`, storage `validateRuns`.
  Header.tsx는 '헬스' 제목을 빼고(호스트 소유) 상체 하체와 설정 한 줄. 헬스 탭 좌우 여백을 루틴과 같게(`#screen-iron` 음수 여백 삭제, Iron 안쪽 `.app` 패딩 0).
- 결정(사용자 미확인): 안 함은 면제가 아니라 기록(판정 동일), 런닝은 슬롯을 채우지 않음, 런닝 데이터는 루틴 기록에(Iron 저장소 아님), Iron 근력 세션은 운동 판정에 안 들어감.

## 검증

- `npm test` 37 files / 415 tests(`test/health-run-batch.test.js` 13 추가, 기존 7건은 rrSnapshotEnd와 버튼 선택자 기대값 갱신). typecheck, build 통과.
- 파이썬 `scripts` 단위 테스트 통과. `node scripts/browser_qa.cjs` 통과(rr 카드 없음, 안 함 저장과 문구, 합친 캘린더, 운동 행, 런닝 기록과 삭제, 320 넘침 0). 화면 `/private/tmp/h2-routine-qa/run-*.png`, `v2-trends-*.png`.

## 남은 일

- 사용자 "오케이 넣어줄 수 있겠어? 헬스탭 상단 여백 없애줘": 헬스 머리 여백 축소(health-head 4px, Iron 상단 10px, 화면 제목 위 10px) 후 배포.
- 운영 반영: 커밋 73288cf, gh-pages a015eab → 356c38a, push d7d4c19..73288cf, 번들 index-BZWBlidz.js 약 15초 뒤 서빙, `--live-smoke` 통과(오류 0).

---

# 27 담금질 프로젝트, 헬스 탭 디자인 개편 — 2026-11-09

## 현재 작업

사용자 요청: "헬스 쪽은 디자인을 변경 부탁하고, 12월까지의 27년 담금질 프로젝트를 하나 사이드로 시작. 일주일에 독서 한 권, 이주일에 한 번 글쓰기,
일주일에 한 번 종목 하나 보기, 매일 운동하기. 담금질 프로젝트가 가장 먼저 뜨게. 매일 루틴도 당연히 지켜야."

- 담금질: `src/forge.js`(정의, 구간, 판정), `src/views/forge.js`(블록), `index.html` `#forgeBlock`(`#reflection` 앞, `#cards` 밖), `src/main.js` `setForge`,
  `src/storage.js` 검증(`bk`, `wr`, `stk` 문자열 200자, `fx` 불리언), `src/styles.css` 끝 `.forge-*`.
- 결정(사용자 미확인): 기간 2026-11-09~2026-12-31 고정, 루틴 판정과 알림, 봇 요약과 분리, 운동 = `fx` 또는 운동 슬롯 `e`, 제목 입력은 prompt.
- 헬스 탭: `src/iron/ui/embedded.css` 전면 교체(Iron 토큰을 루틴 토큰 값으로, 시스템 글꼴, 세그먼트형 상체 하체와 화면 메뉴, 세트 행 '달성' 배경 제거, 스테퍼 폭 유연).
  `Header.tsx` 구조 변경(큰 제목 '헬스' + 설정, 세그먼트, 요약 칩 '🔥 n주', '다음 상체 n바퀴째'). Plex Mono import 제거(`main.js`, `mount.tsx`, 의존성은 남김). 차트 색과 글꼴 `charts/chartTheme.ts`도 새 토큰 값으로.
  Iron 화면 문구 가운뎃점을 쉼표로(프리셋 라벨 `presets.ts`는 저장 데이터와 엮여 그대로).

## 검증

- `npm test` 36 files / 402 tests(`test/forge.test.js` 13 추가), `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs` 통과, 브라우저 오류 0. v2 시나리오에 담금질(맨 위 섹션, 4줄, D-52, 종목 기록과 지움, 포지션 불변, 320/390 넘침 0) 추가. 화면 `/private/tmp/h2-routine-qa/forge-today-*.png`, `iron-*.png`.

## 남은 일

- 운영 반영(2026-11-09, 사용자 "앱으로 옮기지는 않은건가"): 커밋 6ae6a7e, gh-pages 8d1c216 → a015eab, `git push origin main` 054a0e2..6ae6a7e.
  번들 index-CqPGb8rB.js 약 15초 뒤 서빙, `--live-smoke` 통과(브라우저 오류 0). 서버와 launchd 변경 없음.
- 사용자 아이폰 확인: 앱을 다시 열면 맨 위에 담금질 블록, 헬스 탭 새 디자인.

---

# 시간표 다시 설계, 디자인 개편, 메인컨트롤 봇 동기화 — 2026-11-08 오후

## 현재 작업

사용자 요청(v2 배포 뒤): "생각보다 구려. 좀 더 시간표스럽게, 데일리 기준, weekly 기준으로. 전체 디자인을 더 세련되게, 메인 컨트롤 봇이랑 송수신할 수 있을까. 쭉 진행해줘".

- 시간표 탭 `src/views/plan.js` 다시 씀: `일간 | 주간` 전환(`h2-routine-plan-mode`, 기본 주간).
  주간 = 요일 x 아침, 점심, 저녁 칸 격자(`#planGrid .tt-cell[data-day][data-slot]`, 누르면 계획 이동, 토일 `.tt-we`, 지난 날 머리 `.tt-status`), 메모 `#planMemos`.
  일간 = 06~24시 시간축(`#planTimeline .tl-block[data-slot]`, `.tl-now`, `.tl-bed`), 이번 주 월요일~다음 주 일요일 이동, 그날 포지션.
  1분 갱신은 `renderPlanClock`(칸과 시간축만, 메모 입력 보존). `src/logic.js`에 `SLOT_WINDOW`(06~10, 12~14, 18~21), `DAY_START/END`, `BEDTIME`, `seoulMinute`.
- 오늘 탭 슬롯 블록에 하루 막대(`.daybar`, 세그먼트는 data-slot 없이 클래스만, 버튼 셋만 `[data-slot]`).
- 디자인: `src/styles.css` 전면 교체(시스템 글꼴, 새 토큰, 아이콘 탭 바, `.icon-btn`, `.seg-btn`). Plex Sans KR import 제거(Plex Mono는 헬스 탭용으로 유지). 헬스 탭은 손대지 않음.
  루틴 UI 문구와 주석의 가운뎃점 제거(투자 원칙 문구 '정독, 검토', 아카이브 내보내기 제목 등). 헬스 탭(Iron) 문구엔 가운뎃점 19곳이 남아 있다(프리셋 라벨이 저장 데이터와 엮여 이번엔 안 건드림).
- 봇 동기화: `src/botsync.js`(요약과 계획 페이로드, `applyServerPlans` 주 단위 u 비교), `src/reminders.js` `syncState`, `src/main.js` `syncAll`(기존 보고 트리거에 같이),
  `plans[월요일].u`(수정 시각, `validatePlans`가 검증). 서버 `scripts/reminder_service.py`: `POST /state`, 표 `plans`, `summaries`, `meta`, `bot`, `weekly` 명령,
  루틴 알림 끝 슬롯 한 줄. 문구와 명령은 `scripts/routine_bot.py`. 봇 쪽은 `alphasense/routine_bridge.py`(신규)와 `alphasense/bot_webhook.py` 명령 분기, `/help` 한 단락.
- 결정: 메모와 만족도 사유는 서버로 보내지 않는다(메모는 송은 일정). 이전 README의 '계획과 메모는 이 기기에만'을 이번에 바꿨다(슬롯 계획만 나감).
  봇 버튼(인라인 키보드)은 웹훅 allowed_updates 변경이 필요해 하지 않았다. 텍스트 명령만.

## 검증

- `npm test` 35 files / 389 tests(시간표 DOM 14, 봇 동기화 8, 하루 막대 2 추가). `npm run build` 통과(프리캐시 20개 435KB, 한글 웹폰트 제거).
- `/usr/bin/python3 -m unittest discover -s scripts -p 'test_*.py'` 38건(기존 21 + 17: /state 검증, 계획 충돌, 상속, 봇 명령, 주간 메시지, 알림 한 줄, 로캘 없는 하위 프로세스).
- alphasense: `test_bot_routine_bridge` 6건 + 기존 `test_bot_newsletter_html`, `test_llm_fallback`, processors 45건 통과(.venv).
- `node scripts/browser_qa.cjs`: 기존 흐름 + v2 시나리오(격자, 일간 보기 포함) + `botSyncScenario`(페이로드에 메모와 사유 없음, 봇 계획 적용, 메모 보존) 통과, 브라우저 오류 0.
- 운영 DB 사본으로 `status`, `bot /시간표`, `weekly --dry-run` 확인(새 표 생성, app_idle).

## 운영 반영 (2026-11-08 13:50~14:00)

1. 커밋 cf7ea56. `launchctl kickstart -k gui/$(id -u)/com.woogeun.routine.api` → localhost와 Funnel `/routine-api/health` 200, `/state` 무인증 401, 운영 DB에 새 표.
2. alphasense 봇 재시작(kickstart -k, PID 34763 → 93173). 재시작 전 확인: 다른 작업의 미커밋 모듈은 전부 10-19 13:53 프로세스 시작 전 수정이고 웹훅이 시작 때 import 하지 않음.
   `/alphasense/bot/health` ok. `routine_bridge.run('/시간표')`로 운영 DB 경로 확인(텔레그램 발송 없이).
3. `npm run deploy` → gh-pages 770ba43 → 5531b47(deploy cf7ea56), 번들 index-ByahW-bU.js 약 30초 뒤 서빙. `git push origin main` 1fb13a1..cf7ea56.
4. 라이브 스모크 통과(시간표 격자 7열, 15칸, 오늘 일요일이라 다음 주 W46, 브라우저 오류 0).
5. 리뷰 수정 f6d9d43: 메모 수정이 `plans[월요일].u`를 올리던 것을 뺐다(메모 입력 중 도착한 봇 계획이 건너뛰어지고 다음 동기화에 서버에서 덮이는 틈).
   QA에 메모 뒤 u 불변 단언. 재배포 gh-pages 8d1c216, 번들 index-TgjDl21j.js, 라이브 스모크 통과.

## 남은 일

- **일요일 20시 주간 메시지 launchd 미설치**: 자동 모드 분류기가 새 launchd 등록을 막았다. 사용자가 직접:
  `cp launchd/com.woogeun.routine.weekly.plist ~/Library/LaunchAgents/ && launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.woogeun.routine.weekly.plist`
- alphasense 변경은 미커밋: `bot_webhook.py`에 10-16 작업의 미커밋 변경이 섞여 있어 그대로 둠(새 파일 `routine_bridge.py`, `test_bot_routine_bridge.py`도 untracked).
- 사용자 아이폰 확인: 새 디자인, 시간표 일간과 주간, 봇 DM `/시간표`, `/슬롯 화 점심` 뒤 앱을 열어 반영되는지.

# v2 주간 운동 시간표 — 2026-11-08

## 현재 작업

사용자 요청: `routine-v2.html`(v2 프로토타입)과 v2 명세를 주며 "Routine_Tracker에 넣어두었어". 명세의 '7월 v1 프로젝트가 있으면 새로 만들지 말고
시간표를 얹고 저장 데이터를 v2로 이행' 분기. 충돌과 기본값을 계획으로 보고했고 사용자 "OK"(구현부터 배포까지).

- 결정(사용자 승인): 루틴 구성은 운영 앱 그대로(명세의 4종은 7월 v1 기준). 운동 슬롯은 평일 정상 조건만, 최소와 미달엔 영향 없음.
  활성일 `exerciseSlotStart`(처음 연 날)부터 판정해 소급 없음. 저장 키 그대로 두고 필드만 추가. 가져오기는 교체 → 합치기.
  문구는 가운뎃점 대신 쉼표, 스쿼트 대신 현재 습관명. 스트릭 규칙 유지, 라이트 모드 보류.
- `src/logic.js`: `SLOTS`, `SLOT_ORDER`, `SLOT_CUTOFF`(10, 14, 21시), `EXERCISE_SLOT`, `isSlot`, `dow`, `isWeekend`, `mondayOf`, `isoWeek`, `seoulHour`,
  `planFor`(그 전 가장 가까운 주의 슬롯 상속, 메모 제외, 없으면 전부 아침), `hasOwnPlan`, `plannedSlot`, `slotRequired`, `defaultPlanOffset`(토일 1),
  `gapsOf`(정상까지, 최소까지), `slotGuidance`(백업 순서 연쇄), `dayRecorded`. `statusOf`와 `completion`에 평일 슬롯, `calMonth` 월요일 시작,
  `monthlyRows`에 `slotDone`, `slotDays`, `wifeX`. `WEEKLIES` 항목에 `gap` 문구.
- `src/storage.js`: `v: 2`, `START_KEYS`에 `exerciseSlotStart`, `e`와 `plans` 검증(월요일 키, 슬롯 값, 메모 500자), `v`는 1, 2만.
  `mergeStates`(같은 날짜는 필드 단위 덮어쓰기라 만족도 사유 보존, 시작일과 활성일, 종료일은 이른 쪽, 같은 주 계획 교체, settings는 가져온 쪽에 있을 때만, 프로토타입 `targets` 버림).
- `src/views/plan.js`(신규 시간표), `src/views/today.js`(슬롯 블록 `renderSlot`, 포지션 줄, 이틀 연속 미달 배너, `#weekNo`, 스트립 토일 황동, 목표 숫자 쉼표 구분),
  `src/views/trends.js`(월요일 시작, 토일 황동, 장부 `슬롯`과 `송은 X` 열), `src/main.js`(시간표 탭, `toggleSlot`, `ownPlan`, `setPlanSlot`, `setPlanMemo`(입력마다 저장, 재렌더 없음),
  `rollOverDay`(자정에 시간표 기본 주도 재설정), `refreshSlotGuidance`(1분마다, 앱 복귀마다 슬롯 블록만), 합치기 가져오기, 초기화 2단계), `index.html`, `src/styles.css`.
- 테스트: `test/timetable-v2.test.js` 38, `test/plan.dom.test.js` 7, `test/today-slot.dom.test.js` 14. 기존 9건은 의도된 변경으로 기대값 갱신(v2 필드, 쉼표 구분자, 월요일 시작).
  `scripts/browser_qa.cjs`: `v2Scenario`(page.clock 한국 시간 고정, 기기 시간대 뉴욕), `--v2-only`, 기본 흐름과 라이브 스모크에 슬롯 블록, 주차, 시간표 확인.
- `routine-v2.html`은 v1 프로토타입처럼 참조용으로 커밋(배포 산출물 아님).
- 주의: 폰에서 업데이트된 앱을 처음 연 날이 `exerciseSlotStart`다. 오늘(일요일) 열면 내일 11-09(월)부터 평일 정상에 슬롯이 필요하다.

## 검증

- `npm test`: 34 files / 374 tests(기존 315 + 59). `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs`: 기존 흐름 + v2 시나리오 통과, 브라우저 오류 0. 1단계 완료 조건:
  일요일 21시 → 시간표 '다음 주 W46 11.9–11.15', 월요일 15시 습관 정상 + 슬롯 미완료 → 최소 포지션 / 슬롯 완료 → 정상 포지션,
  토요일 습관 정상 → 슬롯 없이 정상, 월요일 '어제 미달.' 배너, v1 JSON 파일 가져오기 → 장부 `26.06 1 1 28 3% — 1`, 날짜 옆 W46.
  그 밖에 시간 경과 안내(15시 점심 지남, 21시 마감), 계획 아침 → 실제 저녁런닝, 토요일에 다음 주(W47) 상속, 초기화 2단계, 320/390 가로 넘침 0, 장부 7열이 320px 카드 안에 들어감.
  화면: `/private/tmp/h2-routine-qa/v2-*.png`.

## 운영 반영 (2026-11-08 11:45~11:48, 사용자 "OK")

1. 커밋 e3ea3c1 → `npm run deploy`: 테스트 374 통과, 빌드, gh-pages a9b971c → 770ba43(deploy e3ea3c1), 번들 index-CMs-wz0x.js.
2. `git push origin main` ea30a38..e3ea3c1.
3. 서빙 번들 폴링: 11:47:01 옛 index-iaZW0064 → 11:47:17 새 index-CMs-wz0x(약 15초).
4. 라이브 스모크 통과(status 200, 카드 7, 슬롯 블록, 시간표 탭 7행, 오늘(일요일)이라 '다음 주 W46 11.9–11.15' 기본, 브라우저 오류 0). 화면 `/private/tmp/h2-routine-qa/production-plan-390.png`.
   알림 서버와 launchd는 바꾸지 않았다(루틴 알림은 최소 포지션 기준이라 슬롯과 무관).

## 남은 일

- 사용자 아이폰 확인(배포 URL). 2단계(홈 화면 아이콘, 자정 롤오버, v1 JSON 가져오기 실기기), 3단계(추이 다듬기), 라이트 모드는 보류.

---

# 알림 두 시간 간격 — 2026-11-03

## 현재 작업

사용자 요청: "앱 알림은 두시간마다 오면 좋을 것 같아." 해석: 기존 조건부 루틴 재촉의 간격 변경. 오전 9시부터 밤 9시까지 두 시간마다(9, 11, 13, 15, 17, 19, 21시)
어느 기기도 오늘 루틴이 최소 포지션 이상이라고 보고하지 않았으면 슬롯마다 한 번. 밤 11시 만족도 재촉은 그대로. 상태와 무관한 무조건 알림은 아니다.

- `scripts/reminder_service.py`: `KINDS` 사전을 `SCHEDULE`(시 → 종류)과 `KINDS` 튜플로. `kind_for`는 `SCHEDULE.get(hour)`. `BOT_HOURS = (21, 23)`.
  `reminders` 테이블에 `slot`(시) 추가, PK (day, kind, slot). `migrate`가 2026-10-30 스키마(day, kind)를 보존 이행(옛 행은 routine 21, reflection 23 슬롯).
  `remind`는 `slot = now.hour`로 슬롯마다 한 번(`already_attempted`는 같은 슬롯만). 결과에 `slot`, dry-run 에 `bot` 추가. `state().reminders`는 종류별 마지막 슬롯 상태.
  `deliver(bot=...)`: 낮 슬롯은 푸시만. 구독이 없으면 `skipped`, 푸시가 전부 실패하면 `failed`로 기록하고 봇으로 넘기지 않는다. 21시와 23시만 봇 폴백(봇은 하루 두 번 유지).
  문구: `routine_body(now)`. 낮 슬롯은 "오전 9시. 가슴을 당당히 펴고 있는가? 오늘 루틴은 아직 미달이다. 지금 한 포지션이라도 쌓자.", 21시는 기존 "밤 9시. …자자." 금요일 문구는 모든 슬롯.
  tag 는 그대로 `h2-routine-routine`이라 폰에는 최신 알림 하나만 남는다(SW renotify).
- `launchd/com.woogeun.routine.reminder.plist`(저장소 사본): StartCalendarInterval 8개(9, 11, 13, 15, 17, 19, 21, 23시). 설치본은 아직 21, 23시(승인 대기).
- 문구만: `index.html` 설정 안내, `src/push.js` 켜짐 문구, `src/main.js` 주석, README 알림 절.
- 결정(사용자 미확인): 09시 시작(조용한 시간은 밤 11시 뒤부터 아침 9시 전), 낮 슬롯 봇 폴백 없음, 낮 문구에 가슴 펴기 질문, 조건부 해석.
  가슴 펴기 O가 필수라 사실상 앱을 열어 다 채우기 전까지 두 시간마다 온다. 하루 첫 슬롯(9시)은 보고가 없어 늘 온다.
- API 재시작은 필요 없다: HTTP 핸들러는 `reminders` 테이블을 읽지 않고, `remind`는 launchd 가 매 슬롯 작업 트리의 새 코드로 새로 실행한다.
- 운영 DB 이행: 사본(`data/reminders.sqlite3` 복사)에서 `status`, `remind --dry-run`(13시 routine would_send, bot false), `--kind reflection` 확인 뒤
  운영 DB에 `status`를 실행해 이행 적용(아래 검증). 이행 전 reminders 행은 0건이었다(그동안 not_paired 로 기록 없음).

## 검증

- `PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s scripts -p 'test_*.py'`: 21건(기존 18 + 슬롯 반복과 중단, 낮 슬롯 봇 없음, 2026-10 스키마 이행).
- `npm test` 315건, `npm run build` 통과(문구 변경). 브라우저 QA 는 문구 단언이 없어 생략.
- `plutil -lint` OK.

## 운영 반영 (2026-11-03 13:06~13:15, 사용자 "ok")

0. 13:06 운영 DB 이행(`status` 실행): `reminders` 열 day, kind, slot, status, updated. 파일 0600 유지, `/health` ok, `remind --dry-run` → routine slot 13 would_send(bot false, 구독 1).
1. reminder plist 교체(bootout → cp → bootstrap): 설치본이 저장소 사본과 동일, Hour 8개(9, 11, 13, 15, 17, 19, 21, 23). state not running(캘린더 작업 정상).
2. `npm run deploy` → gh-pages a9b971c(deploy 38ca804), `git push origin main` fe9385a..38ca804.
3. 라이브 스모크: 서빙 번들이 index-iaZW0064 로 바뀐 것(두 번째 폴링, 약 30초)을 확인한 뒤 실행, 통과(status 200, 브라우저 오류 0).
4. 15:00 첫 두 시간 슬롯 발송 확인: `logs/reminder.log` 에 `{"action": "sent", "day": "2026-11-03", "kind": "routine", "slot": 15, "channel": "push"}`, `status` 는 routine_done false, reminders {"routine": "sent"}, 구독 1. DB 행 `2026-11-03|routine|15|sent`. 봇 폴백 없이 푸시만 나갔다(낮 슬롯 규칙대로).

---

# 가슴 펴기 일간 체크 추가 — 2026-11-03

## 현재 작업

사용자 요청: "여기 루틴에 가슴을 당당히 펴고 있는가도 넣어줘." 일간 O/X 체크 항목으로 구현, 로컬 검증까지 완료. 커밋은 로컬(main), 배포와 push 는 아래 승인 대기와 함께.

- `src/logic.js`: `POSTURE`(key `c`, 이름 '가슴 펴기', 부제 '당당히 펴고 있는가', 버튼 'O 폈다' / 'X 움츠렸다', `startKey: 'postureStart'`), `CHECKS = [POSTURE]`.
  `checksOf(state, ds)`(활성일부터), `checksMarked(state, ds)`(o/x 기록 여부). `HABITS`와 `goalsOf`에는 넣지 않아 설정 목표치, 배너 숫자, 막대, +N 버튼은 그대로다.
- 판정: `statusOf`는 활성일부터 `c === 'o'`가 아니면(X, 미응답) 그날 전체 미달. 송은과 달리 '해당없음'이 없다. `completion`은 0/1로 분모에 포함(활성일부터).
  `calMonth`의 오늘 '기록 있음'과 오늘 캔들 색은 `checksMarked`도 본다(X만 눌러도 pending 이 아니라 미달색).
- `habitMonthStats`가 `checks` 행(이름 '가슴 펴기', 단위 회, days 는 활성일부터, O=정상, 나머지=미달, 누적=O 일수)을 돌려주고 추이 표는 `habits, checks, weeklies` 순.
- `src/storage.js`: `START_KEYS`에 `postureStart`(처음 연 날로 채움), `c`는 `'o' | 'x' | null`만 통과.
- `src/views/today.js`: 송은 카드 다음, 주간 카드 앞에 `.card.check-card[data-check="c"]`(O/X 2버튼, aria-pressed, O면 'O' 플래그, X면 'X' 플래그). 그날 활성일 때만.
- `src/main.js`: `toggleCheck(key, v)`(같은 값 다시 누르면 null). `syncReflection`의 `routine` 불리언은 `statusOf`를 따르므로 밤 9시 푸시가 서버 변경 없이 이 항목을 포함한다.
- `index.html`: 배너 "가슴 펴기와 송은 룰 포함", 룰 노트에 '가슴 펴기 룰' 한 줄, 추이 표 주석에 "가슴 펴기 O". README 루틴 5개, 스키마 `c`, `postureStart`.
- 결정(사용자 미확인): O 필수(미응답도 미달)로 둔 것, 카드 위치(송은 다음), 카드 이름 '가슴 펴기' + 부제로 질문 원문, 추이 표 행으로 집계.
- 턱걸이와 같은 주의: 폰에서 업데이트된 앱을 처음 여는 날이 `postureStart`다. 그날부터 저녁에 O를 누르지 않으면 미달이고 밤 9시 알림이 온다.

## 검증

- `npm test`: 31 files / 315 tests(기존 299 + posture 14 + today.dom 2). `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs`: 시드 `postureStart: 오늘`, 오늘 카드 7개(다섯 번째가 가슴 펴기), O 클릭 → `c: 'o'` 저장과 플래그, 다시 클릭 → null, 어제 카드엔 없음.
  390/320/1200 가로 넘침 0, 브라우저 오류 0. 화면 `/private/tmp/h2-routine-qa/today-320.png` 확인.
- 라이브 스모크의 카드 수 기대값을 7로 올렸으므로 배포 전에는 `--live-smoke`가 실패한다(의도).

## 운영 반영 (2026-11-03 12:45~12:52, 사용자 "OK", 푸시 알림 항목의 승인 목록과 함께)

1. `launchctl kickstart -k gui/$(id -u)/com.woogeun.routine.api` → pid 80250, `/health` ok, `/push/key` 200, `data/vapid.json`(0600) 생성됨.
2. `npm run deploy` → gh-pages ad31b71(deploy 455eef2). `git push origin main` eefb279..455eef2(9c74fd6 푸시 알림 포함).
3. reminder plist 교체(bootout → cp → bootstrap): 설치본 StartCalendarInterval 21:00, 23:00 확인.
4. `pair` → `pairing_message_sent: true`(메인컨트롤 DM).
5. 라이브 스모크: Pages 빌드는 바로 끝났지만 CDN 이 약 2분간 옛 번들(index-D2Fyi04p)을 내보내 첫 실행은 카드 6≠7 로 실패.
   새 번들(index-CsoVa9kO)이 보인 뒤 재실행 통과(status 200, 카드 7, 브라우저 오류 0). 배포 직후엔 서빙 번들을 먼저 확인할 것.
6. 12:53 폰 구독 확인(paired_devices 1, subscriptions 1) 직후 `push-test` → `{"sent": 1, "statuses": [201], "dropped": 0}`.
   Apple 푸시 서비스로의 첫 실제 발송이 201 로 수락됐다. 폰 화면 표시는 사용자 확인 사항. 오늘 밤 21:00(루틴 미달 시), 23:00(만족도 미응답 시)이 첫 예약 발송.

---

# 앱 푸시 알림 — 2026-10-30

## 현재 작업

사용자 요청: "앱 알림을 설정해줄 수 있나?" 조사 결과 기존 밤 11시 메인컨트롤 봇 재촉은 2026-09-17 이후 한 번도 기기 연결이 안 됐다
(`data/reminders.sqlite3` devices 0, 연결 코드 1건 만료, `logs/reminder.log` 매일 `not_paired`). 해석: 홈 화면 앱(iOS)의 Web Push 알림.
코드와 로컬 검증까지 완료, 운영 반영은 승인 대기(아래).

- 발송기 `scripts/web_push.cjs`(신규): 외부 패키지 없이 Node 내장 crypto로 RFC 8291 aes128gcm + RFC 8292 VAPID. `keygen`, `send --vapid FILE`(stdin JSON).
  `test/web-push.test.js`가 RFC 8291 5절 본문과 바이트 비교(144바이트, RFC 예제 헤더의 Content-Length 145는 정오표), 복호화 왕복, JWT 서명 검증(ieee-p1363, aud, exp 12h), 410과 TimeoutError 보고.
- 서비스 워커 `public/push-sw.js`(신규): push → showNotification(항상), setAppBadge(1); notificationclick → 열린 창 focus 또는 openWindow.
  `vite.config.js` workbox.importScripts 로 생성 sw.js 가 로드. 빌드 확인: `dist/sw.js`에 `importScripts("push-sw.js")`, 프리캐시 목록에 push-sw.js(revision 포함이라 바꾸면 sw.js 가 갱신된다).
- 클라이언트 `src/push.js`(신규): support(ok / not-standalone(iOS Safari 탭) / unsupported), getStatus(denied / working / enabled / off), enable(code)
  = 권한 요청(탭 안) → `/push/key` → pushManager.subscribe(userVisibleOnly, 서버 키; 키가 바뀐 옛 구독은 풀고 새로) → code 있으면 `/pair`에 구독 동봉, 없으면 `/push/subscribe`.
  disable, resync(앱 열 때 바뀐 구독 재등록, 사라진 구독은 켜짐 표시 해제), prefetch(설정 탭에서 키 선조회). 켜짐 표시는 localStorage `h2-routine-push-endpoint`.
- `src/reminders.js`: `parseConnectCode` 분리, `connect(input, subscription?)`, `post(path, body)`(기기 인증), 큐 항목이 `{answered, routine}`(옛 boolean 큐는 로드 때 한 번 변환), fetch keepalive.
  상태 문구에서 가운뎃점 제거, "밤 11시 메인컨트롤 봇이" → "밤 11시에"(푸시일 수도 있어서).
- `src/main.js`: `push` 클라이언트(등록 객체는 registerSW 것 우선, 없으면 `navigator.serviceWorker.ready`), `renderPushControls`(상태 문구, 연결 버튼 라벨, 켜기/끄기 버튼 표시),
  `syncReflection`이 `routine: statusOf(state, today) !== 'miss'`를 같이 보냄, `save()` 뒤 1.5초 디바운스 동기화 + 숨김 때 즉시, 앱 열면 배지 지움, 연결 폼은 미연결 + 푸시 가능이면 `push.enable(code)`.
- `index.html` 설정: "메인컨트롤 알림" → "알림" 섹션, `#pushStatus`, `#reminderConnectBtn`(라벨 '연결하고 알림 켜기' / '이 기기 연결'), `#pushEnableBtn`, `#pushDisableBtn`.
- 서버 `scripts/reminder_service.py`: 종류 `KINDS = {routine: 21, reflection: 23}`, `remind(kind=None)`은 시각으로 종류 결정(`outside_schedule`).
  routine 은 어느 기기도 `routine=1`을 보고하지 않았을 때, reflection 은 기존 answered 규칙. `deliver`: 구독 있으면 푸시(2xx 하나면 sent/push, 404·410 구독 삭제), 없거나 전부 실패면 tg-notify.
  DB: `subscriptions(endpoint PK, device, p256dh, auth, created)`, `answers.routine`(COALESCE 로 routine 생략 시 유지), `reminders(day, kind)` — 옛 스키마는 `migrate`가 보존 이행.
  HTTP: `GET /push/key`, `POST /pair {code, subscription?}`(구독이 잘못되면 코드 소비 안 함), `/answer {day, answered, routine?}`, `/push/subscribe`, `/push/unsubscribe`(자기 기기 것만).
  VAPID `data/vapid.json`(0600)은 `ensure_vapid`가 serve 시작과 발송 때 만든다. Node 는 `/opt/homebrew/bin/node` 후보 절대경로. CLI `push-test` 추가. `pair` 메시지 문구 갱신(코드 한 줄, 홈 화면 앱 안내).
  텔레그램 문구도 새 질문("스스로에게 만족할만한 하루를 보냈는가?")으로 교체, 가운뎃점 제거.
- `launchd/com.woogeun.routine.reminder.plist`(저장소 사본): StartCalendarInterval 을 21:00, 23:00 배열로. `~/Library/LaunchAgents` 설치본은 아직 23:00 하나(승인 대기).
- 결정(사용자 미확인): 밤 9시 루틴 알림 추가와 그 시각, 최소 포지션 기준(미달일 때만), 금요일 문구, 푸시 우선 + 봇 폴백, 구독 등록에 기기 연결 요구(공개 엔드포인트에 아무나 구독 못 하게).
- `data/vapid.json`은 발송자 신원이다. 지우거나 재생성하면 기존 구독이 403으로 실패하고 정리도 안 돼 매일 봇 폴백만 남는다. 잃으면 폰에서 알림 끄기 → 켜기.
- 작동 중인 운영 서비스는 옛 코드로 돌고 있다. 오늘 밤 23:00 launchd `remind`는 작업 트리의 새 코드를 실행하지만 기기 0대라 `not_paired`로 끝난다(테스트로 확인).

## 검증

- `npm test`: 30 files / 299 tests(기존 282 + web-push 7 + push 7 + push-sw 3). `npm run typecheck`, `npm run build` 통과.
- `PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s scripts -p 'test_*.py'`: 18건(기존 8 + 10). 외부 발송은 mock, node keygen 은 실제 실행(0600, 87자 공개키).
- `node scripts/browser_qa.cjs`: SW 차단 상태라 `navigator.serviceWorker.ready`와 `Notification`을 가짜로 주입. 설정에서 '연결하고 알림 켜기' 한 번 → 권한 요청 1회, `/pair`에 구독 동봉,
  켜짐 문구, 끄기 → unsubscribe + `/push/unsubscribe`, 다시 켜기 → `/push/subscribe`. `/answer` 본문 키 `answered, day, routine`. 390/320/1200 가로 넘침 0, 브라우저 오류 0.
  화면: `/private/tmp/h2-routine-qa/settings-390.png`.
- 실제 푸시 서비스(Apple)로는 아직 한 번도 보내지 않았다. 폰에서 구독한 뒤 `python3 scripts/reminder_service.py push-test`로 확인해야 한다.

## 운영 반영 (승인 대기, 이 순서로) → 2026-11-03 실행 완료, 기록은 위 가슴 펴기 항목의 운영 반영 참조

1. `launchctl kickstart -k gui/$(id -u)/com.woogeun.routine.api` — 새 엔드포인트(`/push/key`, `/push/subscribe`)와 VAPID 키 생성.
2. `npm run deploy`(gh-pages) + `git push origin main`.
3. 저장소의 reminder plist를 `~/Library/LaunchAgents/`에 복사하고 bootout → bootstrap(21:00 추가).
4. `python3 scripts/reminder_service.py pair` — 메인컨트롤 DM 으로 연결 코드 발송. 그다음은 폰에서 한 번: 홈 화면 앱 → 설정 → 알림 → 코드 붙여넣고 '연결하고 알림 켜기'.
5. 구독 뒤 `push-test`로 실제 알림 확인, 라이브 스모크.

---

# 스쿼트 은퇴, 푸쉬업 단계, 만족도 문구, 과거 날짜 수정, 손익비 스냅샷 — 2026-10-29

## 현재 작업

사용자 요청: 스쿼트 항목 삭제, "스스로에게 만족할만한 하루를 보냈는가? (컨트롤 할 수 있는 건 오로지 나뿐)" 추가,
과거 날짜 수치 수정, 푸쉬업 단계 +5 +10 +25. 보고 후 추가 요청: 주 1회 손익비 스냅샷을 투자 원칙과 별도 항목으로, 그리고 끝까지(커밋, 배포) 진행.

- 손익비 스냅샷: 주간 항목을 `WEEKLIES = [INVESTMENT_REVIEW, RR_SNAPSHOT]` 데이터로 일반화. `weeklyStatus(state, ds, item)`가 공통 판정이고
  `investmentReviewStatus`는 호환 래퍼. `statusOf`, `completion`은 금요일에 활성 주간 항목마다 각각 건다(둘 다 활성이면 분모 +2).
  `habitMonthStats`가 `weeklies` 배열(투자 원칙, 손익비 순)을 돌려주고 `investment`는 호환용으로 남김. 추이 표는 `habits.concat(weeklies)`.
  `storage.js`가 주간 키(i, rr)를 boolean으로 검증하고 `rrSnapshotStart`를 START_KEYS로 채움. `main.js` `toggleWeekly(key)`가 `toggleInvestmentReview`를 대체.
  오늘 카드는 `renderWeeklyCard(item)`로 두 장, `data-weekly` 속성, 손익비 카드엔 대시보드 링크(`RR_SNAPSHOT.link`, /rr/ 슬래시 포함, 새 탭).
  문구는 item 필드(action, upcoming, open, statName) — 투자 원칙 문구는 기존 그대로, 새 항목 문구엔 가운뎃점 없음.
  결정(사용자 미확인): 마감은 투자 원칙과 같은 금요일. 폰에서 처음 여는 날이 `rrSnapshotStart`라 그 주 금요일부터 스냅샷 없으면 미달.

- 스쿼트: `HABITS`에서 지우지 않고 `endKey: 'squatEnd'`로 은퇴. `goalsOf(state, ds)`가 `ds >= squatEnd`면 제외, 날짜 없이(설정) 부르면 은퇴 습관 제외.
  지우면 `settings.s`가 `validateSettings`에서 거부돼 기록 전체가 fresh로 떨어지고(10-19 `settings.t` 때 거의 밟은 함정), 과거 날의 판정이 소급해 바뀐다.
  `squatEnd`는 `storage.js` START_KEYS에 합류 — load/import 때 없으면 오늘, `freshState`도 포함. 처음 연 날이 종료일(배포일 아님).
  `habitSpans(state)`(신규)가 은퇴 포함 전부를 돌려주고 `habitMonthStats`가 이걸 써서 종료일 전 표본만 세고 표본 0인 은퇴 행은 지운다.
  `resetGoals` 확인문은 활성 습관만. `ensureDay`의 `s: 0` 기본값은 그대로 두었다(무해, 스키마 호환).
- 만족도: 기존 맨 위 카드(`REFLECTION_QUESTION`) 문구를 "가슴에 손을 얹고 …" → "스스로에게 만족할만한 하루를 보냈는가?"로 바꾸고
  `REFLECTION_MOTTO` "컨트롤 할 수 있는 건 오로지 나뿐"을 질문 밑 한 줄로 추가. 추이의 만족도 섹션 제목, 부제도 같은 상수.
  **판정(`statusOf`)에는 넣지 않았다** — 같은 질문이 이미 있어 문구 교체로 해석했고, X를 그날 미달로 치는 건 사용자가 원하면 활성일 규칙으로 추가.
- 과거 날짜 수정: `main.js`에 `viewDate`(null=오늘) + `targetDay()` + `selectDay(ds)`(시작일~오늘로 클램프, undoStack 비움).
  addVal, undoVal, setDirect, toggleW, toggleInvestmentReview가 `targetDay()`에 쓴다. `renderToday(state, t, h, day)`:
  날짜, D+, 카드, 송은, 투자 원칙, 만족도는 `day` 기준, 연속 생존, 이달 정상, 배너는 `t` 기준. `index.html`에 `.date-row`(h1 + ◀ ▶ `#dayPrev` `#dayNext`),
  `#editNotice`(+ `#todayBtn`). 14일 스트립 칸은 `<button class="day">`(시작일 전 disabled), 선택 중이면 `.selected`.
  `renderReflection(…, isToday)`가 false면 `#reminderStatus` 대신 그날 날짜 표시(그 줄은 오늘 이야기라서). 롤오버 두 경로, 가져오기, 초기화에서 `viewDate = null`.
- 푸쉬업 `steps: [5, 10, 25]`.
- 글쓰기 규칙: 새로 넣은 한국어 문구에는 가운뎃점을 쓰지 않았다. 기존 `join('·')` 숫자 구분자와 테스트 단언은 그대로.

## 검증

- `npm test`: 27 files / 282 tests 통과(기존 249 + `test/squat-retire.test.js` 14 + `test/rr-snapshot.test.js` 11 + today.dom 4 + settings.dom 1 + trends.dom 2 + reflection.dom 1,
  기존 테스트는 픽스처만 갱신). 픽스처 갱신: storage, pullup, reflection.dom이 load/import/freshState의 `squatEnd`, `rrSnapshotStart` 채움에 맞춤.
  today.dom 골격에 새 id 추가, 핸들러 `toggleInvestmentReview` → `toggleWeekly`, 카드 수 +1(손익비).
  squatEnd 없는 옛 픽스처(logic, trends-logic, settings-logic)는 무수정 통과 = 소급 없음의 증거.
- `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs`: 390/320/1200 가로 넘침 0, 브라우저 오류 0. 오늘 카드 6개(푸쉬업, 턱걸이, 독서, 송은, 투자 원칙, 손익비 스냅샷), 푸쉬업 버튼 +5 +10 +25.
  손익비 카드: 완료 → `rr: true` 저장, 투자 원칙 aria-pressed 불변, 취소 → 삭제, 링크 target _blank.
  ◀ 로 어제: 안내 표시, 어제 카드에 스쿼트(은퇴 전) 있고 턱걸이 없음, +5/+50이 어제 기록에만 쓰임(오늘 p 30 유지), 스트립 칸 왕복, '오늘로' 복귀.
  시드에 `squatEnd: 오늘`, `rrSnapshotStart: 오늘`. 라이브 스모크 단언은 새 질문 문구, 모토, 카드 6개로 갱신(배포 후 실행).
  화면: `/private/tmp/h2-routine-qa/today-390.png`, `today-past-390.png`, `today-320.png`. 320에서 ◀ ▶ 는 날짜 아래 줄로 내려간다.
- 폰에서 업데이트된 앱을 처음 여는 날이 `squatEnd`가 된다. 그날부터 스쿼트 없이 정상/최소 판정. 그 전 날짜로 돌아가 수정하면 스쿼트 카드가 다시 보인다(그날 기준이라 정상).

## 배포

- 사용자 승인("OK", 끝까지 진행) 후 기능 소스 `40a835f` 커밋, `npm run deploy`로 `gh-pages` `468297a` 강제 푸시(테스트 282건, 빌드 통과), `origin/main` push(`1a8272b..40a835f`).
- 공개 URL이 새 번들(`index-D2Fyi04p.js`)을 서빙하는 것을 확인한 뒤 `node scripts/browser_qa.cjs --live-smoke`: HTTP 200, 새 질문 문구와 모토, 카드 6개, 손익비 카드,
  추이와 아카이브, 헬스 탭 마운트, 브라우저 오류 0.
- 폰에서 업데이트된 앱을 처음 여는 날이 `squatEnd`이자 `rrSnapshotStart`가 된다. 그날부터 스쿼트 없이 판정하고, 그 주 금요일부터 손익비 스냅샷이 없으면 금요일 미달.
- 헬스 탭 하체 프로그램의 스쿼트(`ironterminal:v1`)는 손대지 않았다.

---

# 턱걸이 20회 추가 — 2026-10-19

## 현재 작업

사용자 요청: 루틴에 턱걸이 20회를 추가한다. 코드 수정과 로컬 검증까지 진행, 커밋과 배포는 승인 대기.

- `src/logic.js` HABITS에 `t` 턱걸이(정상 20회, 최소 5회, +5/+10/+20). 푸쉬업, 스쿼트 다음, 독서 앞. `startKey: 'pullupStart'`.
- 소급 금지: 투자 원칙(`investmentReviewStart`)과 같은 활성일 규칙. `goalsOf(state, ds)`가 활성일 전 날짜에선 턱걸이를 빼므로
  기존 스트릭, 정상률, 장부, 히트맵, 어제 미달 배너가 바뀌지 않는다. 활성일 필드가 없는 상태(옛 테스트 픽스처)에선 없는 습관으로 본다.
  설정 화면은 `goalsOf(state)`(날짜 없음)로 활성화된 습관 전부를 보여 준다.
- `src/storage.js`: `START_KEYS`(investmentReviewStart, pullupStart)를 load/import 때 없으면 오늘로 채운다(`activateFeatures`). `freshState`도 포함.
  검증은 날짜 형식, `t` 0 이상 숫자, settings 허용 키를 HABITS에서 파생(이전엔 p/s/r 하드코딩이라 `settings.t` 저장 후 다음 로드에서 fresh로 떨어질 뻔했다).
- `src/main.js`: undoStack을 HABITS에서 생성(`emptyUndo`, 5곳), 새 날 기본 기록 `t: 0`, 목표 되돌리기 확인문도 HABITS에서 생성.
- `src/views/today.js`: 오늘 기준 `goalsOf(state, t)`, undoStack에 키가 없어도 렌더.
- `habitMonthStats`: 습관별 `days`(자기 표본 일수)로 비율. 활성일 전 달의 턱걸이 행은 0, 비율 —. 옛 습관 수치는 그대로.
- `index.html` 룰 노트 기본 숫자 4개, '세 습관 모두' → '일간 습관 모두'. README 습관 목록, 스키마(`pullupStart`, `t`).
- 결정(사용자 미확인): 최소 5회와 +5/+10/+20은 독서(20분, 최소 5분) 패턴. 설정에서 바꿀 수 있다. 헬스 탭 pullup 프리셋은 별개 저장소라 손대지 않음.

## 검증

- `npm test`: 25 files / 249 tests 통과(기존 230 + `test/pullup.test.js` 17 + settings.dom, today.dom 각 1).
  storage, reflection.dom 픽스처는 load/import가 `pullupStart`를 채우는 변화에 맞춰 갱신. 기존 logic, trends 테스트는 무수정 통과(소급 없음의 증거).
- `npm run typecheck`, `npm run build` 통과.
- `node scripts/browser_qa.cjs`: 390/320/1200 가로 넘침 0, 브라우저 오류 0, 오늘 카드 6개(세 번째 턱걸이). 시드에 `pullupStart: 오늘`, 오늘 기록 `t: 5`.
- dist 수동 스크린샷(390px, 활성일=오늘, 17~18일 세 습관 정상): 턱걸이 카드 5/20회 '최소', 연속 생존 3일, 17~18일 캔들 정상 유지, 설정 4행.

## 배포

- 사용자 승인(2026-10-19 "OK") 후 기능 소스 `8c0827b` 커밋, `npm run deploy`로 `gh-pages` `b8da299` 강제 푸시(테스트 249건, 빌드 통과).
- 사용자 요청으로 `origin/main` push 완료(`b4bb545..dac274b`).
- 배포 15초 뒤 공개 URL이 새 번들(`index-20dEB1Gg.js`)을 서빙. `node scripts/browser_qa.cjs --live-smoke`: HTTP 200, 질문과 추이, 헬스 탭 마운트, 브라우저 오류 0. 공개 HTML에 바뀐 룰 노트 문구 확인.
- 폰에서 업데이트된 앱을 처음 여는 날이 `pullupStart`가 된다(배포일이 아님). 그날부터 턱걸이 없이는 미달. 밤늦게 처음 열면 그날 바로 5회가 필요하다.

---

# 헬스 탭 — Iron Terminal 통합 — 2026-10-13

## 현재 작업

사용자 요청: 기존 헬스 루틴(Iron Terminal, 맥미니 /iron/)을 루틴 앱의 하단 탭으로 합친다.
승인 후 진행. 공개 저장소에 Iron 화면 코드가 올라가는 점은 사용자가 수락했다.

- `src/iron/`(domain·storage·ui) 이식, `test/iron/` 116건. `test/iron-mount.dom.test.jsx` 2건 추가.
- 하단 탭 `오늘 · 추이 · 헬스 · 설정`. 헬스 탭은 처음 열 때 `src/iron/mount.tsx` 동적 import → `#screen-iron`.
- embedded 모드(`App embedded`): Iron 하단 네비·InstallPrompt·UpdateToast 대신 헤더 아래 `SubNav`.
  `src/iron/ui/embedded.css` 에 셸 보정(sticky 묶음, 보조 메뉴, 좁은 폭 헤더 줄바꿈).
- Iron CSS 는 `vite.config.js` 의 postcss-prefix-selector 로 `.iron-root` 아래로만 적용. `:root/html/body` → `.iron-root`.
- `@vitejs/plugin-react` 6 은 babel 8 을 요구해 vite-plugin-pwa(babel 7)와 충돌 → 미사용. Vite 내장 JSX 변환으로 빌드·테스트 모두 정상(Fast Refresh 만 없음).
- 저장 키 분리 유지. 기록 이사(2026-10-14 추가): `src/iron/storage/transfer.ts`(IRONMOVE1.gz/b64 코드, 양쪽 앱 동일 파일) + `src/iron/transfer-apply.ts`(스토어 적용·교체 전 preimport 백업).
  새 앱: 설정 '예전 기록 이사' 카드(붙여넣기), 대시보드 빈 상태 '예전 기록 이사' 버튼, `main.js` 의 `#iron-import=` 해시 처리.
  예전 앱(`~/projects/iron-terminal`, 루트 repo): `MigrateBanner`(이사 코드 복사 / 새 앱으로 이동) — `npm run build` 로 dist 갱신, launchd 정적 서버가 즉시 서빙(재시작 불필요). 테스트 120건.
  iOS 홈 화면 PWA 는 Safari 와 저장소가 분리돼 URL 경로가 닿지 않는다 → 클립보드 경로가 기본.

- 세트 수 조정(2026-10-14): `src/iron/domain/sets.ts`(initialSetCount·appendSet·removeSetAt·clamp 1~12). 기록 화면 종목 카드에 ＋ 세트 추가 / × 삭제, 카드 머리 세트 수 실시간. 다음 기록은 마지막에 한 세트 수로 시작(기존은 max(기본, 지난)로 늘어나기만 했음). 설정 '기본 세트 수' 카드 + `App.updateSetCount`. 대시보드 '예전 기록 이사' 버튼 제거(사용자가 이사 불필요 확정). 예전 /iron/ launchd 서비스 bootout+disable, 컨트롤타워 iron_terminal 항목 제거.

## 검증

- `npm test`: 24 files / 230 tests 통과(루틴 102 + Iron 120 + 세트 4 + 마운트·이사 4). `npm run typecheck` 통과.
- `npm run build`: mount 청크 265KB(gz 83KB) 분리, Iron CSS 19KB 전부 `.iron-root` 접두사(bare :root/body/button 0건). 청크는 `dist/sw.js` 프리캐시 목록에 포함되나 오프라인 동작은 미검증(QA 는 SW 차단).
- `node scripts/browser_qa.cjs`: 390/320/1200px 가로 넘침 0, 브라우저 오류 0, 헬스 탭 마운트·보조 메뉴 5개·하단 네비 없음·루틴 탭 폰트 비오염 확인.
  시드의 9월 고정 날짜가 달이 바뀌며 O 비율 50% 기대를 깨뜨려 이번 달 1일 기준으로 보정.
  화면: `/private/tmp/h2-routine-qa/iron-390.png`, `iron-320.png`, `iron-1200.png`.

## 배포

- 기능 소스 `b1092e8` 커밋, `npm run deploy` 로 `gh-pages` `142c00a` 배포(테스트·빌드 통과 후 push). 공개 URL 라이브 스모크(헬스 탭 포함)는 `node scripts/browser_qa.cjs --live-smoke` 로 확인.
- 원본 `~/projects/iron-terminal/`·launchd `com.woogeun.ironterminal.serve`·컨트롤타워 `iron_terminal` 항목은 사용자가 폰에서 이사 확인한 뒤 정리.

---

# 하루 만족도 추이와 X 사유 아카이브 — 2026-09-17

## 현재 작업

사용자가 추이에 하루 만족도를 명확히 표시하고 X 사유를 계속 아카이브하도록 요청했다.
질문 없이 수정·검증·배포까지 진행하며, 기존 배포 승인도 이어진다.

- 추이 상단에 선택 월의 O/X 일수·O 비율과 월별 비교표.
- 기본 달력은 하루 만족도 O/X/미응답. 날짜를 누르면 그날 사유 표시.
  기존 루틴 달성 달력·스트릭은 `루틴 달성` 탭으로 전환해 확인.
- X 사유 아카이브는 달력의 선택 월과 독립적으로 모든 날짜를 최근 순으로 표시.
  기간 필터, 날짜/사유 검색, 20건 단위 더 보기, 전체 Markdown 내보내기 제공.
- 나중에 O 또는 미응답으로 변경해도 기존 `selfReason`은 보관하며 현재 상태를 함께 표시.
- O 비율은 `O / (O + X)`, 오늘 포함. 미응답과 미래 날짜는 분모에서 제외.
- 기존 `h2-routine-v1` 및 일별 기록은 변경·이관하지 않는다. 전체 JSON 백업에도 기존처럼 포함.
- 사유는 현재 브라우저에 누적 저장하며 서버로 전송하지 않는다. 알림 서버·예약·plist 변경 없음.

## 변경 경로

- `src/reflection.js`: 월별 집계, 전체 사유 조회, Markdown 생성.
- `src/views/reflection.js`, `src/views/trends.js`, `src/main.js`, `src/styles.css`, `index.html`.
- `test/reflection-logic.test.js`, `test/reflection.dom.test.js`, `test/trends.dom.test.js`, `scripts/browser_qa.cjs`.

## 검증

- `npm test`: 11 files / 102 tests 통과.
- `npm run build`: Vite/PWA 빌드 통과.
- `node scripts/browser_qa.cjs`: Chrome 320/390/1200px 통과, 가로 넘침/브라우저 오류 0.
  월간 O 비율, O/X 달력과 사유 열람, 여러 달 아카이브, 검색/기간 필터 유지,
  전체 사유 Markdown 및 기존 JSON 백업 다운로드, 기존 기록 보존 검증.
  외부 알림 API는 mock. 화면: `/private/tmp/h2-routine-qa/trends-390.png` 등.
- `git diff --check` 통과.

## 배포 완료

- 기능 소스 `99b353e`를 `origin/main`에 반영, `npm run deploy`로 `gh-pages` `e692c1e` 배포.
- GitHub Pages run `35122465988` 완료·성공 확인.
- `node scripts/browser_qa.cjs --live-smoke`: 공개 URL HTTP 200, 최상단 질문,
  기본 만족도 달력·집계 및 X 사유 아카이브 표시 확인. 390px 가로 넘침/브라우저 오류 없음.
- 공개 화면: `/private/tmp/h2-routine-qa/production-trends-390.png`.

초기 O/X·알림 구현과 기존 운영 설정: [이전 인수인계](docs/agent-history/2026-09-17-reflection-reminder-initial.md).
