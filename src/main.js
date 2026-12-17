/* 루틴 화면과 헬스 탭 모두 시스템 글꼴(iOS SF, Apple SD 산돌고딕 Neo)을 쓴다(2026-11-08 루틴, 2026-11-09 헬스 개편). */
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import {
  HABITS, WEEKLIES, goalsOf, todayStr, getDay, shift, monthList, shiftMonth, weeklyStatus, statusOf,
  isSlot, planFor, defaultPlanOffset, exercisedOn, mondayOf
} from './logic.js';
import { buildStatePayload, applyServerPlans } from './botsync.js';
import { load, save as persist, exportText, importText, freshState, mergeStates } from './storage.js';
import { renderToday, renderSlot } from './views/today.js';
import { renderPlan, renderPlanClock, planDayRange } from './views/plan.js';
import { renderTrends } from './views/trends.js';
import { renderSettings } from './views/settings.js';
import { renderRun } from './views/run.js';
import { renderY27Today, closeY27Edit } from './views/y2027.js';
import { renderY27Settings } from './views/y2027Settings.js';
import { renderY27Trends } from './views/y2027Trends.js';
import {
  ensureY2027, y27HasRetired, y27Add, y27Patch, y27Remove, y27SetGoal, y27FxCount, y27TokCount, y27TokOn, y27TokInRange, y27TokToggle
} from './y2027.js';
import { createReminderClient, reminderStatusText, parseConnectCode } from './reminders.js';
import { createPushClient, pushStatusText } from './push.js';
import { reflectionArchiveText } from './reflection.js';

/* 새 배포 감지: 로드 시 1회 + 앱 재개(resume)마다 체크 — iOS standalone은
   suspend→resume에서 리로드가 없어 이게 없으면 콜드 스타트까지 옛 버전에 머문다. */
var swRegistration = null;
registerSW({
  immediate: true,
  onRegisteredSW: function (url, r) { swRegistration = r; }
});

var state = load(todayStr());
var y27Retired = y27HasRetired(state.y2027); // 랩과 신뢰 명단(2026-12-17에 지움)이 저장된 값에 남아 있는가
ensureY2027(state); // 2027 기록(최상위 y2027) — 없던 기록은 빈 값으로 시작한다. 시작, 초기화, 가져오기 뒤에만 고쳐 읽는다
if (y27Retired) { try { persist(state); } catch (e) {} } // 남아 있으면 고쳐 읽은 값으로 바로 덮어써 지운다
function emptyUndo() {
  var u = {};
  HABITS.forEach(function (h) { u[h.key] = []; });
  return u;
}
var undoStack = emptyUndo();
var renderedDate = null;
var viewDate = null;           // null = 오늘. 과거 날짜 기록을 수정 중이면 'YYYY-MM-DD'
var activeTab = 'today';       // 'today' | 'plan' | 'trends' | 'iron' | 'settings'
var trendYm = null;            // 추이 화면에서 보고 있는 달 — 진입 시 이번 달로 리셋
var planOffset = defaultPlanOffset(todayStr()); // 시간표 0=이번 주, 1=다음 주 — 진입과 자정마다 토일이면 다음 주로
var PLAN_MODE_KEY = 'h2-routine-plan-mode';     // 시간표 보기(주간, 일간)는 이 기기 편의 설정
var planMode = readPlanMode();
var planDay = todayStr();                        // 일간 보기 날짜 — 진입과 자정마다 오늘로
var lastBotSync = null, botSyncFailed = false, botSyncing = false;
var resetArmed = false;        // 기록 초기화 2단계 확인 중
var archiveFilters = { month: 'all', query: '', limit: 20 };
var reminders = createReminderClient({ onStatus: renderReminderStatus });
/* 앱 푸시 알림 — 구독 등록은 reminders 의 기기 인증으로. SW 등록은 registerSW 가 준 것을 우선 쓴다. */
var push = createPushClient({
  reminders: reminders,
  getRegistration: function () {
    if (swRegistration) return Promise.resolve(swRegistration);
    return navigator.serviceWorker.ready;
  },
  onStatus: renderPushControls
});

