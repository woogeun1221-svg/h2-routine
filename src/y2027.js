/* 2027 카운터(2026-12-16) — 목표를 세는 현황판이지 판정이 아니다.
   statusOf, 스트릭, 알림, 봇 요약 어디에도 들어가지 않고, 기록은 days가 아니라 최상위 키 y2027에만 둔다.
   같은 날 사용자 지시로 세 번 바뀌었다: 따로 탭 → 탭을 없애고 오늘 화면으로(시작도 2027-01-01에서 그날로 당김) → 랩과 신뢰 명단은 화면에서 뺌.
   지금 화면에 나오는 것은 독서와 영화, 새로운 사람, 글(Y27_TODAY) 셋과 운동 한 줄이다.
   클로드 토큰(매주 소진, 2026-12-17)은 주간 한도를 다 쓴 주를 센다. 주는 월요일부터 일요일이고 y2027.tok에 그 주 월요일 날짜를 둔다.
   운동(매일)은 같은 날 27 담금질에서 되살린 줄이다. y2027에 따로 저장하지 않고 그날 day의 기존 필드(fx, 운동 슬롯 e, 런닝 runs)를 읽는다(y27FxCount).
   y2027: {
     goals: { media, people, posts, rap },                      목표(양의 정수)
     log: { media: [{ id, d, title?, kind? }],                  kind: book | film
            people: [{ id, d, title? }],
            posts: [{ id, d, title?, kind?, vis? }],            kind: inv | misc, vis: ext | int
            rap: [{ id, d, title? }] },                         화면 없음, 저장된 기록만 보존
     trust: [{ id, name, log: [{ id, d, memo? }] }],            화면 없음, 저장된 기록만 보존(없으면 빈 배열)
     tok: ['2026-12-14', ...]                                   클로드 토큰 주간 한도를 다 쓴 주의 월요일 날짜(오름차순, 겹침 없음)
   }
   rap과 trust는 화면이 있던 몇 시간 사이에 저장된 값을 지우지 않으려고 읽기, 합치기, 내보내기에만 남겼다.
   집계는 날짜(d)가 Y27.start(2026-12-16)부터 Y27.end(2027-12-31)인 기록만 센다. 그 밖 날짜의 기록은 목록에만 남는다.
   읽을 때는 고쳐 읽는다(normalizeY2027): 모양이 틀린 항목은 버리고 빠진 값은 기본값으로 채운다.
   이 키 때문에 저장된 루틴 기록 전체가 무효가 되는 일이 없어야 해서 validateState에는 넣지 않았다. */
import { daysBetween, shift, exercisedOn, mondayOf } from './logic.js';

export const Y27 = { start: '2026-12-16', end: '2027-12-31', days: 381 }; // days = 시작일부터 마감일까지(양 끝 포함)
export const Y27_TODAY = ['media', 'people', 'posts'];                    // 화면에 나오는 카운터(오늘 화면 맨 위 블록, 설정의 목표)
export const Y27_TEXT_MAX = 200;
export const Y27_GOAL_MAX = 9999;
export const Y27_COUNTERS = [
  { key: 'media', name: '독서, 영화', goal: 100, unit: '개', ask: '제목',
    kinds: [['book', '책'], ['film', '영화']] },
  { key: 'people', name: '새로운 사람', goal: 20, unit: '명', ask: '이름 또는 메모' },
  { key: 'posts', name: '글', sub: '결과물 공유', goal: 26, unit: '편', ask: '제목',
    kinds: [['inv', '투자'], ['misc', '잡상']], scopes: [['ext', '외부'], ['int', '내부']] },
  { key: 'rap', name: '랩', goal: 4, unit: '벌스', ask: '제목' } // 화면에서 뺌, 저장된 기록 보존용
];
export const Y27_POST_GAP_WARN = 14;

var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function y27Counter(key) { return Y27_COUNTERS.filter(function (c) { return c.key === key; })[0]; }
export function inY27(ds) { return ds >= Y27.start && ds <= Y27.end; }

function validDate(ds) {
  if (typeof ds !== 'string' || !DATE_RE.test(ds)) return false;
  var p = ds.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
  return d.getFullYear() === +p[0] && d.getMonth() === +p[1] - 1 && d.getDate() === +p[2];
}
function cleanText(v) { return typeof v === 'string' ? v.trim().slice(0, Y27_TEXT_MAX) : ''; }
function optionOf(pairs, v) {
  return (pairs || []).some(function (p) { return p[0] === v; }) ? v : null;
}
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function validGoal(n) { return typeof n === 'number' && isFinite(n) && n >= 1 && n <= Y27_GOAL_MAX && Math.floor(n) === n; }

