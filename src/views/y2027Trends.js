/* 추이 화면의 2027 누적(#y27Trends, 2026-12-17) — 오늘 화면 2027 블록의 숫자를 시간 축으로 펼쳐 본다.
   카운터 셋(독서와 영화, 새로운 사람, 글)은 누적 선과 기대치 선, 클로드 토큰은 주별 칸 55개, 운동은 날짜별 칸 381개.
   판정이 아니라 현황판이라 정상, 최소, 미달 색을 쓰지 않는다. 밝기만 쓴다: 한 것은 밝게, 비운 것은 중간, 남은 것은 흐리게.
   그림을 누르거나 문지르면 그 날(그 주)의 값이 그림 아래 한 줄에 나온다. 이 화면은 읽기 전용이고 아무것도 저장하지 않는다. */
import { weekday, mondayOf, daysBetween, shift } from '../logic.js';
import {
  Y27, Y27_TODAY, Y27_FX, Y27_TOK, y27Counter, y27Count, y27Pace, y27GapText, y27Cumulative, y27TokWeeks, y27TokCount, y27FxDays, y27FxCount
} from '../y2027.js';

var SVG = 'http://www.w3.org/2000/svg';
var W = 320, H = 76, TOP = 8, BOTTOM = 4; // 누적 그림의 좌표계(viewBox). 화면 폭에 맞춰 같은 비율로 늘고 준다.
var CELL = 5, GAP = 1;                    // 운동 칸

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function svg(tag, attrs) {
  var n = document.createElementNS(SVG, tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
  return n;
}
function md(ds) { var p = ds.split('-'); return (+p[1]) + '.' + (+p[2]); }
function round1(n) { return Math.round(n * 10) / 10; }

/* 그림 위 손가락(마우스) 자리를 0~1 비율로 알려 준다. 세로로 밀면 화면이 그대로 스크롤되게 touch-action은 CSS에서 pan-y. */
function track(node, onMove, onLeave) {
  function at(ev) {
    var r = node.getBoundingClientRect();
    if (!r.width || !r.height) return;
    onMove(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)));
  }
  node.addEventListener('pointerdown', at);
  node.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse' || ev.buttons || ev.pressure) at(ev); });
  node.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') onLeave(); });
}

function blockHead(name, sub, done, total, unit) {
  var head = el('div', 'y27t-head');
  var nm = el('span', 'y27t-name', name);
  if (sub) nm.appendChild(el('span', 'card-sub', sub));
  var val = el('span', 'y27t-val num');
  val.append(el('b', '', String(done)), ' / ' + total + unit);
  head.append(nm, val);
  return head;
}
function legend(items) {
  var wrap = el('div', 'y27t-legend');
  items.forEach(function (it) {
    var one = el('span', '');
    one.append(el('i', 'y27t-sw ' + it[0]), it[1]);
    wrap.appendChild(one);
  });
  return wrap;
}

export function renderY27Trends(state, t) {
  var root = document.getElementById('y27Trends');
  if (!root) return;
  root.replaceChildren();
  if (t < Y27.start) { root.hidden = true; return; }
  root.hidden = false;
  var y = state.y2027, pace = y27Pace(0, 1, t);

  var head = el('div', 'strip-head');
  head.append(el('span', 'strip-title', '2027 누적'),
    el('span', 'legend num', pace.phase === 'run' ? pace.elapsed + '일째 / ' + Y27.days + '일' : '2027 마감'));
  root.appendChild(head);

  var card = el('div', 'y27t-card');
  Y27_TODAY.forEach(function (key) { card.appendChild(counterBlock(y, key, t)); });
  card.appendChild(tokBlock(y, t));
  card.appendChild(fxBlock(state, t));
  root.appendChild(card);
  root.appendChild(el('p', 'table-note', '점선 = 목표까지 고르게 갔을 때의 기대치. 그림을 누르면 그날 값이 아래에 나온다. 하루 판정, 스트릭과는 무관하다.'));
}