function renderReminderStatus() {
  if (!reminders) return;
  var answer = getDay(state, todayStr()).self;
  var text = reminderStatusText(reminders.getStatus(), answer === 'o' || answer === 'x');
  ['reminderStatus', 'reminderSettingsStatus'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  });
}
/* 설정 화면의 알림 상태와 버튼 — 연결 전 홈 화면 앱이면 연결 버튼 하나로 권한, 구독, 연결을 끝낸다 */
function renderPushControls() {
  if (!push) return;
  var connected = reminders.isConnected();
  var status = push.getStatus();
  var text = document.getElementById('pushStatus');
  if (text) text.textContent = pushStatusText(status, connected);
  var connectBtn = document.getElementById('reminderConnectBtn');
  if (connectBtn) connectBtn.textContent = (!connected && status === 'off') ? '연결하고 알림 켜기' : '이 기기 연결';
  var enableBtn = document.getElementById('pushEnableBtn');
  if (enableBtn) enableBtn.style.display = (connected && status === 'off') ? '' : 'none';
  var disableBtn = document.getElementById('pushDisableBtn');
  if (disableBtn) disableBtn.style.display = status === 'enabled' ? '' : 'none';
}
function readPlanMode() {
  try { return localStorage.getItem(PLAN_MODE_KEY) === 'day' ? 'day' : 'week'; } catch (e) { return 'week'; }
}
function pad2(n) { return ('0' + n).slice(-2); }
/* 설정 화면의 봇 동기화 줄 — 연결 전엔 비워 둔다(빈 줄은 CSS가 숨긴다) */
function renderBotSync() {
  var el = document.getElementById('botSyncStatus');
  if (!el) return;
  if (!reminders.isConnected()) { el.textContent = ''; return; }
  if (botSyncFailed) el.textContent = '메인컨트롤 봇 동기화 대기, 기록은 이 기기에 있음';
  else if (lastBotSync) el.textContent = '메인컨트롤 봇과 동기화됨 ' + pad2(lastBotSync.getHours()) + ':' + pad2(lastBotSync.getMinutes());
  else el.textContent = '메인컨트롤 봇 동기화 준비 중';
}
/* 메인컨트롤 봇 동기화 — 오늘 포지션과 시간표 슬롯을 보내고, 봇에서 바꾼 계획(서버 u가 더 큰 주)을 받아 적용한다.
   입력 중(메모, 만족도 사유)이면 다시 그리지 않는다. 저장은 바로 하고 화면은 다음 렌더 때 따라온다. */
function syncBot() {
  if (!reminders.isConnected() || botSyncing) return Promise.resolve();
  botSyncing = true;
  return reminders.syncState(buildStatePayload(state, todayStr())).then(function (res) {
    lastBotSync = new Date(); botSyncFailed = false;
    if (res && applyServerPlans(state, res.plans)) {
      try { persist(state); } catch (e) {}
      var a = document.activeElement;
      if (!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'))) render();
    }
  }, function () { botSyncFailed = true; }).then(function () {
    botSyncing = false;
    renderBotSync();
  });
}
function syncAll() {
  var done = syncReflection();
  syncBot();
  return done;
}
function clearBadge() {
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
}
/* 봇에는 오늘 날짜, 응답 여부, 루틴이 최소 포지션 이상인지만 보낸다 (루틴 알림은 두 시간마다, 미달일 때만) */
function syncReflection() {
  var t = todayStr(), answer = getDay(state, t).self;
  return reminders.enqueue(t, answer === 'o' || answer === 'x', statusOf(state, t) !== 'miss');
}
var syncTimer = null;
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(function () { syncTimer = null; syncAll(); }, 1500);
}

/* ---------- save ----------
   v1은 원격 storage라 250ms 디바운스였지만, autoUpdate SW가 임의 시점에 페이지를
   reload할 수 있는 지금은 디바운스가 데이터 유실 창이 된다. localStorage는 동기이고 수 KB라
   매 입력마다 즉시 저장. */