function defaultGoals() {
  var g = {};
  Y27_COUNTERS.forEach(function (c) { g[c.key] = c.goal; });
  return g;
}

/* 기록 한 줄 고쳐 읽기 — 날짜가 틀리면 버린다(null). id가 없으면 자리로 만든 고정 id를 준다(같은 파일을 두 번 가져와도 겹치지 않게). */
function cleanEntry(raw, counter, fallbackId, textKey) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !validDate(raw.d)) return null;
  var e = { id: (typeof raw.id === 'string' && raw.id) ? raw.id.slice(0, 40) : fallbackId, d: raw.d };
  var text = cleanText(raw[textKey]);
  if (text) e[textKey] = text;
  if (counter) {
    var kind = optionOf(counter.kinds, raw.kind), vis = optionOf(counter.scopes, raw.vis);
    if (kind) e.kind = kind;
    if (vis) e.vis = vis;
  }
  return e;
}
function cleanList(raw, counter, prefix, textKey) {
  var out = [], seen = {};
  (Array.isArray(raw) ? raw : []).forEach(function (item, i) {
    var e = cleanEntry(item, counter, prefix + ':' + i, textKey);
    if (!e || seen[e.id]) return;
    seen[e.id] = true; out.push(e);
  });
  return out;
}

/* 주 목록 고쳐 읽기 — 날짜가 맞는 것만, 그 주 월요일로 맞추고, 겹침을 없애고, 오름차순. */
function cleanWeeks(raw) {
  var seen = {};
  (Array.isArray(raw) ? raw : []).forEach(function (ds) { if (validDate(ds)) seen[mondayOf(ds)] = true; });
  return Object.keys(seen).sort();
}

/* 저장된 값, 가져온 값 무엇이든 받아 깨끗한 y2027을 돌려준다. 던지지 않는다. 없으면 빈 기본값. */
export function normalizeY2027(raw) {
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  var out = { goals: defaultGoals(), log: {}, trust: [], tok: cleanWeeks(src.tok) };
  var goals = (src.goals && typeof src.goals === 'object') ? src.goals : {};
  var log = (src.log && typeof src.log === 'object') ? src.log : {};
  Y27_COUNTERS.forEach(function (c) {
    if (validGoal(goals[c.key])) out.goals[c.key] = goals[c.key];
    out.log[c.key] = cleanList(log[c.key], c, c.key, 'title');
  });
  if (!Array.isArray(src.trust)) return out;
  var seen = {};
  src.trust.forEach(function (p, i) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return;
    var name = cleanText(p.name);
    var id = (typeof p.id === 'string' && p.id) ? p.id.slice(0, 40) : 'px' + i;
    if (!name || seen[id]) return;
    seen[id] = true;
    out.trust.push({ id: id, name: name, log: cleanList(p.log, null, id, 'memo') });
  });
  return out;
}

/* 앱 시작, 초기화, 가져오기 뒤에 부른다 — 새 키가 없던 기록도 여기서 빈 값으로 생긴다. */
export function ensureY2027(state) {
  state.y2027 = normalizeY2027(state.y2027);
  return state.y2027;
}

function unionById(base, incoming) {
  var out = [], at = {};
  base.forEach(function (e) { at[e.id] = out.length; out.push(e); });
  incoming.forEach(function (e) {
    if (at[e.id] === undefined) { at[e.id] = out.length; out.push(e); } else out[at[e.id]] = e;
  });
  return out;
}

/* 가져오기 합치기 — 루틴 기록과 같은 원칙: 같은 id는 가져온 쪽, 없는 건 보탠다. 목표는 가져온 파일에 있는 것만 따른다.
   명단(화면 없음, 보존용)은 가져온 순서를 앞에 두고, 이 기기에만 있는 사람은 뒤에 남긴다. 가져온 값이 객체가 아니면 없는 것으로 본다. */
export function mergeY2027(baseRaw, incomingRaw) {
  if (!incomingRaw || typeof incomingRaw !== 'object' || Array.isArray(incomingRaw)) return normalizeY2027(baseRaw);
  var inc = normalizeY2027(incomingRaw);
  if (baseRaw === undefined) return inc;
  var base = normalizeY2027(baseRaw), out = { goals: base.goals, log: {}, trust: [], tok: cleanWeeks(base.tok.concat(inc.tok)) };
  var incGoals = incomingRaw.goals || {};
  Y27_COUNTERS.forEach(function (c) {
    if (validGoal(incGoals[c.key])) out.goals[c.key] = incGoals[c.key];
    out.log[c.key] = unionById(base.log[c.key], inc.log[c.key]);
  });
  if (!Array.isArray(incomingRaw.trust)) { out.trust = base.trust; return out; } // 명단이 없는 파일은 이 기기 명단 그대로
  var baseAt = {}, taken = {};
  base.trust.forEach(function (p) { baseAt[p.id] = p; });
  inc.trust.forEach(function (p) {
    taken[p.id] = true;
    out.trust.push({ id: p.id, name: p.name, log: unionById(baseAt[p.id] ? baseAt[p.id].log : [], p.log) });
  });
  base.trust.forEach(function (p) { if (!taken[p.id]) out.trust.push(p); });
  return out;
}