/* ---------- 카운터: 누적 선(실선)과 기대치 선(점선) ---------- */
function counterBlock(y, key, t) {
  var c = y27Counter(key), goal = y.goals[key], count = y27Count(y, key), cum = y27Cumulative(y, key, t);
  var n = cum.length, top = Math.max(goal, count, 1), span = Y27.days - 1;
  var X = function (i) { return round1(i / span * W); };
  var Y = function (v) { return round1(TOP + (1 - v / top) * (H - TOP - BOTTOM)); };
  var expectedAt = function (i) { return Math.round(goal * (i + 1) / Y27.days); };

  var block = el('div', 'y27t-block'); block.dataset.y27t = key;
  block.appendChild(blockHead(c.name, c.sub, count, goal, c.unit));

  var plot = el('div', 'y27t-plot');
  var g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'y27t-svg', role: 'img' });
  g.setAttribute('aria-label', c.name + ' 누적 ' + count + c.unit + ', 오늘까지 기대치 ' + expectedAt(n - 1) + c.unit + ', 목표 ' + goal + c.unit);
  g.appendChild(svg('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), class: 'y27t-base' }));
  g.appendChild(svg('line', { x1: X(0), y1: Y(goal / Y27.days), x2: X(span), y2: Y(goal), class: 'y27t-expected' }));
  var d = 'M' + X(0) + ' ' + Y(cum[0]);
  for (var i = 1; i < n; i++) {
    d += 'H' + X(i);
    if (cum[i] !== cum[i - 1]) d += 'V' + Y(cum[i]);
  }
  g.appendChild(svg('path', { d: d, class: 'y27t-line' }));
  var cross = svg('line', { x1: 0, x2: 0, y1: TOP - 4, y2: Y(0), class: 'y27t-cross' });
  cross.style.display = 'none';
  g.appendChild(cross);
  g.appendChild(svg('circle', { cx: X(n - 1), cy: Y(cum[n - 1]), r: 4, class: 'y27t-dot' }));
  plot.appendChild(g);
  block.appendChild(plot);

  var axis = el('div', 'y27t-axis num');
  axis.append(el('span', '', md(Y27.start)), el('span', '', md(Y27.end) + ' 목표 ' + goal + c.unit));
  block.appendChild(axis);

  var cap = el('p', 'y27t-cap num');
  function say(i) {
    var today = i === n - 1, exp = expectedAt(i);
    cap.textContent = (today ? '오늘' : md(shift(Y27.start, i))) + ' 누적 ' + cum[i] + c.unit + ', 기대치 ' + exp + c.unit
      + (today ? ', ' + y27GapText(cum[i] - exp, c.unit) : '');
  }
  say(n - 1);
  block.appendChild(cap);
  track(plot, function (fx) {
    var i = Math.min(n - 1, Math.round(fx * span)); // 오늘 뒤를 눌러도 오늘 값
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.style.display = '';
    say(i);
  }, function () { cross.style.display = 'none'; say(n - 1); });
  return block;
}

/* ---------- 클로드 토큰: 주별 칸 ---------- */
var WEEK_WORD = { done: '소진', miss: '비움', open: '아직', future: '남은 주' };
function tokBlock(y, t) {
  var weeks = y27TokWeeks(y, t), c = y27TokCount(y, t), cur = mondayOf(t > Y27.end ? Y27.end : t);
  var block = el('div', 'y27t-block'); block.dataset.y27t = 'tok';
  block.appendChild(blockHead(Y27_TOK.name, Y27_TOK.sub, c.done, c.weeks, Y27_TOK.unit));
  var rowEl = el('div', 'y27t-weeks');
  rowEl.setAttribute('role', 'img');
  rowEl.setAttribute('aria-label', Y27_TOK.name + ' ' + weeks.length + '주 가운데 지난 ' + c.weeks + '주, 다 쓴 주 ' + c.done + '주');
  var cells = weeks.map(function (w) {
    var cell = el('i', 'y27t-week ' + w.state); cell.dataset.week = w.start;
    rowEl.appendChild(cell);
    return cell;
  });
  block.appendChild(rowEl);
  var cap = el('p', 'y27t-cap num');
  var home = Math.max(0, Math.min(weeks.length - 1, daysBetween(weeks[0].start, cur) / 7));
  function say(i) {
    var w = weeks[i];
    cells.forEach(function (cell, k) { cell.classList.toggle('pick', k === i && i !== home); });
    cap.textContent = (w.start === mondayOf(t) ? '이번 주 ' : '') + md(w.start) + '–' + md(w.end) + ' ' + WEEK_WORD[w.state];
  }
  say(home);
  block.appendChild(cap);
  track(rowEl, function (fx) { say(Math.min(weeks.length - 1, Math.floor(fx * weeks.length))); }, function () { say(home); });
  block.appendChild(legend([['done', '다 쓴 주'], ['miss', '비운 주'], ['future', '남은 주']]));
  return block;
}

/* ---------- 운동: 날짜별 칸(세로 = 월~일, 가로 = 주) ---------- */
var MARK_WORD = { slot: '운동 슬롯', run: '런닝', manual: '운동 O' };
function fxBlock(state, t) {
  var days = y27FxDays(state, t), c = y27FxCount(state, t);
  var first = mondayOf(Y27.start), cols = daysBetween(first, mondayOf(Y27.end)) / 7 + 1;
  var gw = cols * (CELL + GAP) - GAP, gh = 7 * (CELL + GAP) - GAP;
  var block = el('div', 'y27t-block'); block.dataset.y27t = 'fx';
  block.appendChild(blockHead(Y27_FX.name, Y27_FX.sub, c.done, c.days, Y27_FX.unit));

  // 달 숫자는 그 달 첫 날이 든 주의 자리에. 다음 달과 세 칸 안쪽으로 붙으면(12월 16일에 시작해 곧 1월) 앞의 것을 뺀다.
  var months = el('div', 'y27t-months num'), marks = [], seen = {};
  days.forEach(function (day) {
    var ym = day.ds.slice(0, 7);
    if (seen[ym]) return;
    seen[ym] = true;
    marks.push({ m: +day.ds.slice(5, 7), col: daysBetween(first, mondayOf(day.ds)) / 7 });
  });
  marks.forEach(function (mk, i) {
    if (marks[i + 1] && marks[i + 1].col - mk.col < 3) return;
    var label = el('span', '', String(mk.m));
    label.style.left = round1(mk.col / cols * 100) + '%';
    months.appendChild(label);
  });
  block.appendChild(months);

  var plot = el('div', 'y27t-plot');
  var g = svg('svg', { viewBox: '0 0 ' + gw + ' ' + gh, class: 'y27t-svg', role: 'img' });
  g.setAttribute('aria-label', Y27_FX.name + ' ' + c.days + '일 가운데 한 날 ' + c.done + '일');
  var at = {};
  days.forEach(function (day, i) {
    var off = daysBetween(first, day.ds), col = Math.floor(off / 7), row = off % 7;
    at[col + ':' + row] = i;
    g.appendChild(svg('rect', {
      x: col * (CELL + GAP), y: row * (CELL + GAP), width: CELL, height: CELL, rx: 1,
      class: 'y27t-day ' + day.state, 'data-day': day.ds
    }));
  });
  var pick = svg('rect', { width: CELL + 2, height: CELL + 2, rx: 1.5, class: 'y27t-pick' });
  pick.style.display = 'none';
  g.appendChild(pick);
  plot.appendChild(g);
  block.appendChild(plot);

  var cap = el('p', 'y27t-cap num');
  var home = Math.min(days.length - 1, Math.max(0, daysBetween(Y27.start, t)));
  function say(i) {
    var day = days[i];
    cap.textContent = (day.ds === t ? '오늘 ' : '') + md(day.ds) + ' ' + weekday(day.ds) + ' '
      + (day.state === 'done' ? MARK_WORD[day.mark] : day.state === 'future' ? '남은 날' : day.state === 'open' ? '아직' : '기록 없음');
  }
  say(home);
  block.appendChild(cap);
  track(plot, function (fx, fy) {
    var col = Math.min(cols - 1, Math.floor(fx * cols)), row = Math.min(6, Math.floor(fy * 7));
    var i = at[col + ':' + row];
    if (i === undefined) return; // 기간 밖 자리(첫 주 월, 화와 마지막 주 토, 일)
    pick.setAttribute('x', col * (CELL + GAP) - 1); pick.setAttribute('y', row * (CELL + GAP) - 1); pick.style.display = '';
    say(i);
  }, function () { pick.style.display = 'none'; say(home); });
  block.appendChild(legend([['done', '한 날'], ['miss', '안 한 날'], ['future', '남은 날']]));
  return block;
}