function setSaveState(txt, err) {
  var el = document.getElementById('saveState');
  el.textContent = txt; el.className = 'save-state' + (err ? ' err' : '');
}
function save() {
  try {
    persist(state);
    var t = new Date();
    setSaveState('저장됨 ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2), false);
  } catch (e) {
    setSaveState('저장 실패 — 저장공간 확인', true);
  }
  scheduleSync(); // 수치가 바뀌면 루틴 충족 여부도 알림 서버에 따라간다
}

/* ---------- mutations ----------
   v1은 항상 '지금'의 오늘에 기록했다. 지금은 기록 대상이 targetDay() — 기본은 오늘, 과거 날짜를 고르면 그날.
   요약 수치(연속 생존, 이달 정상, 배너)는 render()에서 계속 오늘 기준으로 계산한다. */
function targetDay() { return viewDate || todayStr(); }
function selectDay(ds) {
  var t = todayStr();
  if (ds > t) ds = t;
  if (ds < state.startDate) ds = state.startDate;
  viewDate = (ds === t) ? null : ds;
  undoStack = emptyUndo();   // 되돌리기는 날짜마다 따로 — 섞이면 다른 날 수치를 깎는다
  render();
}
function ensureDay(t) {
  if (!state.days[t]) state.days[t] = { p: 0, s: 0, t: 0, r: 0, w: null };
  return state.days[t];
}
function addVal(key, step) {
  var t = targetDay();
  undoStack[key].push(step);
  ensureDay(t)[key] = (getDay(state, t)[key] || 0) + step;
  save(); render();
}
function undoVal(key) {
  var last = undoStack[key].pop();
  if (last == null) return;
  var t = targetDay();
  ensureDay(t)[key] = Math.max(0, (getDay(state, t)[key] || 0) - last);
  save(); render();
}
function setDirect(key, n) {
  var t = targetDay();
  ensureDay(t)[key] = n;
  undoStack[key] = [];
  save(); render();
}
function toggleW(v) {
  var t = targetDay();
  var curW = getDay(state, t).w || null;
  ensureDay(t).w = (curW === v) ? null : v;
  save(); render();
}
/* 일간 체크 항목(가슴 펴기 c) O/X 토글 — 같은 값을 다시 누르면 미응답으로 돌아간다 */
function toggleCheck(key, v) {
  var t = targetDay();
  var cur = getDay(state, t)[key] || null;
  ensureDay(t)[key] = (cur === v) ? null : v;
  save(); render();
}
/* 운동 슬롯(e) — 실제로 한 슬롯을 누르면 완료, 같은 슬롯을 다시 누르면 취소. 계획과 달라도 그대로 기록한다. */
function toggleSlot(slot) {
  if (!isSlot(slot) && slot !== 'off') return; // off = 오늘 운동 안 함
  var t = targetDay();
  var cur = getDay(state, t).e || null;
  ensureDay(t).e = (cur === slot) ? null : slot;
  save(); render();
}
/* 주간 시간표 — 처음 손대는 주는 물려받던 슬롯을 복사해 그 주 계획으로 만든 뒤 바꾼다(메모는 복사하지 않는다). */
function ownPlan(monday) {
  if (!state.plans) state.plans = {};
  if (!state.plans[monday]) {
    var inherited = planFor(state, monday), own = {};
    for (var wd = 1; wd <= 5; wd++) own[wd] = inherited[wd];
    state.plans[monday] = own;
  }
  return state.plans[monday];
}
/* u = 슬롯을 마지막으로 바꾼 시각(밀리초). 봇 동기화에서 주 단위로 더 최근 쪽이 이긴다(botsync.js).
   메모는 서버로 가지 않으므로 u를 바꾸지 않는다(메모를 쓰는 사이 도착한 봇 계획을 막지 않게). */
function setPlanSlot(monday, wd, slot) {
  if (!isSlot(slot) || wd < 1 || wd > 5) return;
  var plan = ownPlan(monday);
  plan[wd] = slot; plan.u = Date.now();
  save(); render();
}
function setPlanMemo(monday, wd, text) {
  if (wd < 1 || wd > 5) return;
  var plan = ownPlan(monday);
  if (text) plan['m' + wd] = text; else delete plan['m' + wd];
  save(); // 입력 중 재렌더하지 않아 한글 조합과 커서를 보존한다.
}
function setPlanOffset(offset) {
  planOffset = offset === 1 ? 1 : 0;
  render();
}
function setPlanMode(mode) {
  planMode = mode === 'day' ? 'day' : 'week';
  try { localStorage.setItem(PLAN_MODE_KEY, planMode); } catch (e) {}
  render();
}
function setPlanDay(ds) {
  var range = planDayRange(todayStr());
  planDay = ds < range.first ? range.first : (ds > range.last ? range.last : ds);
  render();
}
/* 주간 시간표의 날짜를 누르면 그날 일간 보기 */
function openPlanDay(ds) {
  planDay = ds;
  setPlanMode('day');
  window.scrollTo(0, 0);
}
function planHandlers() {
  return {
    setMode: setPlanMode, setOffset: setPlanOffset, setDay: setPlanDay, openDay: openPlanDay,
    setPlanSlot: setPlanSlot, setPlanMemo: setPlanMemo
  };
}
function planView() { return { mode: planMode, offset: planOffset, day: planDay }; }
function setReflection(day, answer) {
  ensureDay(day).self = answer;
  save(); render();
  reminders.enqueue(day, answer === 'o' || answer === 'x', statusOf(state, day) !== 'miss');
}
function setReflectionReason(day, reason) {
  ensureDay(day).selfReason = reason;
  save(); // 입력 중 재렌더하지 않아 한글 조합과 커서를 보존한다.
}
/* 주간 항목(투자 원칙 i, 손익비 스냅샷 rr) 완료 토글 — 완료 취소는 그 주의 완료 표시를 모두 지운다 */
function toggleWeekly(key) {
  var item = WEEKLIES.filter(function (w) { return w.key === key; })[0];
  if (!item) return;
  var t = targetDay();
  var review = weeklyStatus(state, t, item);
  if (!review.active) return;
  if (review.done) {
    var start = state[item.startKey];
    var due = review.monday > start ? review.monday : start;
    while (due <= t && due <= review.sunday) {
      if (state.days[due]) delete state.days[due][item.key];
      due = shift(due, 1);
    }
  } else ensureDay(t)[item.key] = true;
  save(); render();
}
function setGoal(key, target, min) {
  if (!state.settings) state.settings = {};
  state.settings[key] = { target: target, min: min };
  save(); render();
}
function resetGoals() {
  if (!state.settings) return;
  var active = goalsOf(state).map(function (g) { return g.key; });
  var defaults = HABITS.filter(function (h) { return active.indexOf(h.key) >= 0; }); // 은퇴한 습관은 빼고 안내
  var targets = defaults.map(function (h) { return h.target; }).join(', ');
  var mins = defaults.map(function (h) { return h.min; }).join(', ');
  if (!confirm('목표치를 기본값(정상 ' + targets + ' / 최소 ' + mins + ')으로 되돌릴까?')) return;
  delete state.settings;
  save(); render();
}

/* ---------- 2027 카운터 (오늘 화면 맨 위) ----------
   state.y2027만 바꾼다. days, 판정, 스트릭과 무관하다. 글 칸(제목, 목표 숫자)은 저장만 하고 다시 그리지 않는다. */
function y27Do(fn, redraw) {
  return function () {
    var out = fn.apply(null, [state.y2027].concat([].slice.call(arguments)));
    save();
    if (redraw) render();
    return out;
  };
}
function y27Handlers() {
  return {
    add: y27Do(function (y, key) { return y27Add(y, key, targetDay()); }, false), // 보는 날 날짜로(지난 날을 열어 밀린 기록을 넣는다)
    patch: y27Do(y27Patch, true),
    text: y27Do(function (y, key, id, text) { return y27Patch(y, key, id, { text: text }); }, false),
    remove: y27Do(y27Remove, true),
    redraw: render
  };
}
/* 운동(매일) 줄 — 27 담금질의 운동 O를 2026-12-16에 되살렸다. 보는 날의 기존 필드 fx만 바꾼다(판정, 스트릭과 무관).
   운동 슬롯이나 런닝을 기록한 날은 그것으로 한 날이라 O가 잠긴다. */
function setFx(on) {
  var d = ensureDay(targetDay());
  if (on) d.fx = true; else delete d.fx;
  save(); render();
}
function openRun() { healthMode = 'run'; try { localStorage.setItem(HEALTH_MODE_KEY, healthMode); } catch (e) {} switchTab('iron'); }
function fxInfo(t) {
  var day = targetDay(), c = y27FxCount(state, t);
  return { done: c.done, days: c.days, mark: exercisedOn(state, day), isToday: day === t, set: setFx, openRun: openRun };
}

/* 클로드 토큰(매주 소진) 줄 — 보는 날이 속한 주(월~일)를 켜고 끈다. state.y2027.tok만 바꾼다(판정, 스트릭과 무관). */
function tokInfo(t) {
  var day = targetDay(), c = y27TokCount(state.y2027, t), wk = mondayOf(day);
  return {
    done: c.done, weeks: c.weeks, on: y27TokOn(state.y2027, day), thisWeek: wk === mondayOf(t), open: y27TokInRange(day),
    start: wk, end: shift(wk, 6), set: y27Do(function (y) { return y27TokToggle(y, targetDay()); }, true)
  };
}

/* ---------- tabs ---------- */
/* 헬스 탭 안의 근력 | 런닝 전환(이 기기 편의 설정). 런닝은 루틴 기록 day.runs에 저장한다. */
var HEALTH_MODE_KEY = 'h2-routine-health-mode';
var healthMode = (function () { try { return localStorage.getItem(HEALTH_MODE_KEY) === 'run' ? 'run' : 'gym'; } catch (e) { return 'gym'; } })();
function setHealthMode(mode) {
  healthMode = mode === 'run' ? 'run' : 'gym';
  try { localStorage.setItem(HEALTH_MODE_KEY, healthMode); } catch (e) {}
  render();
}
function renderHealth() {
  document.querySelectorAll('[data-health]').forEach(function (b) {
    var on = b.dataset.health === healthMode;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
  document.getElementById('ironMount').hidden = healthMode !== 'gym';
  document.getElementById('runScreen').hidden = healthMode !== 'run';
  if (healthMode === 'gym') mountIronTab();
  else renderRun(state, todayStr(), { addRun: addRun, removeRun: removeRun });
}
function addRun(ds, run) {
  var d = ensureDay(ds);
  d.runs = (Array.isArray(d.runs) ? d.runs : []).concat([run]);
  save(); render();
}
function removeRun(ds, i) {
  var d = state.days[ds];
  if (!d || !Array.isArray(d.runs)) return;
  d.runs = d.runs.filter(function (_, k) { return k !== i; });
  if (!d.runs.length) delete d.runs;
  save(); render();
}

var SCREENS = { today: 'screen-today', plan: 'screen-plan', trends: 'screen-trends', iron: 'screen-iron', settings: 'screen-settings' };

/* ---------- 헬스 탭 (Iron Terminal, React) — 처음 열 때만 지연 로드와 마운트 ----------
   Iron 은 자기 localStorage 키(ironterminal:v1)를 쓰고 루틴 기록과 섞이지 않는다.
   청크는 PWA 서비스워커가 프리캐시하므로 한 번 연 뒤엔 오프라인에서도 열린다. */
var ironMounted = false;
function mountIronTab() {
  if (ironMounted) return;
  ironMounted = true;
  import('./iron/mount.tsx').then(function (m) {
    m.mountIron(document.getElementById('ironMount'));
  }, function (e) {
    ironMounted = false;
    document.getElementById('ironMount').textContent =
      '헬스 화면을 불러오지 못했어 — ' + (e && e.message ? e.message : '네트워크를 확인해줘.');
  });
}

function switchTab(tab) {
  activeTab = tab;
  closeY27Edit(); // 2027 기록을 고치던 칸은 화면을 옮기면 닫는다
  if (tab === 'trends') trendYm = todayStr().slice(0, 7); // 진입할 때마다 이번 달부터
  if (tab === 'plan') { planOffset = defaultPlanOffset(todayStr()); planDay = todayStr(); } // 토일에 열면 다음 주부터
  resetArmed = false;
  render();
  window.scrollTo(0, 0);
}

function todayHandlers() {
  return {
    addVal: addVal, undoVal: undoVal, setDirect: setDirect, toggleW: toggleW, toggleCheck: toggleCheck,
    setReflection: setReflection, setReflectionReason: setReflectionReason,
    toggleWeekly: toggleWeekly, toggleSlot: toggleSlot, selectDay: selectDay, undoStack: undoStack
  };
}

/* 자정이 지나 '오늘'이 바뀌면 오늘 화면, 추이 달, 시간표 기본 주를 새 날짜 기준으로 되돌린다. */
function rollOverDay() {
  undoStack = emptyUndo(); viewDate = null;
  if (activeTab === 'trends') trendYm = todayStr().slice(0, 7);
  planOffset = defaultPlanOffset(todayStr());
  planDay = todayStr();
  render();
}
/* 시간 경과 안내(10시, 14시, 21시)는 날짜가 그대로여도 바뀌므로 오늘 화면의 슬롯 블록만 다시 그린다.
   입력 칸(만족도 사유, 메모)이 있는 다른 영역은 건드리지 않는다. */
function refreshSlotGuidance() {
  if (activeTab === 'today') renderSlot(state, todayStr(), todayHandlers(), targetDay());
  else if (activeTab === 'plan') renderPlanClock(state, todayStr(), planView(), planHandlers());
}

function render() {
  var t = todayStr();
  renderedDate = t;

  Object.keys(SCREENS).forEach(function (tab) {
    document.getElementById(SCREENS[tab]).style.display = (tab === activeTab) ? 'block' : 'none';
  });
  document.querySelectorAll('.tabbar .tab').forEach(function (b) {
    b.className = 'tab' + (b.dataset.tab === activeTab ? ' active' : '');
  });

  if (activeTab === 'today') {
    if (viewDate && viewDate > t) viewDate = null; // 시계가 뒤로 간 경우 방어
    renderToday(state, t, todayHandlers(), targetDay());
    renderY27Today(state.y2027, t, y27Handlers(), fxInfo(t), tokInfo(t)); // 맨 위 2027 카운터 셋, 클로드 토큰, 운동. 판정과 무관
  } else if (activeTab === 'plan') {
    renderPlan(state, t, planView(), planHandlers());
  } else if (activeTab === 'trends') {
    if (!trendYm) trendYm = t.slice(0, 7);
    renderTrends(state, t, trendYm, {
      archiveFilters: archiveFilters,
      exportArchive: function () {
        downloadTextFile(reflectionArchiveText(state, todayStr()), 'h2-reflection-archive-' + todayStr() + '.md', 'text/markdown');
      }
    });
    renderY27Trends(state, t); // 2027 누적(읽기 전용). 판정과 무관
  } else if (activeTab === 'iron') {
    renderHealth();
  } else {
    renderSettings(state, { setGoal: setGoal });
    renderY27Settings(state.y2027, { setGoal: y27Do(y27SetGoal, false) });
    renderResetArm();
    push.prefetch(); // 알림 켜기 탭 전에 서버 키를 받아 두면 권한 요청과 구독이 한 동작 안에 끝난다
  }
  renderReminderStatus();
  renderPushControls();
  renderBotSync();
}
function renderResetArm() {
  document.getElementById('resetBtn').hidden = resetArmed;
  document.getElementById('resetConfirm').hidden = !resetArmed;
}

document.querySelectorAll('[data-health]').forEach(function (b) {
  b.addEventListener('click', function () { setHealthMode(b.dataset.health); });
});
document.querySelectorAll('.tabbar .tab').forEach(function (b) {
  b.addEventListener('click', function () { switchTab(b.dataset.tab); });
});

/* 오늘 — 기록 날짜 이동 (범위는 renderToday가 disabled로 잠금, selectDay가 한 번 더 클램프) */
document.getElementById('dayPrev').addEventListener('click', function () { selectDay(shift(targetDay(), -1)); });
document.getElementById('dayNext').addEventListener('click', function () { selectDay(shift(targetDay(), 1)); });
document.getElementById('todayBtn').addEventListener('click', function () { selectDay(todayStr()); });

/* 추이 — 월 이동 (범위는 renderTrends가 disabled로 잠금) */
document.getElementById('calPrev').addEventListener('click', function () {
  trendYm = shiftMonth(trendYm, -1); render();
});
document.getElementById('calNext').addEventListener('click', function () {
  trendYm = shiftMonth(trendYm, 1); render();
});

/* ---------- export / import / reset (설정 화면) ---------- */
document.getElementById('exportBtn').addEventListener('click', function () {
  var json = exportText(state);
  function fallback() { prompt('아래 JSON을 복사해서 보관해줘.', json); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).then(function () {
      alert('클립보드에 복사했어. [가져오기]에 붙여넣으면 데이터가 그대로 이사된다.');
    }, fallback);
  } else fallback();
});

/* 파일 내보내기 — iOS에선 공유 시트(파일 앱, 에어드랍)가 가장 확실, 그 외엔 다운로드 */
document.getElementById('exportFileBtn').addEventListener('click', function () {
  downloadTextFile(exportText(state), 'h2-routine-' + todayStr() + '.json', 'application/json');
});

function downloadTextFile(text, name, type) {
  var file;
  try { file = new File([text], name, { type: type }); } catch (e) { file = null; }
  if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
    navigator.share({ files: [file] }).catch(function (e) {
      if (e && e.name === 'AbortError') return; // 사용자가 시트를 닫음
      downloadFallback();
    });
    return;
  }
  downloadFallback();
  function downloadFallback() {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }
}

/* v2부터 가져오기는 합치기: 같은 날짜는 가져온 기록으로 덮어쓰고 시작일은 더 이른 쪽(storage.mergeStates).
   v1 내보내기, v2 백업, routine-v2 프로토타입 JSON 모두 받는다. 완전히 바꾸려면 기록 초기화 뒤 가져온다. */
function applyImport(text) {
  var incoming;
  try {
    incoming = importText(text.trim(), todayStr());
  } catch (e) {
    alert('가져오기 실패 — ' + (e.message || 'JSON 형식을 확인해줘.'));
    return;
  }
  var count = Object.keys(incoming.days).length;
  var overlap = Object.keys(incoming.days).filter(function (k) { return state.days[k]; }).length;
  var existing = Object.keys(state.days).length;
  if (existing > 0 && !confirm('가져온 기록 ' + count + '일치를 지금 기록에 합칠까? 같은 날짜 ' + overlap +
    '일은 가져온 값으로 덮어쓴다.')) return;
  var merged = mergeStates(state, incoming);
  state = merged.state;
  ensureY2027(state);
  undoStack = emptyUndo(); viewDate = null;
  save(); render();
  syncAll();
  alert('가져오기 완료: 새 날짜 ' + merged.added + '일, 덮어쓴 날짜 ' + merged.overwritten + '일. 전체 ' +
    Object.keys(state.days).length + '일치, 시작일 ' + state.startDate);
}

document.getElementById('importBtn').addEventListener('click', function () {
  var text = prompt('백업 JSON을 붙여넣어줘 (v1 내보내기 포함).');
  if (text === null || text.trim() === '') return;
  applyImport(text);
});

var importFile = document.getElementById('importFile');
document.getElementById('importFileBtn').addEventListener('click', function () { importFile.click(); });
importFile.addEventListener('change', function () {
  var f = importFile.files && importFile.files[0];
  importFile.value = '';
  if (!f) return;
  f.text().then(applyImport, function () { alert('파일을 읽지 못했어.'); });
});

document.getElementById('goalRestoreBtn').addEventListener('click', resetGoals);

/* 기록 초기화는 2단계: [기록 초기화] → [정말 전부 삭제] 또는 [취소]. 탭을 옮기면 확인 상태가 풀린다. */
document.getElementById('resetBtn').addEventListener('click', function () {
  resetArmed = true; renderResetArm();
});
document.getElementById('resetCancelBtn').addEventListener('click', function () {
  resetArmed = false; renderResetArm();
});
document.getElementById('resetConfirmBtn').addEventListener('click', function () {
  resetArmed = false;
  state = freshState(todayStr());
  ensureY2027(state);
  undoStack = emptyUndo(); viewDate = null;
  try { persist(state); } catch (e) {}
  render();
  syncAll();
});

document.getElementById('reminderConnectForm').addEventListener('submit', async function (event) {
  event.preventDefault();
  var input = document.getElementById('reminderConnectCode');
  var button = document.getElementById('reminderConnectBtn');
  button.disabled = true;
  try {
    parseConnectCode(input.value); // 형식이 틀리면 권한 요청 전에 바로 알린다
    // 연결 전 홈 화면 앱: 이 탭 한 번으로 알림 권한, 구독, 연결. 그 밖에는 연결만(메인컨트롤 봇이 알린다).
    if (!reminders.isConnected() && push.getStatus() === 'off') await push.enable(input.value);
    else await reminders.connect(input.value);
    input.value = '';
    await syncAll();
  } catch (error) { alert(error.message); }
  finally { button.disabled = false; renderPushControls(); }
});
document.getElementById('pushEnableBtn').addEventListener('click', function () {
  push.enable(null).catch(function (error) { alert(error.message); });
});
document.getElementById('pushDisableBtn').addEventListener('click', function () {
  push.disable().catch(function (error) { alert(error.message); });
});

/* ---------- day rollover + resume 시 SW 갱신 체크 ---------- */
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') {
    // 앱을 닫기 직전 — 미뤄 둔 루틴 충족 여부를 바로 보낸다(요청은 keepalive)
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; syncAll(); }
    return;
  }
  clearBadge();
  if (swRegistration) swRegistration.update().catch(function () {});
  if (renderedDate && renderedDate !== todayStr()) rollOverDay();
  else refreshSlotGuidance();
  syncAll();
});
window.addEventListener('online', syncAll);
setInterval(function () {
  if (document.visibilityState !== 'visible') return;
  if (renderedDate !== todayStr()) rollOverDay();
  else refreshSlotGuidance();
  syncAll();
}, 60000);

