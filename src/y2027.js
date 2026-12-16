/* 2027 카운터와 신뢰 명단(2026-12-16) — 연간 목표를 세는 현황판이지 판정이 아니다.
   statusOf, 스트릭, 알림, 봇 요약 어디에도 들어가지 않고, 기록은 days가 아니라 최상위 키 y2027에만 둔다.
   처음엔 따로 탭이었지만 같은 날 사용자 지시로 탭을 없애고 오늘 화면으로 옮겼다: 독서와 영화, 새로운 사람, 글(Y27_TODAY)은
   맨 위 블록, 랩과 신뢰 명단은 아래 접는 칸. 시작도 2027-01-01이 아니라 그날(2026-12-16)부터로 당겼다.
   y2027: {
     goals: { media, people, posts, rap },                      목표(양의 정수)
     log: { media: [{ id, d, title?, kind? }],                  kind: book | film
            people: [{ id, d, title? }],
            posts: [{ id, d, title?, kind?, vis? }],            kind: inv | misc, vis: ext | int
            rap: [{ id, d, title? }] },
     trust: [{ id, name, log: [{ id, d, memo? }] }]             신뢰 명단과 건넨 날
   }
   집계는 날짜(d)가 Y27.start(2026-12-16)부터 Y27.end(2027-12-31)인 기록만 센다. 그 밖 날짜의 기록은 목록에만 남는다.
   읽을 때는 고쳐 읽는다(normalizeY2027): 모양이 틀린 항목은 버리고 빠진 값은 기본값으로 채운다.
   이 키 때문에 저장된 루틴 기록 전체가 무효가 되는 일이 없어야 해서 validateState에는 넣지 않았다. */
import { daysBetween } from './logic.js';

export const Y27 = { start: '2026-12-16', end: '2027-12-31', days: 381 }; // days = 시작일부터 마감일까지(양 끝 포함)
export const Y27_TODAY = ['media', 'people', 'posts'];                    // 오늘 화면 맨 위 블록에 나오는 카운터
export const Y27_TEXT_MAX = 200;
export const Y27_GOAL_MAX = 9999;
export const Y27_COUNTERS = [
  { key: 'media', name: '독서, 영화', goal: 100, unit: '개', ask: '제목',
    kinds: [['book', '책'], ['film', '영화']] },
  { key: 'people', name: '새로운 사람', goal: 20, unit: '명', ask: '이름 또는 메모' },
  { key: 'posts', name: '글', sub: '결과물 공유', goal: 26, unit: '편', ask: '제목',
    kinds: [['inv', '투자'], ['misc', '잡상']], scopes: [['ext', '외부'], ['int', '내부']] },
  { key: 'rap', name: '랩', goal: 4, unit: '벌스', ask: '제목' }
];
export const Y27_TRUST_DEFAULT = ['재현', '완선', '몰디브', '동근', '승덕', '종환', '안아줘', '아웃로'];
export const Y27_POST_GAP_WARN = 14;