/* ---------- 집계 ---------- */
/* 최근 날짜가 위, 같은 날짜는 나중에 넣은 것이 위. */
export function y27Sorted(list) {
  return list.map(function (e, i) { return { e: e, i: i }; }).sort(function (a, b) {
    return a.e.d === b.e.d ? b.i - a.i : (a.e.d < b.e.d ? 1 : -1);
  }).map(function (x) { return x.e; });
}
export function y27Count(y, key) {
  return y.log[key].filter(function (e) { return inY27(e.d); }).length;
}

/* 속도 — 지난 일수는 시작일과 오늘을 넣어 센다(2026-12-16 = 1일째, 2027-12-31 = 381일째).
   기대치 = 목표 × 지난 일수 / 전체 일수, 연말 예상 = 현재 수 ÷ (지난 일수 / 전체 일수). 모두 정수로 반올림.
   phase: before(시작일 전, dday만) | run | after(2027-12-31 뒤). */
export function y27Pace(count, goal, today) {
  if (today < Y27.start) return { phase: 'before', dday: daysBetween(today, Y27.start) };
  if (today > Y27.end) return { phase: 'after' };
  var elapsed = daysBetween(Y27.start, today) + 1;
  var expected = Math.round(goal * elapsed / Y27.days);
  return {
    phase: 'run', elapsed: elapsed, expected: expected,
    projected: Math.round(count * Y27.days / elapsed), diff: count - expected
  };
}
/* 기대치와의 차이 한마디. */
export function y27GapText(diff, unit) {
  return diff === 0 ? '기대치와 같음' : '기대치보다 ' + Math.abs(diff) + unit + (diff < 0 ? ' 뒤' : ' 앞');
}
export function y27PaceText(count, goal, unit, today) {
  var p = y27Pace(count, goal, today);
  if (p.phase === 'before') return '시작까지 D-' + p.dday;
  if (p.phase === 'after') return '2027 마감, 최종 ' + count + unit;
  return '지금 속도면 연말 ' + p.projected + unit + ', ' + y27GapText(p.diff, unit);
}

/* 글 — 마지막 공유 뒤 지난 일수와 다음 차례(마지막 글 종류의 반대). 오늘 뒤 날짜로 적힌 글은 아직 공유 전으로 본다. */
export function y27PostInfo(y, today) {
  var past = y27Sorted(y.log.posts).filter(function (e) { return e.d <= today; });
  if (!past.length) return null;
  var last = past[0], days = daysBetween(last.d, today);
  return {
    last: last, days: days, late: days > Y27_POST_GAP_WARN,
    next: last.kind === 'inv' ? '잡상' : (last.kind === 'misc' ? '투자 글' : null)
  };
}

/* 운동(매일) — 시작일부터 오늘까지 운동한 날 수와 지난 일수. 운동 슬롯, 런닝, 손으로 누른 O(fx) 어느 것이든 한 날로 센다.
   기간 밖(시작 전, 마감 뒤)은 세지 않는다. 세기만 하고 판정에는 닿지 않는다. */
export const Y27_FX = { name: '운동', sub: '매일', unit: '일' };
export function y27FxCount(state, today) {
  var last = today > Y27.end ? Y27.end : today, done = 0, days = 0;
  for (var ds = Y27.start; ds <= last; ds = shift(ds, 1)) {
    days++;
    if (exercisedOn(state, ds)) done++;
  }
  return { done: done, days: days };
}

/* 클로드 토큰(매주 소진) — 주간 한도를 다 쓴 주의 수와 지난 주 수. 주는 월요일부터 일요일.
   첫 주는 시작일이 속한 주(2026-12-14), 마지막 주는 마감일이 속한 주(2027-12-27)로 모두 55주다. 세기만 하고 판정에는 닿지 않는다. */
