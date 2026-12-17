/* 기존 workspace Playwright/Chrome 재사용. 알림 API와 외부 발송은 모의 처리한다. */
const { chromium } = require('/Users/ourteam/projects/holdem-tutor/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const dist = path.resolve(__dirname, '../dist');
const report = '/private/tmp/h2-routine-qa';
const api = 'https://macmini.taile484c7.ts.net/routine-api';
const vapidKey = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const oldRecord = { p: 100, s: 30, r: 20, w: 'o', i: true, self: 'x', selfReason: '오래된 사유도 아카이브에 남는다.' };
// 선택 월 O 비율 50% 기대: 이번 달 1일 O + 오늘 X. 9월 고정 날짜는 달이 바뀌면 0%가 돼 깨졌다(2026-10-13).
const firstOfMonth = date.slice(0, 8) + '01';
// pullupStart=오늘: 턱걸이(2026-10-19 추가)는 활성일부터만 판정 — 옛 기록은 세 습관 기준 그대로.
// squatEnd=오늘: 스쿼트(2026-10-29 은퇴)는 오늘부터 판정 제외 — 어제까지의 카드와 판정에는 그대로 남는다.
const yesterday = new Date(date + 'T12:00:00+09:00'); yesterday.setDate(yesterday.getDate() - 1);
const yesterdayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(yesterday);
// rrSnapshotStart=오늘: 손익비 스냅샷(2026-10-29 추가) 주간 카드는 활성일부터.
// postureStart=오늘: 가슴 펴기(2026-11-03 추가) O/X 카드는 활성일부터, 어제 카드엔 없다.
const seed = { startDate: '2026-08-19', investmentReviewStart: '2026-08-19', rrSnapshotStart: date, pullupStart: date, squatEnd: date, postureStart: date,
  days: { '2026-08-19': oldRecord,
    '2026-08-20': { self: 'o', selfReason: 'O로 바꾼 뒤에도 남겨둔 사유' },
    ...(firstOfMonth === date ? {} : { [firstOfMonth]: { self: 'o' } }),
    [date]: { p: 30, t: 5, r: 5, w: null } } };
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/h2-routine\//, '');
  const file = path.resolve(dist, relative || 'index.html');
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

/* v2 주간 운동 시간표 — 시계를 한국 시간으로 고정해 1단계 완료 조건 다섯 개를 실제 화면에서 확인한다.
   기기 시간대는 일부러 뉴욕(판정과 시간 안내는 한국 시간이어야 한다). 시드는 v2 이전(활성일 없음)의 운영 기록 모양. */
const V2_FULL = { p: 100, t: 20, r: 20, w: null, c: 'o' };
const v2Seed = {
  startDate: '2026-07-23', investmentReviewStart: '2026-08-19', rrSnapshotStart: '2026-10-29',
  pullupStart: '2026-10-19', squatEnd: '2026-10-29', postureStart: '2026-11-03',
  days: {
    '2026-11-06': { ...V2_FULL, i: true, rr: true },          // 금, 주간 항목까지 정상(시간표 전이라 슬롯 없이 정상)
    '2026-11-07': { ...V2_FULL, self: 'o' }                    // 토 정상, 일요일(11-08)은 비워 둔다 → 월요일에 어제 미달 배너
  }
};
const v1Sample = { startDate: '2026-06-01', days: {
  '2026-06-01': { p: 100, s: 100, r: 20, w: 'o' }, '2026-06-02': { p: 30, s: 30, r: 5, w: null }, '2026-06-03': { p: 0, s: 0, r: 0, w: 'x' }
} };
const kst = iso => new Date(iso + '+09:00');
function isoWeekOf(ds) { // ISO 8601: 그 주 목요일이 속한 해의 몇 번째 주
  const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
const isWeekendDs = ds => [0, 6].includes(new Date(ds + 'T00:00:00Z').getUTCDay());

async function v2Scenario(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], dialogs = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => { dialogs.push(dialog.message()); dialog.accept(); });
  await page.route(api + '/**', route => route.fulfill({ json: { ok: true, key: vapidKey } }));
  await page.addInitScript(data => {
    if (!localStorage.getItem('h2-routine-v1')) localStorage.setItem('h2-routine-v1', JSON.stringify(data));
  }, v2Seed);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
  const noOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  const noDot = async selector => assert.equal((await page.locator(selector).innerText()).includes('·'), false, selector + ' 가운뎃점');
  const card = name => page.locator('#cards .card', { hasText: name }).first();
  const ttCell = (ds, slot) => page.locator(`#planGrid .tt-cell[data-day="${ds}"][data-slot="${slot}"]`);

  // A. 일요일 21시: 업데이트 후 처음 연 날 → v2 이행, 시간표는 다음 주(W46)로 열린다 (완료 조건 1)
  await page.clock.setFixedTime(kst('2026-11-08T21:00:00'));
  await page.goto(origin + '/h2-routine/', { waitUntil: 'networkidle' });
  let saved = await stored();
  assert.equal(saved.v, 2);
  assert.equal(saved.exerciseSlotStart, '2026-11-08');
  assert.deepEqual(saved.days['2026-11-06'], v2Seed.days['2026-11-06']);
  assert.equal(await page.locator('#weekNo').innerText(), 'W45');
  assert.equal(await page.locator('#slotBlock').isVisible(), true);
  assert.equal(await page.locator('#slotBlock .card-sub').innerText(), '주말, 송은 시간');
  assert.equal(await page.locator('#cards .card').count(), 6); // 손익비 스냅샷은 2026-11-09 은퇴(처음 연 날부터 카드 없음)
  assert.equal(await page.locator('[data-weekly="rr"]').count(), 0);
  await page.locator('[data-tab="plan"]').click();
  assert.equal(await page.locator('#planWeeks [aria-pressed="true"]').innerText(), '다음 주\nW46 11.9–11.15');
  assert.equal(await page.locator('#planGrid .tt-day').first().getAttribute('data-day'), '2026-11-09');
  assert.equal(await page.locator('#planGrid .tt-cell').count(), 15);
  assert.equal(await page.locator('#planGrid .tt-we').count(), 2);
  assert((await page.locator('#planInherit').innerText()).includes('전부 아침'));
  await ttCell('2026-11-09', 'noon').click();
  await ttCell('2026-11-10', 'run').click();
  const stampBeforeMemo = (await stored()).plans['2026-11-09'].u;
  await page.locator('#planMemos input[data-day="2026-11-09"]').fill('송은 회식');
  saved = await stored();
  const { u: planStamp, ...plan46 } = saved.plans['2026-11-09'];
  assert.equal(planStamp, stampBeforeMemo);                         // 메모는 서버로 안 가서 u를 바꾸지 않는다
  assert.deepEqual(plan46, { 1: 'noon', 2: 'run', 3: 'am', 4: 'am', 5: 'am', m1: '송은 회식' });
  assert.equal(typeof planStamp, 'number');                        // 봇 동기화의 주 단위 마지막 수정 시각
  assert.equal(await ttCell('2026-11-09', 'noon').locator('.tt-block').getAttribute('class'), 'tt-block plan');
  assert.equal(await page.locator('#planCount').innerText(), '아침 3, 점심 1, 저녁런닝 1');
  assert.equal(await page.locator('#planInherit').isVisible(), false);
  await noDot('#screen-plan');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
    await page.screenshot({ path: path.join(report, 'v2-plan-sunday-' + width + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // 일간 보기: 일요일 21시는 송은 시간과 지금 선, 다음 날(월)은 점심 계획과 메모
  await page.locator('#planModes [data-mode="day"]').click();
  assert.equal(await page.locator('#planWeekView').isVisible(), false);
  assert.equal(await page.locator('#planTimeline .tl-we').innerText(), '송은 시간');
  assert.equal(await page.locator('#planTimeline .tl-now').innerText(), '21:00');
  await page.locator('#planDayHead [data-nav="1"]').click();
  assert.equal(await page.locator('#planTimeline .tl-block[data-slot="noon"]').getAttribute('class'), 'tl-block plan');
  assert.equal(await page.locator('#planDayMemo input').inputValue(), '송은 회식');
  await page.locator('#planTimeline .tl-block[data-slot="am"]').click();   // 일간에서도 계획을 옮길 수 있다
  assert.equal((await stored()).plans['2026-11-09'][1], 'am');
  await page.locator('#planTimeline .tl-block[data-slot="noon"]').click();
  assert.equal((await stored()).plans['2026-11-09'][1], 'noon');
  await noDot('#screen-plan');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
    await page.screenshot({ path: path.join(report, 'v2-plan-day-' + width + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#planModes [data-mode="week"]').click();
  await page.locator('#planWeeks [data-offset="0"]').click();
  assert.equal(await page.locator('#planWeeks [aria-pressed="true"]').innerText(), '이번 주\nW45 11.2–11.8');

  // B. 월요일 15시: W46, 점심 계획 지남 → 백업 안내. 습관 정상 + 슬롯 미완료 → 최소, 슬롯 완료 → 정상 (완료 조건 2, 3, 5)
  await page.clock.setFixedTime(kst('2026-11-09T15:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#weekNo').innerText(), 'W46');
  assert.equal(await page.locator('#banner').isVisible(), true);
  assert.equal(await page.locator('#bannerHead').innerText(), '어제 미달.');
  assert.equal(await page.locator('#slotBlock .slot-plan').innerText(), '계획 점심');
  assert.equal(await page.locator('#slotBlock .slot-note').innerText(), '점심 슬롯 지남. 백업: 퇴근 런닝.');
  assert.equal(await page.locator('#slotBlock [data-slot="noon"]').getAttribute('class'), 'btn planned');
  for (let i = 0; i < 4; i++) await card('푸쉬업').locator('.btn', { hasText: '+25' }).click();
  await card('턱걸이').locator('.btn', { hasText: '+20' }).click();
  await card('독서').locator('.btn', { hasText: '+20' }).click();
  await page.locator('[data-check="c"] .btn', { hasText: 'O 폈다' }).click();
  assert.equal(await page.locator('#posLine .pill').innerText(), '최소 포지션');
  assert.equal(await page.locator('#posLine .pos-gap').innerText(), '정상까지 운동 슬롯');
  await page.screenshot({ path: path.join(report, 'v2-today-monday-before-slot-390.png'), fullPage: true });
  // 오늘 화면 맨 위: 27 담금질 블록은 2026-12-16에 없앴고 그 자리가 2027 카운터. 이 시계(2026-11-09)는 시작일 전이라 숨어 있다
  assert.equal(await page.evaluate(() => document.querySelector('#screen-today > section').id), 'y27Brief');
  assert.equal(await page.locator('#forgeBlock').count(), 0);
  assert.equal(await page.locator('#y27Brief').isHidden(), true);
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await noOverflow(); }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#slotBlock [data-slot="noon"]').click();
  assert.equal(await page.locator('#posLine .pill').innerText(), '정상 포지션');
  assert.equal(await page.locator('#slotBlock .slot-note').innerText(), '계획대로 완료.');
  assert.equal((await stored()).days['2026-11-09'].e, 'noon');
  await page.locator('#slotBlock [data-slot="noon"]').click(); // 다시 누르면 취소
  assert.equal(await page.locator('#posLine .pill').innerText(), '최소 포지션');
  await page.locator('#slotBlock [data-slot="run"]').click();
  assert.equal(await page.locator('#slotBlock .slot-note').innerText(), '계획 점심 → 실제 저녁런닝.');
  assert.equal(await page.locator('#posLine .pill').innerText(), '정상 포지션');
  await noDot('#slotBlock'); await noDot('#posLine'); await noDot('#banner');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
    await page.screenshot({ path: path.join(report, 'v2-today-monday-' + width + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="plan"]').click();
  assert.equal(await page.locator('#planWeeks [aria-pressed="true"]').innerText(), '이번 주\nW46 11.9–11.15');
  assert.equal(await ttCell('2026-11-09', 'run').locator('.tt-block').getAttribute('class'), 'tt-block done');
  assert.equal(await ttCell('2026-11-09', 'noon').locator('.tt-block').getAttribute('class'), 'tt-block ghost');
  await page.locator('[data-tab="today"]').click();

  // 자정 경계: 시간 경과 안내는 1분 갱신으로 바뀐다(다시 그리기 없이 21시 → 마감 안내)
  await page.locator('#slotBlock [data-slot="run"]').click(); // 취소해서 비운다
  await page.clock.setFixedTime(kst('2026-11-09T21:05:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await page.locator('#slotBlock .slot-note').innerText(), '오늘 슬롯 비었음. 최소 포지션(푸쉬업, 턱걸이)으로 마감.');
  await page.locator('#slotBlock .slot-off').click();   // 운동 안 함(e='off') — 비운 것과 구별, 판정은 같다
  assert.equal((await stored()).days['2026-11-09'].e, 'off');
  assert.equal(await page.locator('#slotBlock .slot-note').innerText(), '운동 안 함으로 기록. 오늘은 최소 포지션까지만 찍힌다.');
  assert.equal(await page.locator('#slotBlock .slot-off').getAttribute('aria-pressed'), 'true');
  await page.locator('#slotBlock .slot-off').click();
  assert.equal((await stored()).days['2026-11-09'].e, null);
  await page.locator('#slotBlock [data-slot="run"]').click();

  // C. 토요일 12시: 습관 정상이면 슬롯 없이 정상. 시간표는 다음 주(W47)로 열리고 W46 계획을 물려받는다 (완료 조건 1, 2)
  await page.clock.setFixedTime(kst('2026-11-14T12:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  for (let i = 0; i < 4; i++) await card('푸쉬업').locator('.btn', { hasText: '+25' }).click();
  await card('턱걸이').locator('.btn', { hasText: '+20' }).click();
  await card('독서').locator('.btn', { hasText: '+20' }).click();
  await page.locator('[data-check="c"] .btn', { hasText: 'O 폈다' }).click();
  assert.equal(await page.locator('#posLine .pill').innerText(), '정상 포지션');
  assert.equal((await stored()).days['2026-11-14'].e, undefined);
  await page.locator('[data-tab="plan"]').click();
  assert.equal(await page.locator('#planWeeks [aria-pressed="true"]').innerText(), '다음 주\nW47 11.16–11.22');
  assert((await page.locator('#planInherit').innerText()).includes('직전 계획을 물려받았다'));
  assert.deepEqual(await page.locator('#planGrid .tt-cell[aria-pressed="true"]').evaluateAll(els => els.map(e => e.dataset.slot)),
    ['noon', 'run', 'am', 'am', 'am']);
  assert.equal(await page.locator('#planMemos input[data-day="2026-11-16"]').inputValue(), ''); // 메모는 물려받지 않는다

  // D. v1 JSON 가져오기(합치기) → 월별 장부에 그 달이 나타난다 (완료 조건 4). 장부 7열, 캘린더 월요일 시작
  await page.locator('[data-tab="settings"]').click();
  await page.setInputFiles('#importFile', { name: 'v1.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(v1Sample)) });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('h2-routine-v1')).startDate === '2026-06-01');
  assert(dialogs.some(m => m.includes('합칠까')), '합치기 확인 창');
  assert(dialogs.some(m => m.startsWith('가져오기 완료: 새 날짜 3일')), '완료 알림');
  saved = await stored();
  assert.deepEqual(saved.days['2026-06-01'], v1Sample.days['2026-06-01']);
  assert.equal(saved.days['2026-11-09'].e, 'run');                 // 기존 기록 보존
  assert.equal(saved.plans['2026-11-09'].m1, '송은 회식');
  assert.equal(saved.exerciseSlotStart, '2026-11-08');             // 활성일은 더 이른 쪽(기기)
  await page.locator('[data-tab="trends"]').click();
  const ledger = await page.locator('#monthBody tr').evaluateAll(trs => trs.map(tr => [...tr.children].map(td => td.textContent)));
  assert.deepEqual(ledger.at(-1), ['26.06', '1', '1', '28', '3%', '—', '1']);
  assert.deepEqual(ledger[0].slice(0, 1).concat(ledger[0].slice(5)), ['26.11', '1/5', '0']); // 11-09~13 평일 5일 중 월요일 1일
  assert.deepEqual(await page.locator('.month-ledger thead th').allInnerTexts(), ['월', '정상', '최소', '미달', '정상률', '슬롯', '송은 X']);
  // 320px에서도 장부 7열이 카드 안에 다 들어간다(가로 스크롤 없이)
  await page.setViewportSize({ width: 320, height: 844 });
  assert.equal(await page.locator('.month-ledger').evaluate(t => t.parentElement.scrollWidth <= t.parentElement.clientWidth), true);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal((await page.locator('#calWd').innerText()).replace(/\s/g, ''), '월화수목금토일');
  // 합친 캘린더: 칸 색 = 루틴, 글자 = 만족도. 추이 표에 운동 행
  assert((await page.locator('#calGrid button.combo').count()) > 0);
  assert.equal(await page.locator('#routineStreaks').isVisible(), true);
  // 27 담금질 장부: 2026-12-16에 접은 뒤 추이 맨 아래 접는 칸의 보관용(접혀 있고, 펼치면 네 항목)
  // 2026-12-17: 추이 맨 위는 2027 누적(사용자 지시), 그다음이 만족도 기록
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#screen-trends > section')].slice(0, 2).map(n => n.id)), ['y27Trends', 'reflectionHistory']);
  assert.equal(await page.locator('#forgeFold').evaluate(el => el.open), false);
  assert.equal(await page.locator('#forgeFold .ft-row').count(), 4);
  assert((await page.locator('#habitBody td:first-child').allInnerTexts()).includes('운동'));
  // 320px에서 습관 표 머리글과 숫자가 한 줄(줄바꿈으로 높이가 늘지 않는다), 기준 설명은 접혀 있다
  await page.setViewportSize({ width: 320, height: 844 });
  assert.equal(await page.locator('.habit-section thead th').evaluateAll(ths => ths.every(th => th.getBoundingClientRect().height < 40)), true);
  assert.equal(await page.locator('.habit-section .ledger-wrap').evaluate(w => w.scrollWidth <= w.clientWidth), true);
  assert.equal(await page.locator('.habit-section .note-fold').evaluate(d => d.open), false);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
    await page.screenshot({ path: path.join(report, 'v2-trends-' + width + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // E. 기록 초기화 2단계: 첫 탭은 확인 줄만, 취소하면 원래대로, 탭을 옮기면 풀린다
  await page.locator('[data-tab="settings"]').click();
  await page.locator('#resetBtn').click();
  assert.equal(await page.locator('#resetConfirm').isVisible(), true);
  assert.equal(await page.locator('#resetBtn').isVisible(), false);
  await page.locator('#resetCancelBtn').click();
  assert.equal(await page.locator('#resetConfirm').isVisible(), false);
  await page.locator('#resetBtn').click();
  await page.locator('[data-tab="today"]').click();
  await page.locator('[data-tab="settings"]').click();
  assert.equal(await page.locator('#resetConfirm').isVisible(), false);
  assert.equal(Object.keys((await stored()).days).length > 0, true);
  await page.locator('#resetBtn').click();
  await page.locator('#resetConfirmBtn').click();
  saved = await stored();
  assert.deepEqual(saved.days, {});
  assert.equal(saved.plans, undefined);
  assert.equal(saved.exerciseSlotStart, '2026-11-14');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
  }
  assert.deepEqual(errors, []);
  await context.close();
  return { v2: true, sundayOpensNextWeek: true, weekdaySlotGatesFull: true, saturdayFullWithoutSlot: true,
    yesterdayMissBanner: true, v1ImportInLedger: true, isoWeek46: true, resetTwoStep: true };
}

/* 메인컨트롤 봇 동기화 — 연결된 기기는 /state 로 요약과 슬롯 계획만 보내고(메모, 사유 없음),
   봇에서 바꾼 계획(서버 u가 더 큼)을 받아 시간표와 오늘 슬롯에 바로 반영한다. 메모는 이 기기 것을 지킨다. */
async function botSyncScenario(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], bodies = [];
  page.on('pageerror', error => errors.push(error.message));
  const seedState = { ...v2Seed, v: 2, exerciseSlotStart: '2026-11-08',
    plans: { '2026-11-09': { 1: 'am', 2: 'am', 3: 'am', 4: 'am', 5: 'am', m1: '송은 생일', u: 1000 } },
    days: { ...v2Seed.days, '2026-11-09': { p: 30, t: 5, r: 5, c: 'o', self: 'x', selfReason: '봇에 가면 안 되는 사유' } } };
  await page.addInitScript(data => {
    if (!localStorage.getItem('h2-routine-v1')) localStorage.setItem('h2-routine-v1', JSON.stringify(data));
    localStorage.setItem('h2-routine-reminder-auth', 'qa-device-token');
  }, seedState);
  await page.route(api + '/**', async route => {
    const url = route.request().url();
    if (route.request().method() === 'GET') { await route.fulfill({ json: { key: vapidKey } }); return; }
    if (url.endsWith('/state')) {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ json: { ok: true, plans: { '2026-11-09': { 1: 'noon', 2: 'run', 3: 'am', 4: 'am', 5: 'am', u: 5000 } } } });
      return;
    }
    await route.fulfill({ json: { ok: true } });
  });
  await page.clock.setFixedTime(kst('2026-11-09T11:00:00'));
  await page.goto(origin + '/h2-routine/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('h2-routine-v1')).plans['2026-11-09'].u === 5000);
  const body = bodies[0];
  assert.equal(body.today, '2026-11-09');
  assert.equal(body.slotStart, '2026-11-08');
  assert.deepEqual(Object.keys(body.days).sort(), ['2026-11-08', '2026-11-09']);
  assert.deepEqual(body.days['2026-11-09'], { status: 'min', planned: 'am', actual: null, slotRequired: true,
    full: ['운동 슬롯', '푸쉬업 70', '턱걸이 15', '독서 15분'], min: [], wifeX: false });
  assert.deepEqual(body.plans['2026-11-09'], { 1: 'am', 2: 'am', 3: 'am', 4: 'am', 5: 'am', u: 1000 });
  const raw = JSON.stringify(bodies);
  for (const secret of ['송은 생일', '봇에 가면 안 되는 사유', 'selfReason', '"self"']) assert(!raw.includes(secret), secret);
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('h2-routine-v1')));
  assert.deepEqual(saved.plans['2026-11-09'], { 1: 'noon', 2: 'run', 3: 'am', 4: 'am', 5: 'am', m1: '송은 생일', u: 5000 });
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#slotBlock .slot-plan').innerText(), '계획 점심');
  await page.locator('[data-tab="plan"]').click();
  assert.equal(await page.locator('#planGrid .tt-cell[data-day="2026-11-10"][data-slot="run"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#planMemos input[data-day="2026-11-09"]').inputValue(), '송은 생일');
  await page.locator('[data-tab="settings"]').click();
  await page.waitForFunction(() => document.getElementById('botSyncStatus').textContent.startsWith('메인컨트롤 봇과 동기화됨'));
  await page.screenshot({ path: path.join(report, 'botsync-settings-390.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await context.close();
  return { botSyncPayloadPrivate: true, botPlanApplied: true, memoKept: true };
}

/* 2027 카운터(2026-12-16) — 따로 탭 없이 오늘 화면 맨 위 블록에 독서와 영화, 새로운 사람, 글 세 줄.
   랩과 신뢰 명단은 같은 날 화면에서 뺐고, 2026-12-17에 사용자 확인을 받고 저장된 기록까지 지웠다(앱이 시작할 때 지우고, 예전 파일에서도 가져오지 않는다).
   운동(매일) 줄은 같은 날 27 담금질에서 되살렸다(그날 day.fx, 판정과 무관). 최근 14일은 2027 블록 바로 아래로 올렸다.
   집계는 2026-12-16부터. 시드는 y2027 키가 없는 기존 사용자 기록.
   확인: 판정 불변, 기존 기록 보존, 내보내기와 초기화와 가져오기 복원, 예전 형식 가져오기, 2026-12-20과 2027-03-15의 속도 표시,
   폰 폭 390과 320 넘침, 판정 색(빨강, 황동, 파랑) 미사용. */
async function y27Scenario(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], dialogs = [];
  let promptAnswer = null;
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => {
    dialogs.push(dialog.message());
    if (dialog.type() === 'prompt') dialog.accept(promptAnswer || ''); else dialog.accept();
  });
  await page.route(api + '/**', route => route.fulfill({ json: { ok: true, key: vapidKey } }));
  const y27Seed = { ...v2Seed, v: 2, exerciseSlotStart: '2026-11-08', rrSnapshotEnd: '2026-11-08',
    days: { ...v2Seed.days,
      '2027-03-11': { ...V2_FULL, e: 'am' }, '2027-03-12': { ...V2_FULL, e: 'noon', i: true }, '2027-03-13': { ...V2_FULL },
      '2027-03-14': { p: 30, t: 5, r: 5, w: null, c: 'o' }, '2027-03-15': { p: 30, t: 5, r: 5, w: null, c: 'o', self: 'o' } } };
  await page.addInitScript(data => {
    if (!localStorage.getItem('h2-routine-v1')) localStorage.setItem('h2-routine-v1', JSON.stringify(data));
    window.__clip = null;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.__clip = text; } } });
  }, y27Seed);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
  const noOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  const row = key => page.locator(`#y27Brief [data-y27="${key}"]`);
  const val = key => row(key).locator('.y27-bval').innerText();
  // 2026-12-17부터 줄은 접혀 있다(이름, 숫자, 막대, 버튼). 줄 머리를 눌러야 속도 문장과 기록 목록이 나온다
  const head = key => row(key).locator('.y27-bmain');
  const openRow = async key => { if ((await head(key).getAttribute('aria-expanded')) !== 'true') await head(key).click(); };
  const closeRow = async key => { if ((await head(key).getAttribute('aria-expanded')) === 'true') await head(key).click(); };
  const pace = async key => { await openRow(key); return row(key).locator('.y27-pace').innerText(); };
  const tab = name => page.locator(`[data-tab="${name}"]`).click();
  // 랩과 신뢰 명단은 화면 어디에도 없어야 한다(오늘, 설정). 앞 버전의 자리와 낱말을 같이 본다
  const noRapTrust = async () => {
    assert.equal(await page.locator('#y27More, #y27Rap, #y27Trust, #y27TrustRows, [data-y27="rap"], .y27-card, .y27-trow, .y27-quarters').count(), 0);
    for (const name of ['today', 'settings']) {
      const shown = await page.locator('#screen-' + name).innerText();
      assert.equal(/신뢰 명단|벌스|건넨 날/.test(shown), false, name + ' 화면에 랩이나 신뢰 명단 글이 남음');
    }
  };
  const todaySnap = async () => {
    await tab('today');
    return page.evaluate(() => ({
      streak: document.getElementById('streak').textContent, fullRate: document.getElementById('fullRate').textContent,
      pos: document.getElementById('posLine').textContent, banner: document.getElementById('banner').className,
      strip: [...document.querySelectorAll('#strip .day')].map(d => d.className).join('|'),
      cards: [...document.querySelectorAll('#cards .card')].map(c => c.textContent).join('|'),
      days: JSON.stringify(JSON.parse(localStorage.getItem('h2-routine-v1')).days)
    }));
  };
  // 판정 색: 빨강, 황동, 파랑(토큰 값과 투명도 변형)이 2027 블록의 글자, 배경, 테두리, 선 어디에도 없어야 한다
  const judgeColors = (scope = '#y27Brief') => page.evaluate(scope => {
    const banned = ['239, 75, 66', '217, 164, 65', '91, 141, 239'], hits = [];
    const nodes = [...document.querySelectorAll(scope + ', ' + scope + ' *')];
    for (const node of nodes) {
      const cs = getComputedStyle(node);
      for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'stroke', 'fill', 'boxShadow']) {
        if (prop === 'outlineColor' && cs.outlineStyle === 'none') continue;
        if (banned.some(rgb => String(cs[prop]).includes(rgb))) hits.push(node.className + ' ' + prop + ' ' + cs[prop]);
      }
    }
    return hits;
  }, scope);

  // A. 시작일 전(2026-12-10): 새 키가 없는 기존 기록으로 열어도 정상 실행, 기존 기록은 그대로, 2027 블록은 아직 안 보인다
  await page.clock.setFixedTime(kst('2026-12-10T10:00:00'));
  await page.goto(origin + '/h2-routine/', { waitUntil: 'networkidle' });
  let saved = await stored();
  assert.deepEqual(saved.days, y27Seed.days);
  assert.equal(saved.startDate, y27Seed.startDate);
  assert.deepEqual(saved.y2027.goals, { media: 100, people: 20, posts: 26 });
  assert.deepEqual(Object.values(saved.y2027.log).map(list => list.length), [0, 0, 0]);
  assert.deepEqual(await page.locator('.tabbar .tab span').allInnerTexts(), ['오늘', '시간표', '추이', '헬스', '설정']); // 2027 탭은 없다
  assert.equal(await page.locator('#y27Brief').isHidden(), true);
  assert.deepEqual(Object.keys(saved.y2027), ['goals', 'log', 'tok']); // 랩과 명단 자리는 만들지 않는다

  // B. 2026-12-20: 지금부터 시작(12.16 = 1일째). 오늘 화면 맨 위에 세 줄, 2026년 12월 기록도 센다
  await page.clock.setFixedTime(kst('2026-12-20T10:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => document.querySelector('#screen-today > section').id), 'y27Brief');
  assert.equal(await page.locator('#forgeBlock').count(), 0);
  assert.equal(await page.locator('#y27Brief .y27-brief-note').innerText(), '5일째 / 381일');
  assert.deepEqual(await page.locator('#y27Brief .y27-bname').allInnerTexts(), ['독서, 영화', '새로운 사람', '글결과물 공유', '클로드 토큰매주 소진', '운동매일']);
  // 접힌 줄: 속도 문장과 기록 목록은 없고, 기대치보다 뒤처진 줄에만 짧은 한마디
  assert.equal(await page.locator('#y27Brief .y27-pace, #y27Brief .y27-list, #y27Brief .y27-bdetail').count(), 0);
  assert.equal(await row('media').locator('.y27-bhint').innerText(), '기대치보다 1개 뒤');
  assert.equal(await row('people').locator('.y27-bhint').count(), 0);
  const foldedHeight = (await page.locator('#y27Brief').boundingBox()).height;
  assert(foldedHeight < 500, '접힌 2027 블록 높이 ' + foldedHeight); // 줄 다섯 개와 맨 아래 목표 문장까지
  await page.screenshot({ path: path.join(report, 'y27-today-folded-390.png') });
  assert.equal(await pace('media'), '지금 속도면 연말 0개, 기대치보다 1개 뒤');
  assert.equal(await pace('people'), '지금 속도면 연말 0명, 기대치와 같음');
  assert.equal((await page.locator('#y27Brief').innerText()).includes('·'), false);
  await row('media').locator('.y27-bplus').click();
  saved = await stored();
  assert.equal(saved.y2027.log.media[0].d, '2026-12-20');
  assert.equal(await val('media'), '1 / 100개');
  assert.equal(await pace('media'), '지금 속도면 연말 76개, 기대치와 같음');
  await row('media').locator('.y27-done').click();
  await noOverflow();
  assert.deepEqual(await judgeColors(), []);
  await page.screenshot({ path: path.join(report, 'y27-today-2026-12-20-390.png') });

  // C. 2027-03-15: 90일째. 앞 버전(랩 카드와 신뢰 명단이 있던 때)이 저장해 둔 기록이 남은 기기로 만든다.
  //    새 버전은 시작하자마자 그 기록을 저장소에서 지운다(아무것도 누르지 않아도). 다른 2027 기록과 루틴 기록은 그대로
  const oldRap = [{ id: 'r1', d: '2026-12-16', title: '1벌스' }];
  const oldTrust = [{ id: 'p1', name: '사람 하나', log: [{ id: 'l1', d: '2026-12-16', memo: '건넨 글' }] }, { id: 'p2', name: '사람 둘', log: [] }];
  const beforeWipe = await stored();
  await page.evaluate(([rap, trust]) => {
    const data = JSON.parse(localStorage.getItem('h2-routine-v1'));
    data.y2027.log.rap = rap; data.y2027.trust = trust; data.y2027.goals.rap = 4;
    localStorage.setItem('h2-routine-v1', JSON.stringify(data));
  }, [oldRap, oldTrust]);
  assert((await page.evaluate(() => localStorage.getItem('h2-routine-v1'))).includes('사람 하나'));
  await page.clock.setFixedTime(kst('2027-03-15T10:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  const goneOk = async () => {
    const raw = await page.evaluate(() => localStorage.getItem('h2-routine-v1'));
    assert.equal(/"rap"|"trust"|사람 하나|사람 둘|1벌스|건넨 글/.test(raw), false, '랩이나 신뢰 명단 기록이 저장소에 남음');
    assert.deepEqual(Object.keys(JSON.parse(raw).y2027), ['goals', 'log', 'tok']);
  };
  await goneOk();
  saved = await stored();
  assert.deepEqual(saved.y2027.log.media, beforeWipe.y2027.log.media); // 12.20에 넣은 기록은 그대로
  assert.deepEqual(saved.days, beforeWipe.days);
  // 먼저 오늘 화면의 판정을 찍어 둔다
  const before = await todaySnap();
  assert.equal(before.streak !== '', true);
  assert.equal(await page.locator('#y27Brief .y27-brief-note').innerText(), '90일째 / 381일');
  assert.equal(await val('media'), '1 / 100개');
  for (let i = 0; i < 3; i++) await row('media').locator('.y27-bplus').click(); // 한 번 탭으로 저장, 입력 없이 계속 누를 수 있다
  assert.equal(await val('media'), '4 / 100개');
  assert.equal(await pace('media'), '지금 속도면 연말 17개, 기대치보다 20개 뒤');
  await row('media').locator('.y27-edit .y27-input').fill('원칙');
  await row('media').locator('[data-kind="book"]').click();
  assert.equal(await row('media').locator('.y27-edit .y27-input').inputValue(), '원칙');
  await row('media').locator('.y27-done').click();
  // 펼쳐서 날짜를 시작일 전으로 고치면 집계에서 빠지고, 다시 고치면 들어오고, 지우면 빠진다
  await openRow('media');
  assert.equal(await row('media').locator('.y27-item').count(), 4);
  assert.equal(await row('media').locator('.y27-item').first().textContent(), '3.15원칙책');
  assert.equal(await row('media').locator('.y27-item').last().textContent(), '26.12.20제목 없음');
  await row('media').locator('.y27-item').last().click();
  await row('media').locator('.y27-edit .y27-date').fill('2026-12-01');
  assert.equal(await val('media'), '3 / 100개');
  assert.equal(await row('media').locator('.y27-item', { hasText: '집계 밖' }).count(), 1);
  await row('media').locator('.y27-edit .y27-date').fill('2027-01-10');
  assert.equal(await val('media'), '4 / 100개');
  assert.equal(await row('media').locator('.y27-item', { hasText: '집계 밖' }).count(), 0);
  await row('media').locator('.y27-edit .y27-del').click();
  assert.equal(await val('media'), '3 / 100개');
  assert.equal(await row('media').locator('.y27-item').count(), 3);
  await closeRow('media');
  assert.equal(await row('media').locator('.y27-list').count(), 0);
  // 새로운 사람
  await row('people').locator('.y27-bplus').click();
  await row('people').locator('.y27-edit .y27-input').fill('새로 만난 사람');
  await row('people').locator('.y27-done').click();
  assert.equal(await val('people'), '1 / 20명');
  // 글: 종류와 공개 범위, 마지막 공유와 다음 차례
  await openRow('posts');
  assert.equal(await row('posts').locator('.y27-gap').innerText(), '아직 공유한 글 없음');
  await row('posts').locator('.y27-bplus').click();
  await row('posts').locator('.y27-edit .y27-input').fill('NAND 사이클');
  await row('posts').locator('[data-kind="inv"]').click();
  await row('posts').locator('[data-vis="ext"]').click();
  await row('posts').locator('.y27-done').click();
  assert.equal(await row('posts').locator('.y27-gap').innerText(), '마지막 공유 후 0일');
  assert.equal(await row('posts').locator('.y27-next').innerText(), '다음 차례: 잡상');
  assert.equal(await pace('posts'), '지금 속도면 연말 4편, 기대치보다 5편 뒤');
  await page.screenshot({ path: path.join(report, 'y27-today-2027-03-15-390.png') });
  saved = await stored();
  assert.deepEqual(saved.y2027.log.posts.map(e => [e.d, e.title, e.kind, e.vis]), [['2027-03-15', 'NAND 사이클', 'inv', 'ext']]);
  assert.deepEqual(saved.y2027.log.people.map(e => [e.d, e.title]), [['2027-03-15', '새로 만난 사람']]);
  await goneOk();

  // 2027 제목 바로 아래의 목표 문장
  assert.equal(await page.locator('#y27Brief .y27-creed').innerText(),
    '폴라라이즈. 뾰족함을 목표로, 볼록한 베팅을 고르자. 극단적인 N과 S를 바탕으로 좋은 수익률 및 주변 지인들로부터의 신뢰를.');
  assert.deepEqual(await page.evaluate(() => [...document.getElementById('y27Brief').children].map(n => n.className)), ['y27-brief-head', 'y27-creed', 'y27-brows']);
  // 화면 순서: 2027 블록 → 최근 14일 → 연속 생존과 이달 정상 → 하루 만족도 → … → 카드
  assert.deepEqual(await page.evaluate(() => [...document.getElementById('screen-today').children]
    .map(n => n.id || n.className).filter(k => ['y27Brief', 'strip-section', 'chips', 'reflection', 'cards'].includes(k))),
    ['y27Brief', 'strip-section', 'chips', 'reflection', 'cards']);
  // 운동(매일): 네 번째 줄. O 한 번으로 그날 기록, 다시 누르면 해제. 판정은 그대로
  const fx = row('fx');
  const judged = snap => ({ ...snap, days: null });
  const fxDone = async () => {
    const m = (await fx.locator('.y27-bval').innerText()).match(/^(\d+) \/ (\d+)일$/);
    assert(m, 'fx 값 모양');
    return [Number(m[1]), Number(m[2])];
  };
  assert.deepEqual(await page.locator('#y27Brief .y27-brow').evaluateAll(list => list.map(r => r.dataset.y27)), ['media', 'people', 'posts', 'tok', 'fx']);
  await openRow('fx');
  const [fx0, fxDays] = await fxDone();
  assert.equal(fxDays, 90);
  assert.equal(await fx.locator('.y27-pace').innerText(), '오늘 아직. 종류 무관, 몸을 쓰면 O.');
  await fx.locator('.y27-bfx').click();
  assert.deepEqual(await fxDone(), [fx0 + 1, 90]);
  assert.equal(await fx.locator('.y27-bfx').getAttribute('aria-pressed'), 'true');
  assert.equal(await fx.locator('.y27-pace').innerText(), '오늘 운동 완료.');
  assert.equal((await stored()).days['2027-03-15'].fx, true);
  assert.deepEqual(judged(await todaySnap()), judged(before)); // 하루 상태, 스트릭, 14일 칸, 카드 그대로
  assert.deepEqual(await judgeColors(), []);
  await page.screenshot({ path: path.join(report, 'y27-today-fx-on-390.png') });
  await fx.locator('.y27-bfx').click();
  assert.deepEqual(await fxDone(), [fx0, 90]);
  assert.equal((await stored()).days['2027-03-15'].fx, undefined);
  // 지난 날을 열어 채울 수 있다(어제 3.14), 운동 슬롯을 한 날(3.11)은 O가 잠긴다
  await page.locator('#strip .day').nth(12).click();
  assert.equal(await fx.locator('.y27-pace').innerText(), '그날 기록 없음.');
  await fx.locator('.y27-bfx').click();
  assert.equal((await stored()).days['2027-03-14'].fx, true);
  assert.equal(await fx.locator('.y27-pace').innerText(), '그날 운동 완료.');
  assert.deepEqual(await fxDone(), [fx0 + 1, 90]);
  await fx.locator('.y27-bfx').click();
  assert.equal((await stored()).days['2027-03-14'].fx, undefined);
  await page.locator('#strip .day').nth(9).click();
  assert.equal(await fx.locator('.y27-bfx').isDisabled(), true);
  assert.equal(await fx.locator('.y27-bfx').innerText(), '완료');
  assert.equal(await fx.locator('.y27-pace').innerText(), '운동 슬롯 기록으로 인정.');
  await page.locator('#strip .day').nth(13).click();
  // 클로드 토큰(매주 소진): 글과 운동 사이. O 한 번으로 이번 주(월~일) 기록, 지난 주는 그 주의 날을 열어 채운다. 판정은 그대로
  const tok = row('tok');
  await openRow('tok');
  assert.equal(await tok.locator('.y27-bval').innerText(), '0 / 14주'); // 2026-12-14 주부터 2027-03-15 주까지
  assert.equal(await tok.locator('.y27-bweek').innerText(), '3.15–3.21');
  assert.equal(await tok.locator('.y27-pace').innerText(), '이번 주 아직. 주간 한도를 다 쓰면 O.');
  await tok.locator('.y27-bfx').click();
  assert.equal(await tok.locator('.y27-bval').innerText(), '1 / 14주');
  assert.equal(await tok.locator('.y27-pace').innerText(), '이번 주 소진 완료.');
  assert.deepEqual((await stored()).y2027.tok, ['2027-03-15']);
  await page.locator('#strip .day').nth(12).click(); // 3.14 일요일 = 3.8 주
  assert.equal(await tok.locator('.y27-bweek').innerText(), '3.8–3.14');
  assert.equal(await tok.locator('.y27-pace').innerText(), '그 주 기록 없음.');
  await tok.locator('.y27-bfx').click();
  assert.deepEqual((await stored()).y2027.tok, ['2027-03-08', '2027-03-15']);
  assert.equal(await tok.locator('.y27-bval').innerText(), '2 / 14주');
  await tok.locator('.y27-bfx').click();
  assert.deepEqual((await stored()).y2027.tok, ['2027-03-15']);
  await page.locator('#strip .day').nth(13).click();
  assert.equal(await tok.locator('.y27-bfx').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await todaySnap(), before);
  assert.deepEqual(await judgeColors(), []);
  await page.screenshot({ path: path.join(report, 'y27-today-tok-on-390.png') });
  // +1은 보는 날 날짜로 들어간다: 어제(3.14)를 열고 +1 → 3.14 기록, 지우고 오늘로
  await closeRow('tok');
  await page.locator('#strip .day').nth(12).click();
  assert.equal(await row('tok').locator('.y27-bhint').innerText(), '3.8–3.14 주'); // 접힌 토큰 줄은 O가 남는 주를 알린다
  const mediaBefore = (await stored()).y2027.log.media.length;
  await row('media').locator('.y27-bplus').click();
  saved = await stored();
  assert.equal(saved.y2027.log.media.length, mediaBefore + 1);
  assert.equal(saved.y2027.log.media[mediaBefore].d, '2027-03-14');
  assert.equal(await row('media').locator('.y27-edit .y27-date').inputValue(), '2027-03-14');
  await row('media').locator('.y27-edit .y27-del').click();
  assert.equal((await stored()).y2027.log.media.length, mediaBefore);
  await page.locator('#strip .day').nth(13).click();
  assert.deepEqual(await todaySnap(), before);
  // 맨 아래 룰 설명: 포지션 숫자 한 줄만 보이고 나머지는 접는 칸
  assert.equal(await page.locator('#ruleFold').evaluate(el => el.open), false);
  assert.equal(await page.locator('#goalFullNums').isVisible(), true);
  assert.equal(await page.locator('#ruleFold .rule-body').isVisible(), false);
  await page.locator('#ruleFold > summary').click();
  assert.equal(await page.locator('#ruleFold .rule-body').isVisible(), true);
  assert((await page.locator('#ruleFold .rule-body').innerText()).includes('두 번 연속 거르지 않는다'));
  await page.locator('#ruleFold > summary').click();
  // 런닝 기록 → 은 헬스 탭 런닝 화면
  await fx.locator('.y27-bgo').click();
  assert.equal(await page.locator('#runScreen').isVisible(), true);
  await page.locator('[data-health="gym"]').click();
  await tab('today');
  await noRapTrust();
  await noOverflow();
  assert.deepEqual(await judgeColors(), []);
  await page.screenshot({ path: path.join(report, 'y27-today-2027-03-15-full-390.png'), fullPage: true });

  // 1. 2027 기록을 넣고 지운 뒤에도 오늘 화면의 하루 상태, 스트릭, 14일 칸, 카드, days가 그대로다
  assert.deepEqual(await todaySnap(), before);

  // 글 15일 뒤: 숫자만 강조. 강조도 중립 색이다
  await page.clock.setFixedTime(kst('2027-03-30T10:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await row('posts').locator('.y27-gap').innerText(), '마지막 공유 후 15일');
  assert.equal(await row('posts').locator('.y27-late').innerText(), '15');
  assert.deepEqual(await judgeColors(), []);
  await page.clock.setFixedTime(kst('2027-03-15T10:00:00'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.deepEqual(await todaySnap(), before);

  // 추이: 2027 누적(카운터 셋의 누적 선, 클로드 토큰 주별 칸, 운동 날짜별 칸). 읽기 전용, 중립 색
  await tab('trends');
  const tblock = key => page.locator(`#y27Trends [data-y27t="${key}"]`);
  assert.equal(await page.evaluate(() => document.getElementById('screen-trends').firstElementChild.id), 'y27Trends'); // 추이 맨 위
  assert.deepEqual(await page.locator('#y27Trends .y27t-block').evaluateAll(list => list.map(b => b.dataset.y27t)), ['media', 'people', 'posts', 'tok', 'fx']);
  assert.equal(await page.locator('#y27Trends .strip-head .legend').innerText(), '90일째 / 381일');
  assert.equal(await tblock('media').locator('.y27t-val').innerText(), '3 / 100개');
  assert.equal(await tblock('media').locator('.y27t-cap').innerText(), '오늘 누적 3개, 기대치 24개, 기대치보다 21개 뒤');
  assert.equal(await tblock('posts').locator('.y27t-val').innerText(), '1 / 26편');
  assert.equal(await tblock('tok').locator('.y27t-val').innerText(), '1 / 14주');
  assert.equal(await tblock('tok').locator('.y27t-week').count(), 55);
  assert.equal(await tblock('tok').locator('.y27t-week.done').count(), 1);
  assert.equal(await tblock('tok').locator('.y27t-cap').innerText(), '이번 주 3.15–3.21 소진');
  assert.equal(await tblock('fx').locator('.y27t-day').count(), 381);
  assert.equal(await tblock('fx').locator('.y27t-day.done').count(), fx0);
  assert.equal(await tblock('fx').locator('.y27t-val').innerText(), fx0 + ' / 90일');
  // 그림을 누르면 그날(그 주) 값이 아래 한 줄에
  const pressAt = async (locator, fx, fy = 0.5) => {
    await locator.evaluate(node => node.scrollIntoView({ block: 'center' })); // 아래 탭 바에 가리지 않게 화면 가운데로
    const box = await locator.boundingBox();
    await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
    await page.mouse.down(); await page.mouse.up();
  };
  await pressAt(tblock('media').locator('.y27t-plot'), 0);
  assert.equal(await tblock('media').locator('.y27t-cap').innerText(), '12.16 누적 0개, 기대치 0개');
  await pressAt(tblock('tok').locator('.y27t-weeks'), 0.5 / 55);
  assert.equal(await tblock('tok').locator('.y27t-cap').innerText(), '12.14–12.20 비움');
  await pressAt(tblock('fx').locator('.y27t-plot'), 0.5 / 55, 2.5 / 7);
  assert((await tblock('fx').locator('.y27t-cap').innerText()).startsWith('12.16 수 '));
  assert.deepEqual(await judgeColors('#y27Trends'), []);
  await noOverflow();
  await page.locator('#y27Trends').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(report, 'y27-trends-390.png'), fullPage: true });
  // 담금질 장부는 맨 아래 접는 칸, 펼치면 접은 날에서 멈춘 보관용
  assert.equal(await page.locator('#forgeFold').evaluate(el => el.open), false);
  await page.locator('#forgeFold > summary').click();
  assert.equal(await page.locator('#forgeTrends .forge-dday b').innerText(), '종료');
  assert.equal(await page.locator('#forgeTrends .ft-row').count(), 4);
  await noOverflow();

  // 설정: 목표치 세 줄(랩 목표와 명단 편집은 없다)
  await tab('settings');
  assert.deepEqual(await page.locator('#y27GoalRows .goal-row').evaluateAll(list => list.map(r => r.dataset.y27Goal)), ['media', 'people', 'posts']);
  assert.deepEqual(await page.locator('#y27GoalRows input').evaluateAll(list => list.map(i => i.value)), ['100', '20', '26']);
  await page.locator('#y27GoalRows [data-y27-goal="media"] input').fill('120');
  await page.locator('#y27GoalRows [data-y27-goal="media"] input').blur();
  await noRapTrust();
  assert.equal(await page.locator('#goalRows .goal-row').count() > 0, true); // 루틴 목표치 줄은 그대로
  await noOverflow();
  await page.screenshot({ path: path.join(report, 'y27-settings-390.png'), fullPage: true });
  await tab('today');
  assert.equal(await val('media'), '3 / 120개');
  await goneOk();
  assert.deepEqual(await todaySnap(), before);

  // 3. 내보내기 → 기록 초기화 → 가져오기: 2027 기록이 그대로 돌아온다
  const full = await stored();
  await tab('settings');
  await page.locator('#exportBtn').click();
  await page.waitForFunction(() => window.__clip);
  const exported = await page.evaluate(() => window.__clip);
  assert.deepEqual(JSON.parse(exported).y2027, full.y2027);
  assert.equal(/"rap"|"trust"/.test(exported), false); // 내보내기 파일에도 없다
  assert.deepEqual(JSON.parse(exported).y2027.tok, ['2027-03-15']);
  await page.locator('#resetBtn').click();
  await page.locator('#resetConfirmBtn').click();
  saved = await stored();
  assert.deepEqual(saved.days, {});
  assert.deepEqual(Object.values(saved.y2027.log).map(list => list.length), [0, 0, 0]);
  assert.equal(saved.y2027.trust, undefined);
  await tab('today');
  assert.equal(await val('media'), '0 / 100개');
  await tab('settings');
  promptAnswer = exported;
  await page.locator('#importBtn').click();
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('h2-routine-v1')).days).length > 0);
  saved = await stored();
  assert.deepEqual(saved.y2027, full.y2027);
  assert.deepEqual(saved.days, full.days);
  assert(dialogs.some(message => message.startsWith('가져오기 완료')));
  await tab('today');
  assert.equal(await val('media'), '3 / 120개');
  assert.equal(await val('posts'), '1 / 26편');
  await goneOk();
  assert.deepEqual(await todaySnap(), before); // 2. 기존 기록도 그대로 보인다

  // 랩과 신뢰 명단이 든 예전 내보내기 파일을 가져와도 그 기록은 들어오지 않는다(나머지 2027 기록은 합쳐진다)
  await tab('settings');
  dialogs.length = 0;
  promptAnswer = JSON.stringify({ ...JSON.parse(exported), y2027: { ...JSON.parse(exported).y2027, trust: oldTrust,
    log: { ...JSON.parse(exported).y2027.log, rap: oldRap } } });
  await page.locator('#importBtn').click();
  assert(dialogs.some(message => message.startsWith('가져오기 완료')));
  await goneOk();
  assert.deepEqual((await stored()).y2027, full.y2027);
  // 4. 예전 형식(y2027 없는 v1 내보내기) 가져오기: 2027 기록이 있는 상태에서도, 초기화 뒤에도 성공
  await tab('settings');
  dialogs.length = 0;
  promptAnswer = JSON.stringify(v1Sample);
  await page.locator('#importBtn').click();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('h2-routine-v1')).days['2026-06-01']);
  saved = await stored();
  assert.deepEqual(saved.y2027, full.y2027);
  assert(dialogs.some(message => message.startsWith('가져오기 완료')));
  assert(!dialogs.some(message => message.startsWith('가져오기 실패')));
  await page.locator('#resetBtn').click();
  await page.locator('#resetConfirmBtn').click();
  dialogs.length = 0;
  await page.locator('#importBtn').click();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('h2-routine-v1')).days['2026-06-01']);
  saved = await stored();
  assert.equal(saved.startDate, '2026-06-01');
  assert.deepEqual(Object.values(saved.y2027.log).map(list => list.length), [0, 0, 0]);
  assert.equal(saved.y2027.trust, undefined);
  assert(!dialogs.some(message => message.startsWith('가져오기 실패')));
  await tab('today');
  assert.equal(await page.locator('#y27Brief .y27-brow').count(), 5);

  // 폰 폭 320: 넘침 없음, 탭 한 줄, +1 터치 영역
  promptAnswer = exported;
  await tab('settings');
  await page.locator('#importBtn').click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('h2-routine-v1')).y2027.log.media.length === 3);
  await page.setViewportSize({ width: 320, height: 640 });
  await noOverflow();
  await page.screenshot({ path: path.join(report, 'y27-settings-320.png'), fullPage: true });
  await tab('today');
  await openRow('media');
  await openRow('posts');
  await openRow('tok');
  await openRow('fx');
  await row('posts').locator('.y27-item').first().click();
  await noOverflow();
  const plusHeight = await row('media').locator('.y27-bplus').evaluate(b => b.getBoundingClientRect().height);
  assert(plusHeight >= 44, '+1 터치 영역 ' + plusHeight);
  assert.deepEqual(await judgeColors(), []);
  await page.screenshot({ path: path.join(report, 'y27-today-2027-03-15-320.png'), fullPage: true });
  for (const name of ['plan', 'trends', 'settings', 'today']) { await tab(name); await noOverflow(); }
  assert.deepEqual(errors, []);
  await context.close();
  return { y27OnToday: true, y27RapTrustOffScreen: true, y27JudgementUntouched: true, y27ExportResetImport: true, y27LegacyImport: true,
    y27Pace: ['2026-12-20 5일째', '2027-03-15 90일째'], y27NoJudgeColors: true, y27Overflow320: false };
}

(async () => {
  fs.mkdirSync(report, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  try {
    if (process.argv.includes('--y27-only')) {
      console.log(JSON.stringify(await y27Scenario(browser, 'http://127.0.0.1:' + server.address().port)));
      return;
    }
    if (process.argv.includes('--v2-only')) {
      const origin = 'http://127.0.0.1:' + server.address().port;
      console.log(JSON.stringify({ ...(await v2Scenario(browser, origin)), ...(await botSyncScenario(browser, origin)) }));
      return;
    }
    const context = await browser.newContext({ viewport: { width: 390, height: 844 },
      timezoneId: 'America/New_York', serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [], sent = [];
    page.on('pageerror', error => errors.push(error.message));
    if (process.argv.includes('--live-smoke')) {
      const response = await page.goto('https://woogeun1221-svg.github.io/h2-routine/', { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('#reflection .reflection-question').textContent(),
        '스스로에게 만족할만한 하루를 보냈는가?');
      assert.equal(await page.locator('#reflection .reflection-motto').textContent(), '컨트롤 할 수 있는 건 오로지 나뿐');
      assert.equal(await page.locator('#reflection .reflection-choices button').count(), 2);
      assert.equal(await page.locator('#cards .card').count(), 6); // 일간 3(스쿼트 은퇴) + 송은 + 가슴 펴기 + 투자 원칙(손익비 스냅샷 2026-11-09 은퇴)
      assert((await page.locator('[data-check="c"] .card-name').innerText()).includes('가슴 펴기'));
      assert.equal(await page.locator('[data-weekly="rr"]').count(), 0);
      assert.equal(await page.locator('#forgeBlock').count(), 0); // 27 담금질 블록은 2026-12-16에 없앰
      assert.equal(await page.evaluate(() => document.querySelector('#screen-today > section').id), 'y27Brief');
      assert.equal(await page.locator('#y27Brief').isVisible(), date <= '2027-12-31');
      if (date <= '2027-12-31') {
        assert.deepEqual(await page.locator('#y27Brief .y27-bname').allInnerTexts(), ['독서, 영화', '새로운 사람', '글결과물 공유', '클로드 토큰매주 소진', '운동매일']);
        assert.equal(await page.locator('#y27Brief .y27-bplus').count(), 3);
        assert.equal(await page.locator('#y27Brief [data-y27="fx"] .y27-bfx').count(), 1); // 운동(매일) 줄
        assert.deepEqual(await page.locator('#y27Brief .y27-brow').evaluateAll(list => list.map(r => r.dataset.y27)), ['media', 'people', 'posts', 'tok', 'fx']); // 클로드 토큰은 글과 운동 사이
        assert.equal(await page.evaluate(() => document.getElementById('y27Brief').nextElementSibling.className), 'strip-section'); // 최근 14일은 2027 블록 바로 아래
        assert.equal(await page.evaluate(() => document.querySelector('#screen-today .strip-section').nextElementSibling.className), 'chips'); // 그 아래 연속 생존, 이달 정상
        assert.equal(await page.locator('#y27Brief .y27-bmain[aria-expanded="false"]').count(), 5); // 줄은 접혀 있다
        assert.equal(await page.locator('#y27Brief .y27-pace').count(), 0);
        assert.equal(await page.locator('#ruleFold').evaluate(el => el.open), false);
        assert((await page.locator('#y27Brief .y27-creed').innerText()).startsWith('폴라라이즈.')); // 제목 바로 아래 목표 문장
        assert.equal(await page.evaluate(() => document.querySelector('#y27Brief .y27-brief-head').nextElementSibling.className), 'y27-creed');
        assert.equal((await page.locator('#y27Brief').innerText()).includes('·'), false);
        assert.equal(await page.locator('#y27More, #y27Rap, #y27Trust, .y27-card, .y27-trow').count(), 0); // 랩과 신뢰 명단은 화면에서 뺌
        await page.screenshot({ path: path.join(report, 'production-today-390.png') });
      }
      assert.equal(await page.locator('#cards .card .btn').first().textContent(), '+5');
      assert.equal(await page.locator('#dayPrev').isVisible(), true);
      // v2: 운동 슬롯 블록(#cards 밖), ISO 주차, 시간표 탭(토일엔 다음 주)
      assert.equal(await page.locator('#slotBlock').isVisible(), true);
      assert.equal(await page.locator('#slotBlock [data-slot]').count(), 3);
      assert.equal(await page.locator('#weekNo').textContent(), 'W' + isoWeekOf(date));
      await page.locator('[data-tab="plan"]').click();
      assert.equal(await page.locator('#planGrid .tt-day').count(), 7);
      assert.equal(await page.locator('#planGrid .tt-cell').count(), 15);
      assert((await page.locator('#planWeeks [aria-pressed="true"]').innerText()).startsWith(isWeekendDs(date) ? '다음 주' : '이번 주'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(report, 'production-plan-390.png'), fullPage: true });
      await page.locator('[data-tab="trends"]').click();
      assert.equal(await page.locator('#y27Trends').isVisible(), true);
      assert.equal(await page.evaluate(() => document.getElementById('screen-trends').firstElementChild.id), 'y27Trends'); // 추이 맨 위
      assert.equal(await page.locator('#y27Trends .y27t-block').count(), 5); // 2027 누적
      assert.equal(await page.locator('#y27Trends .y27t-week').count(), 55);
      assert.equal(await page.locator('#reflectionHistory .reflection-stats').count(), 1);
      assert((await page.locator('#calGrid button.combo').count()) > 0);
      assert.equal(await page.locator('#archiveSearch').count(), 1);
      assert.equal(await page.locator('.archive-export').textContent(), '전체 아카이브 내보내기');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.locator('[data-tab="iron"]').click();
      await page.locator('#screen-iron .iron-root .iron-top .header').waitFor({ timeout: 15000 });
      assert.equal(await page.locator('#screen-iron [data-health]').count(), 2);
      assert.equal(await page.locator('#screen-iron .iron-subnav .iron-subnav-item').count(), 5);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(report, 'production-iron-390.png'), fullPage: true });
      // 2027(2026-12-16): 따로 탭 없이 오늘 화면 맨 위에 세 줄. 설정에는 목표 세 줄만, 명단 편집 없음
      assert.deepEqual(await page.locator('.tabbar .tab span').allInnerTexts(), ['오늘', '시간표', '추이', '헬스', '설정']);
      await page.locator('[data-tab="settings"]').click();
      assert.equal(await page.locator('#y27GoalRows .goal-row').count(), 3);
      assert.equal(await page.locator('#y27TrustRows').count(), 0);
      assert.equal(await page.locator('#reminderConnectBtn').count(), 1);
      assert.equal(await page.locator('#pushStatus').count(), 1);
      await page.locator('[data-tab="trends"]').click();
      assert.deepEqual(errors, []);
      await page.screenshot({ path: path.join(report, 'production-trends-390.png'), fullPage: true });
      console.log(JSON.stringify({ production: true, status: response.status(), questionVisible: true,
        choices: 2, trendsAndArchiveVisible: true, ironTabMounted: true, timetableTab: true, slotBlock: true, y27OnToday: true,
        browserErrors: errors.length, screenshot: path.join(report, 'production-trends-390.png') }));
      return;
    }
    await page.addInitScript(data => {
      if (!localStorage.getItem('h2-routine-v1')) localStorage.setItem('h2-routine-v1', JSON.stringify(data));
    }, seed);
    // 푸시 알림: SW 는 차단돼 있으므로 등록 객체와 Notification 을 가짜로 끼운다(권한 요청은 승인, 구독은 고정 엔드포인트).
    await page.addInitScript(() => {
      const state = { permissionRequests: 0, subscription: null, unsubscribed: 0 };
      window.__qaPush = state;
      const makeSubscription = key => ({
        endpoint: 'https://web.push.apple.com/qa-endpoint', options: { applicationServerKey: key.buffer },
        toJSON: () => ({ endpoint: 'https://web.push.apple.com/qa-endpoint', keys: { p256dh: 'B' + 'q'.repeat(86), auth: 'a'.repeat(22) } }),
        unsubscribe: async () => { state.unsubscribed++; state.subscription = null; return true; }
      });
      const registration = {
        scope: location.origin + '/h2-routine/',
        pushManager: {
          getSubscription: async () => state.subscription,
          subscribe: async options => { state.subscription = makeSubscription(options.applicationServerKey); return state.subscription; }
        }
      };
      Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(registration) });
      const FakeNotification = function () {};
      FakeNotification.permission = 'default';
      FakeNotification.requestPermission = async () => { state.permissionRequests++; FakeNotification.permission = 'granted'; return 'granted'; };
      window.Notification = FakeNotification;
    });
    await page.route(api + '/**', async route => {
      const url = route.request().url();
      if (route.request().method() === 'GET') {
        assert(url.endsWith('/push/key'));
        await route.fulfill({ json: { key: vapidKey } });
        return;
      }
      const body = route.request().postDataJSON();
      if (url.endsWith('/pair')) {
        assert.deepEqual(Object.keys(body).sort(), ['code', 'subscription']);
        assert.equal(body.subscription.endpoint, 'https://web.push.apple.com/qa-endpoint');
        sent.push({ pair: true });
        await route.fulfill({ json: { token: 'qa-device-token' } });
      } else if (url.endsWith('/push/unsubscribe')) {
        assert.deepEqual(body, { endpoint: 'https://web.push.apple.com/qa-endpoint' });
        sent.push({ unsubscribe: true });
        await route.fulfill({ json: { ok: true } });
      } else if (url.endsWith('/push/subscribe')) {
        assert.equal(body.subscription.endpoint, 'https://web.push.apple.com/qa-endpoint');
        sent.push({ subscribe: true });
        await route.fulfill({ json: { ok: true } });
      } else if (url.endsWith('/state')) {
        assert.deepEqual(Object.keys(body).sort(), ['days', 'plans', 'slotStart', 'today']);
        const text = JSON.stringify(body);
        assert(!text.includes('selfReason') && !text.includes('미뤘다'), '봇 동기화에 사유가 들어가면 안 된다');
        sent.push({ state: body });
        await route.fulfill({ json: { ok: true, plans: {} } });
      } else {
        assert(url.endsWith('/answer'));
        assert.deepEqual(Object.keys(body).sort(), ['answered', 'day', 'routine']);
        assert.equal(typeof body.routine, 'boolean');
        sent.push(body);
        await route.fulfill({ json: { ok: true } });
      }
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/h2-routine/', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#reflection [aria-pressed="true"]').count(), 0);
    assert.equal(sent.length, 0);
    const placement = await page.evaluate(() => ({
      reflection: document.getElementById('reflection').getBoundingClientRect().top,
      chips: document.querySelector('#screen-today .chips').getBoundingClientRect().top,
      cards: document.getElementById('cards').getBoundingClientRect().top
    }));
    // 2026-12-17: 연속 생존과 이달 정상은 최근 14일 바로 아래(하루 만족도 위)로 올렸다. 만족도 질문은 여전히 카드보다 위
    assert(placement.chips < placement.reflection && placement.reflection < placement.cards);

    await page.getByRole('button', { name: 'X 만족하지 못했다', exact: true }).click();
    const reason = '정말 하고 싶었던 일을 미뤘다.\n스스로 세운 기준에 미치지 못했다.';
    await page.locator('#reflectionReason').fill(reason);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('#reflectionReason').inputValue(), reason);
    await page.getByRole('button', { name: 'O 만족했다', exact: true }).click();
    assert.equal(await page.locator('#reflectionReason').count(), 0);
    await page.getByRole('button', { name: 'X 만족하지 못했다', exact: true }).click();
    assert.equal(await page.locator('#reflectionReason').inputValue(), reason);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.deepEqual(saved.days['2026-08-19'], oldRecord);
    assert.equal(saved.days[date].self, 'x');

    await page.locator('[data-tab="trends"]').click();
    assert((await page.locator('.reflection-stats').innerText()).includes('50%'));
    await page.locator('#calGrid [data-day="' + date + '"]').click();
    assert((await page.locator('#reflectionDay').innerText()).includes(reason));
    assert.equal(await page.locator('#archiveFold').evaluate(d => d.open), false);   // 아카이브는 맨 아래에 접혀 있다
    await page.locator('.archive-jump').click();                                        // 'X 사유 전체 보기'가 펼치고 이동
    assert.equal(await page.locator('#archiveFold').evaluate(d => d.open), true);
    assert.equal(await page.locator('#archiveEntries article').count(), 3);
    assert((await page.locator('#reflectionArchive').innerText()).includes(oldRecord.selfReason));
    await page.locator('#archiveSearch').fill('오래된');
    assert.equal(await page.locator('#archiveEntries article').count(), 1);
    await page.locator('#calPrev').click();
    assert.equal(await page.locator('#archiveSearch').inputValue(), '오래된');
    await page.locator('#archiveSearch').fill('');
    await page.locator('#archiveMonth').selectOption('2026-08');
    assert.equal(await page.locator('#archiveEntries article').count(), 2);
    // 내보내기는 화면 필터와 무관하게 전체 기간의 사유를 담는다.
    const [archiveDownload] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: '전체 아카이브 내보내기', exact: true }).click()
    ]);
    const archiveText = fs.readFileSync(await archiveDownload.path(), 'utf8');
    assert(archiveText.includes(oldRecord.selfReason));
    assert(archiveText.includes(reason.split('\n')[0]));
    assert(archiveText.includes('현재 O, 보관된 X 사유'));
    await page.locator('#archiveMonth').selectOption('all');
    await page.locator('#calNext').click();
    assert.equal(await page.locator('#routineStreaks').isVisible(), true);   // 캘린더 전환 없음(2026-11-09 합침)
    assert.equal(await page.locator('[data-calendar-mode]').count(), 0);

    await page.locator('[data-tab="settings"]').click();
    // 연결 전 + 푸시 지원 → 버튼 하나로 권한 요청, 구독, 연결(구독 동봉)까지. 켜짐 상태와 끄기까지 확인.
    assert.equal(await page.locator('#reminderConnectBtn').textContent(), '연결하고 알림 켜기');
    assert((await page.locator('#pushStatus').textContent()).includes('연결하면 이 기기로 앱 알림'));
    assert.equal(await page.locator('#pushEnableBtn').isVisible(), false);
    await page.locator('#reminderConnectCode').fill('https://woogeun1221-svg.github.io/h2-routine/#reminder=' + 'a'.repeat(43));
    await page.getByRole('button', { name: '연결하고 알림 켜기', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('reminderSettingsStatus').textContent.includes('응답 전달됨'));
    await page.waitForFunction(() => document.getElementById('pushStatus').textContent.includes('이 기기로 앱 알림이 옵니다'));
    assert.equal(await page.evaluate(() => window.__qaPush.permissionRequests), 1);
    assert.equal(await page.evaluate(() => localStorage.getItem('h2-routine-push-endpoint')), 'https://web.push.apple.com/qa-endpoint');
    assert(sent.some(entry => entry.pair));
    await page.waitForFunction(() => document.getElementById('botSyncStatus').textContent.includes('동기화됨'));
    assert(sent.some(entry => entry.state && entry.state.today === date));
    assert.deepEqual(sent.filter(entry => entry.day).at(-1), { day: date, answered: true, routine: sent.filter(entry => entry.day).at(-1).routine });
    assert.equal(await page.locator('#reminderConnectBtn').textContent(), '이 기기 연결');
    assert.equal(await page.locator('#pushDisableBtn').isVisible(), true);
    await page.locator('#pushDisableBtn').click();
    await page.waitForFunction(() => document.getElementById('pushStatus').textContent.includes('꺼짐'));
    assert.equal(await page.evaluate(() => window.__qaPush.unsubscribed), 1);
    assert(sent.some(entry => entry.unsubscribe));
    assert.equal(await page.locator('#pushEnableBtn').isVisible(), true);
    await page.locator('#pushEnableBtn').click();
    await page.waitForFunction(() => document.getElementById('pushStatus').textContent.includes('이 기기로 앱 알림이 옵니다'));
    assert(sent.some(entry => entry.subscribe));
    assert.equal(await page.locator('#pushEnableBtn').isVisible(), false);
    await page.screenshot({ path: path.join(report, 'settings-390.png'), fullPage: true });
    const [backupDownload] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: '백업 파일로 내보내기', exact: true }).click()
    ]);
    const backup = JSON.parse(fs.readFileSync(await backupDownload.path(), 'utf8'));
    assert.deepEqual(backup.days['2026-08-19'], oldRecord);
    assert.equal(backup.days[date].selfReason, reason);
    await page.locator('[data-tab="today"]').click();
    await page.getByRole('button', { name: '선택 취소', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('reminderStatus').textContent.includes('미응답이면'));
    assert.equal(sent.filter(entry => entry.day).at(-1).answered, false);
    await page.getByRole('button', { name: 'X 만족하지 못했다', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('reminderStatus').textContent.includes('응답 전달됨'));

    // 헬스 탭: Iron Terminal 이 embedded 셸로 뜨고(헤더+보조 메뉴, 하단 네비 없음),
    // 루틴 화면의 버튼 스타일은 Iron CSS 에 오염되지 않아야 한다.
    const routineTabFont = await page.locator('.tabbar .tab').first().evaluate(el => getComputedStyle(el).fontFamily);
    await page.locator('[data-tab="iron"]').click();
    if (await page.locator('[data-health="gym"]').getAttribute('aria-pressed') !== 'true') await page.locator('[data-health="gym"]').click();
    await page.locator('#screen-iron .iron-root .iron-top .header').waitFor();
    assert.equal(await page.locator('#screen-iron .iron-subnav .iron-subnav-item').count(), 5);
    assert.equal(await page.locator('#screen-iron .bottomnav').count(), 0);
    assert((await page.locator('#screen-iron .header').innerText()).includes('상체'));
    assert.equal(await page.locator('#screen-iron').getByRole('button', { name: '예전 기록 이사' }).count(), 0);
    await page.locator('#screen-iron .iron-subnav-item.is-input').click();
    assert.equal(await page.locator('#screen-iron .iron-subnav-item.is-input').getAttribute('aria-selected'), 'true');
    // 세트 수 조정: 기본 4세트 → 추가 5 → 삭제 4. 카드 머리의 세트 수도 따라간다.
    const firstCard = page.locator('#screen-iron .input-screen .card').first();
    await firstCard.locator('.set-row').first().waitFor();   // 드래프트는 effect 뒤에 그려진다
    assert.equal(await firstCard.locator('.set-row').count(), 4);
    await firstCard.getByRole('button', { name: '세트 추가' }).click();
    assert.equal(await firstCard.locator('.set-row').count(), 5);
    assert((await firstCard.locator('.card-sub').innerText()).includes('5세트'));
    await firstCard.locator('.set-remove').last().click();
    assert.equal(await firstCard.locator('.set-row').count(), 4);
    await page.locator('#screen-iron .iron-subnav-item').first().click();
    assert.equal(await page.locator('.tabbar .tab').first().evaluate(el => getComputedStyle(el).fontFamily), routineTabFont);
    // 루틴 화면은 시스템 글꼴(2026-11-08 개편). Iron CSS가 body 글꼴을 바꾸지 않았는지 본다.
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Apple SD Gothic Neo')), true);
    for (const width of [390, 320, 1200]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(report, 'iron-' + width + '.png'), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    // 런닝(2026-11-09): 헬스 탭 안 근력 | 런닝 전환. 기록은 루틴 기록 day.runs, 목록과 주간 막대, 삭제
    await page.locator('[data-health="run"]').click();
    assert.equal(await page.locator('#ironMount').isVisible(), false);
    await page.locator('#runKm').fill('5.2');
    await page.locator('#runMin').fill('28:36');
    assert.equal(await page.locator('#runPace').innerText(), "페이스 5'30\" /km");
    await page.locator('#runAdd').click();
    let runStored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.deepEqual(runStored.days[date].runs, [{ km: 5.2, min: 28.6 }]);
    assert.equal(await page.locator('#runList li').count(), 1);
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(report, 'run-' + width + '.png'), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.locator('#runList .run-x').click();             // 줄 안 확인(폰 기본 창 없음)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: path.join(report, 'run-confirm-320.png') });
    await page.locator('#runList .run-del').click();
    await page.setViewportSize({ width: 390, height: 844 });
    runStored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.equal(runStored.days[date].runs, undefined);
    await page.locator('[data-health="gym"]').click();
    assert.equal(await page.locator('#ironMount').isVisible(), true);
    await page.locator('[data-tab="today"]').click();
    assert.equal(await page.locator('#screen-iron').isVisible(), false);
    assert.equal(await page.locator('#cards .card').count(), 6); // 일간 3(푸쉬업, 턱걸이, 독서) + 송은 + 가슴 펴기 + 투자 원칙(손익비 스냅샷 은퇴)
    assert((await page.locator('#cards .card').nth(1).innerText()).includes('턱걸이'));
    // 가슴 펴기(2026-11-03 추가): 송은 다음 카드. O를 누르면 c='o' 저장과 O 플래그, 다시 누르면 미응답으로. 활성일(오늘) 전인 어제엔 카드가 없다.
    const postureCard = page.locator('[data-check="c"]');
    assert.equal(await page.locator('#cards .card').nth(4).getAttribute('data-check'), 'c');
    assert((await postureCard.locator('.card-name').innerText()).includes('가슴 펴기'));
    assert.deepEqual(await postureCard.locator('.btn').allInnerTexts(), ['O 폈다', 'X 움츠렸다']);
    await postureCard.locator('.btn', { hasText: 'O 폈다' }).click();
    assert.equal(await postureCard.locator('.done-flag').innerText(), 'O');
    let postureStored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.equal(postureStored.days[date].c, 'o');
    assert.equal(postureStored.postureStart, date);
    await postureCard.locator('.btn', { hasText: 'O 폈다' }).click();
    postureStored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.equal(postureStored.days[date].c, null);
    assert.equal(await postureCard.locator('.done-flag').count(), 0);
    // 손익비 스냅샷은 2026-11-09 은퇴: 처음 연 날이 종료일, 카드 없음
    const rrStored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.equal(rrStored.rrSnapshotEnd, date);
    assert.equal(await page.locator('[data-weekly="rr"]').count(), 0);
    assert.equal((await page.locator('#cards .card').nth(0).innerText()).includes('스쿼트'), false);
    assert.deepEqual(await page.locator('#cards .card').nth(0).locator('.btn:not(.undo)').allInnerTexts(), ['+5', '+10', '+25']);
    assert.equal(await page.locator('#reflection .reflection-motto').textContent(), '컨트롤 할 수 있는 건 오로지 나뿐');

    // 과거 날짜 수정: ◀ 로 어제 → 안내 표시, 어제 카드엔 은퇴 전 스쿼트가 있고 턱걸이(오늘 활성)는 없다.
    // +5 는 어제 기록에 쓰이고 오늘 기록은 그대로. 14일 칸으로 돌아오기, '오늘로' 로 복귀.
    assert.equal(await page.locator('#editNotice').isVisible(), false);
    assert.equal(await page.locator('#dayNext').isDisabled(), true);
    await page.locator('#dayPrev').click();
    assert.equal(await page.locator('#editNotice').isVisible(), true);
    assert((await page.locator('#editNoticeText').innerText()).includes('기록을 수정하는 중'));
    assert.equal(await page.locator('#dayNext').isDisabled(), false);
    assert.equal(await page.locator('#reminderStatus').count(), 0);
    let names = await page.locator('#cards .card-name').allInnerTexts();
    assert(names[1].includes('스쿼트'));
    assert.equal(names.some(n => n.includes('턱걸이')), false);
    assert.equal(names.some(n => n.includes('가슴 펴기')), false);
    await page.locator('#cards .card').nth(0).locator('.btn', { hasText: '+5' }).click();
    await page.locator('#cards .card').nth(1).locator('.btn', { hasText: '+50' }).click();
    let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')));
    assert.equal(stored.days[yesterdayStr].p, 5);
    assert.equal(stored.days[yesterdayStr].s, 50);
    assert.equal(stored.days[date].p, 30);
    assert.equal(stored.squatEnd, date);
    assert.equal(await page.locator('#strip .day.selected').count(), 1);
    await page.locator('#strip .day').nth(13).click(); // 오늘 칸
    assert.equal(await page.locator('#editNotice').isVisible(), false);
    assert.equal((await page.locator('#cards .card').nth(0).locator('.card-val').innerText()).startsWith('30'), true);
    await page.locator('#strip .day').nth(12).click(); // 어제 칸
    assert.equal(await page.locator('#editNotice').isVisible(), true);
    assert.equal((await page.locator('#cards .card').nth(0).locator('.card-val').innerText()).startsWith('5'), true);
    await page.locator('#todayBtn').click();
    assert.equal(await page.locator('#editNotice').isVisible(), false);
    assert.equal(await page.locator('#strip .day.selected').count(), 0);
    names = await page.locator('#cards .card-name').allInnerTexts();
    assert(names[1].includes('턱걸이'));
    // v2: 시드에 활성일이 없으니 오늘 처음 연 날로 이행 → 슬롯 블록이 보이고 카드 수(7)는 그대로
    assert.equal(await page.locator('#slotBlock').isVisible(), true);
    assert.equal(await page.locator('#weekNo').textContent(), 'W' + isoWeekOf(date));
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('h2-routine-v1')))).exerciseSlotStart, date);
    await page.locator('[data-tab="plan"]').click();
    assert((await page.locator('#planWeeks [aria-pressed="true"]').innerText()).startsWith(isWeekendDs(date) ? '다음 주' : '이번 주'));
    await page.locator('[data-tab="today"]').click();
    await page.setViewportSize({ width: 320, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: path.join(report, 'today-320.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#dayPrev').click();
    await page.screenshot({ path: path.join(report, 'today-past-390.png'), fullPage: true });
    await page.locator('#todayBtn').click();
    await page.screenshot({ path: path.join(report, 'today-390.png'), fullPage: true });

    await page.locator('[data-tab="trends"]').click();
    for (const width of [390, 320, 1200]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(report, 'trends-' + width + '.png'), fullPage: true });
    }
    assert.deepEqual(errors, []);
    const v2 = await v2Scenario(browser, 'http://127.0.0.1:' + server.address().port);
    const botSync = await botSyncScenario(browser, 'http://127.0.0.1:' + server.address().port);
    const y27 = await y27Scenario(browser, 'http://127.0.0.1:' + server.address().port);
    console.log(JSON.stringify({ passed: true, widths: [390, 320, 1200], browserErrors: errors.length,
      legacyRecordsPreserved: true, reasonReloaded: true, crossMonthArchiveAndDownloads: true, ironTabMounted: true,
      pastDayEdit: true, squatRetired: true, rrSnapshotRetired: true, runLog: true, pushSubscribeFlow: true, apiMocked: true, ...v2, ...botSync, ...y27,
      screenshots: report }));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