var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var DEFAULT_ID = /^p[1-8]$/;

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
function defaultTrust() {
  return Y27_TRUST_DEFAULT.map(function (name, i) { return { id: 'p' + (i + 1), name: name, log: [] }; });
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

/* 저장된 값, 가져온 값 무엇이든 받아 깨끗한 y2027을 돌려준다. 던지지 않는다. 없으면 빈 기본값. */
export function normalizeY2027(raw) {
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  var out = { goals: defaultGoals(), log: {}, trust: [] };
  var goals = (src.goals && typeof src.goals === 'object') ? src.goals : {};
  var log = (src.log && typeof src.log === 'object') ? src.log : {};
  Y27_COUNTERS.forEach(function (c) {
    if (validGoal(goals[c.key])) out.goals[c.key] = goals[c.key];
    out.log[c.key] = cleanList(log[c.key], c, c.key, 'title');
  });
  if (!Array.isArray(src.trust)) { out.trust = defaultTrust(); return out; }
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
   명단은 가져온 순서를 앞에 두고, 이 기기에만 있는 사람은 뒤에 남긴다. 단, 기본 명단의 사람이 이 기기에 기록 없이 있고
   가져온 파일에는 없으면(가져온 쪽에서 지운 사람) 되살리지 않는다. 그래야 초기화 뒤 가져오기가 내보낸 그대로 돌아온다.
   가져온 값이 객체가 아니면 없는 것으로 본다. */
export function mergeY2027(baseRaw, incomingRaw) {
  if (!incomingRaw || typeof incomingRaw !== 'object' || Array.isArray(incomingRaw)) return normalizeY2027(baseRaw);
  var inc = normalizeY2027(incomingRaw);
  if (baseRaw === undefined) return inc;
  var base = normalizeY2027(baseRaw), out = { goals: base.goals, log: {}, trust: [] };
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
  base.trust.forEach(function (p) {
    if (taken[p.id]) return;
    if (DEFAULT_ID.test(p.id) && !p.log.length) return;
    out.trust.push(p);
  });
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
/* 기대치와의 차이 한마디 — 오늘 화면 요약은 이것만, 2027 탭은 연말 예상과 함께 쓴다. */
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
/* 랩 — 2027년 분기 네 칸, 그 분기에 기록이 있으면 true. 2026년 12월 기록은 수에는 들어가지만 분기 칸은 없다. */
export function y27RapQuarters(y) {
  var q = [false, false, false, false];
  y.log.rap.forEach(function (e) { if (e.d.slice(0, 4) === '2027') q[Math.floor((+e.d.slice(5, 7) - 1) / 3)] = true; });
  return q;
}
/* 신뢰 명단 — 마지막으로 건넨 날이 오래된 순(건넨 적 없으면 맨 위), 같으면 명단 순서. */
export function y27TrustRows(y, today) {
  return y.trust.map(function (p, i) {
    var past = p.log.map(function (e) { return e.d; }).filter(function (d) { return d <= today; }).sort();
    var last = past.length ? past[past.length - 1] : null;
    return { person: p, last: last, days: last ? daysBetween(last, today) : null, order: i };
  }).sort(function (a, b) {
    if (a.last === b.last) return a.order - b.order;
    if (a.last === null) return -1;
    if (b.last === null) return 1;
    return a.last < b.last ? -1 : 1;
  });
}

/* ---------- 기록 바꾸기 ----------
   scope: 카운터 키(media, people, posts, rap) 또는 't:' + 명단 id. 명단 기록의 글 칸은 memo, 카운터는 title. */
export function y27Scope(y, scope) {
  if (scope.slice(0, 2) === 't:') {
    var p = y.trust.filter(function (x) { return x.id === scope.slice(2); })[0];
    return p ? { list: p.log, textKey: 'memo', counter: null } : null;
  }
  var c = y27Counter(scope);
  return c ? { list: y.log[scope], textKey: 'title', counter: c } : null;
}
export function y27Find(y, scope, id) {
  var s = y27Scope(y, scope);
  return s ? (s.list.filter(function (e) { return e.id === id; })[0] || null) : null;
}
/* +1, 오늘 기록 — 날짜만 오늘로 넣고 바로 저장한다. 제목과 종류는 나중에 고른다. */
export function y27Add(y, scope, today) {
  var s = y27Scope(y, scope);
  if (!s) return null;
  var e = { id: newId(), d: today };
  s.list.push(e);
  return e;
}
/* patch: { d?, text?, kind?, vis? } — 틀린 날짜는 무시, 빈 글과 null 종류는 그 칸을 지운다. */
export function y27Patch(y, scope, id, patch) {
  var s = y27Scope(y, scope), e = y27Find(y, scope, id);
  if (!s || !e) return null;
  if (patch.d !== undefined && validDate(patch.d)) e.d = patch.d;
  if (patch.text !== undefined) {
    var text = cleanText(patch.text);
    if (text) e[s.textKey] = text; else delete e[s.textKey];
  }
  if (s.counter) {
    ['kind', 'vis'].forEach(function (k) {
      if (patch[k] === undefined) return;
      var v = optionOf(k === 'kind' ? s.counter.kinds : s.counter.scopes, patch[k]);
      if (v) e[k] = v; else delete e[k];
    });
  }
  return e;
}
export function y27Remove(y, scope, id) {
  var s = y27Scope(y, scope);
  if (!s) return false;
  for (var i = 0; i < s.list.length; i++) {
    if (s.list[i].id === id) { s.list.splice(i, 1); return true; }
  }
  return false;
}
export function y27SetGoal(y, key, n) {
  if (!y27Counter(key) || !validGoal(n)) return false;
  y.goals[key] = n;
  return true;
}
export function y27TrustAdd(y, name) {
  name = cleanText(name);
  if (!name) return null;
  var p = { id: newId(), name: name, log: [] };
  y.trust.push(p);
  return p;
}
export function y27TrustRename(y, id, name) {
  name = cleanText(name);
  var p = y.trust.filter(function (x) { return x.id === id; })[0];
  if (!p || !name) return false;
  p.name = name;
  return true;
}
export function y27TrustRemove(y, id) {
  var n = y.trust.length;
  y.trust = y.trust.filter(function (x) { return x.id !== id; });
  return y.trust.length < n;
}