export const Y27_TOK = { name: '클로드 토큰', sub: '매주 소진', unit: '주' };
export function y27TokInRange(ds) {
  var w = mondayOf(ds);
  return w >= mondayOf(Y27.start) && w <= mondayOf(Y27.end);
}
export function y27TokOn(y, ds) { return y.tok.indexOf(mondayOf(ds)) >= 0; }
export function y27TokCount(y, today) {
  if (today < Y27.start) return { done: 0, weeks: 0 };
  var first = mondayOf(Y27.start), last = mondayOf(today > Y27.end ? Y27.end : today);
  return {
    done: y.tok.filter(function (w) { return w >= first && w <= last; }).length,
    weeks: daysBetween(first, last) / 7 + 1
  };
}
/* ds가 속한 주를 켜고 끈다. 기간 밖의 주는 받지 않는다(null). 돌려주는 값은 바뀐 뒤의 상태. */
export function y27TokToggle(y, ds) {
  if (!validDate(ds) || !y27TokInRange(ds)) return null;
  var w = mondayOf(ds), i = y.tok.indexOf(w);
  if (i >= 0) { y.tok.splice(i, 1); return false; }
  y.tok.push(w); y.tok.sort();
  return true;
}

/* ---------- 추이 화면의 2027 누적(2026-12-17) ----------
   모두 읽기 전용 계산이다. 오늘 뒤의 날과 주는 future, 오늘(이번 주)이 아직이면 open, 지나간 빈 칸은 miss. */
/* 카운터의 날짜별 누적 — cum[i] = 시작 뒤 i일째 날까지의 누적 수(0번째 = 시작일). 시작 전에는 빈 배열, 마감 뒤에는 381칸에서 멈춘다.
   오늘 뒤 날짜로 적힌 기록은 마지막 칸에 넣어 끝값이 y27Count와 같게 한다. */
export function y27Cumulative(y, key, today) {
  if (today < Y27.start) return [];
  var last = today > Y27.end ? Y27.end : today, n = daysBetween(Y27.start, last) + 1, per = [];
  for (var i = 0; i < n; i++) per.push(0);
  y.log[key].forEach(function (e) { if (inY27(e.d)) per[Math.min(n - 1, daysBetween(Y27.start, e.d))]++; });
  var sum = 0;
  return per.map(function (v) { sum += v; return sum; });
}
/* 클로드 토큰 주별 칸 — 55주. { start, end, state: done | open | miss | future } */
export function y27TokWeeks(y, today) {
  var out = [], first = mondayOf(Y27.start), lastWeek = mondayOf(Y27.end), cur = mondayOf(today);
  for (var w = first; w <= lastWeek; w = shift(w, 7)) {
    var done = y.tok.indexOf(w) >= 0;
    out.push({ start: w, end: shift(w, 6), state: done ? 'done' : (today < Y27.start || w > cur ? 'future' : (w === cur ? 'open' : 'miss')) });
  }
  return out;
}
/* 운동 날짜별 칸 — 381일. { ds, mark: slot | run | manual | null, state: done | open | miss | future } */
export function y27FxDays(state, today) {
  var out = [];
  for (var ds = Y27.start; ds <= Y27.end; ds = shift(ds, 1)) {
    var future = ds > today, mark = future ? null : exercisedOn(state, ds);
    out.push({ ds: ds, mark: mark, state: future ? 'future' : (mark ? 'done' : (ds === today ? 'open' : 'miss')) });
  }
  return out;
}
/* ---------- 기록 바꾸기 (key: 카운터 키) ---------- */
export function y27Find(y, key, id) {
  return y27Counter(key) ? (y.log[key].filter(function (e) { return e.id === id; })[0] || null) : null;
}
/* +1 — 날짜만 오늘로 넣고 바로 저장한다. 제목과 종류는 나중에 고른다. */
export function y27Add(y, key, today) {
  if (!y27Counter(key)) return null;
  var e = { id: newId(), d: today };
  y.log[key].push(e);
  return e;
}
/* patch: { d?, text?, kind?, vis? } — 틀린 날짜는 무시, 빈 글과 null 종류는 그 칸을 지운다. */
export function y27Patch(y, key, id, patch) {
  var c = y27Counter(key), e = y27Find(y, key, id);
  if (!e) return null;
  if (patch.d !== undefined && validDate(patch.d)) e.d = patch.d;
  if (patch.text !== undefined) {
    var text = cleanText(patch.text);
    if (text) e.title = text; else delete e.title;
  }
  ['kind', 'vis'].forEach(function (k) {
    if (patch[k] === undefined) return;
    var v = optionOf(k === 'kind' ? c.kinds : c.scopes, patch[k]);
    if (v) e[k] = v; else delete e[k];
  });
  return e;
}
export function y27Remove(y, key, id) {
  var list = y27Counter(key) ? y.log[key] : [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) { list.splice(i, 1); return true; }
  }
  return false;
}
export function y27SetGoal(y, key, n) {
  if (!y27Counter(key) || !validGoal(n)) return false;
  y.goals[key] = n;
  return true;
}