/* ---------- init ---------- */
document.getElementById('loading').style.display = 'none';
document.getElementById('main').style.display = 'block';
document.getElementById('tabbar').style.display = 'flex';
render();
save();
var hashParams = new URLSearchParams(location.hash.slice(1));
var connectionCode = hashParams.get('reminder');
var ironTransfer = hashParams.get('iron-import');
if (connectionCode || ironTransfer) {
  // 연결 코드와 이사 페이로드는 히스토리와 공유 URL에 남기지 않는다.
  history.replaceState(null, '', location.pathname + location.search);
}
if (connectionCode) {
  reminders.connect(connectionCode).then(syncAll).catch(function (error) { alert(error.message); });
} else syncAll();
clearBadge();
push.resync().catch(function () {});
if (ironTransfer) {
  /* 예전 Iron(/iron/) '새 앱으로 이동' — Safari 탭/데스크톱 경로. 홈 화면 PWA 는 저장소가 분리돼
     여기로 못 오므로 그쪽은 설정의 '이사 코드 붙여넣기'를 쓴다. */
  import('./iron/transfer-apply.ts').then(function (m) {
    return m.applyTransferPayload(ironTransfer, {
      confirmReplace: function (count, summary) {
        return confirm('현재 헬스 세션 ' + count + '개를 가져온 기록(' + summary + ')으로 교체할까? 교체 전 자동 백업된다.');
      }
    });
  }).then(function (result) {
    if (result.ok) alert('헬스 기록 이사 완료 — ' + (result.summary || ''));
    else if (!result.cancelled) alert('헬스 기록 이사 실패 — ' + (result.error || ''));
    switchTab('iron');
  }, function (e) { alert('헬스 기록 이사 실패 — ' + (e && e.message ? e.message : e)); });
}
