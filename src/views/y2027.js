/* 오늘 화면 맨 위의 2027 카운터(#y27Brief): 독서와 영화, 새로운 사람, 글 세 줄, 클로드 토큰(매주 소진) 한 줄, 운동(매일) 한 줄.
   판정이 아니라 현황판이라 정상, 최소, 미달 색을 쓰지 않는다(중립 색과 숫자만).
   y: state.y2027(고쳐 읽은 값), t: 오늘.
   h: { add(key) → 기록, patch(key, id, {d, kind, vis}), text(key, id, 글), remove(key, id), redraw() }
   add와 text는 저장만 하고 다시 그리지 않는다. +1은 한 번 누르면 저장이 끝나고, 제목과 종류는 그 아래 칸에서 골라도 되고 안 골라도 된다.
   펼침과 고치는 중인 기록은 이 화면의 임시 상태(ui)라 저장하지 않는다.
   랩 카드와 신뢰 명단은 2026-12-16에 사용자 지시로 화면에서 뺐다(저장된 기록은 y2027에 그대로 남는다).
   운동 줄은 같은 날 27 담금질에서 되살렸다. fx: { done, days, mark, isToday, set(true | null), openRun() } — 없으면 그리지 않는다.
   mark는 보는 날의 운동 기록('slot' | 'run' | 'manual' | null), O는 보는 날에 남는다(지난 날을 열어 채울 수 있다).
   클로드 토큰 줄(2026-12-17)은 글과 운동 사이. tok: { done, weeks, on, thisWeek, open, start, end, set() } — 없으면 그리지 않는다.
   on은 보는 날이 속한 주(월~일, start~end)를 다 썼는지, open은 그 주가 집계 기간 안인지, set()은 그 주를 켜고 끈다. */
import {
  Y27, Y27_TODAY, Y27_TEXT_MAX, Y27_FX, Y27_TOK, inY27, y27Counter, y27Count, y27Pace, y27PaceText, y27PostInfo, y27Sorted, y27Find
} from '../y2027.js';

var ui = { open: {}, edit: null };
export function resetY27Ui() { ui = { open: {}, edit: null }; }
export function closeY27Edit() { ui.edit = null; }

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function btn(cls, text) { var b = el('button', cls, text); b.type = 'button'; return b; }
function md(ds) { var p = ds.split('-'); return (+p[1]) + '.' + (+p[2]); }
function ymd(ds) { return ds.slice(2, 4) + '.' + md(ds); }
function editing(scope) { return ui.edit && ui.edit.scope === scope ? ui.edit : null; }

/* 기간(Y27.start부터 Y27.end) 밖에서는 블록을 숨긴다. */
export function renderY27Today(y, t, h, fx, tok) {
  if (ui.edit && !y27Find(y, ui.edit.scope, ui.edit.id)) ui.edit = null;
  var live = t >= Y27.start && t <= Y27.end;
  var brief = document.getElementById('y27Brief');
  if (brief) { brief.replaceChildren(); brief.hidden = !live; if (live) renderBrief(brief, y, t, h, fx, tok); }
}

/* 진행 막대 — 채움은 현재 수 / 목표, 눈금은 오늘까지의 기대치 자리. */
function barEl(count, goal, pace) {
  var bar = el('div', 'y27-bar');
  var fill = el('div', 'y27-fill'); fill.style.width = Math.min(100, goal ? count / goal * 100 : 0) + '%';
  bar.appendChild(fill);
  if (pace.phase === 'run') {
    var tick = el('i', 'y27-tick'); tick.style.left = Math.min(100, pace.elapsed / Y27.days * 100) + '%';
    bar.appendChild(tick);
  }
  bar.setAttribute('aria-hidden', 'true');
  return bar;
}

/* ---------- 오늘 화면 맨 위 블록 ----------
   카운터 한 줄 = 이름, 현재 수 / 목표, 막대, 속도 한 줄, +1. '기록 n'을 누르면 그 줄 아래에 목록이 펼쳐진다. */
function renderBrief(root, y, t, h, fx, tok) {
  var head = el('div', 'y27-brief-head');
  var title = el('div', 'y27-brief-title', '2027');
  title.appendChild(el('span', 'y27-brief-note num', y27Pace(0, 1, t).elapsed + '일째 / ' + Y27.days + '일'));
  head.appendChild(title);
  root.appendChild(head);

  var rows = el('div', 'y27-brows');
  Y27_TODAY.forEach(function (key) {
    var c = y27Counter(key), list = y.log[key], count = y27Count(y, key), goal = y.goals[key];
    var pace = y27Pace(count, goal, t), open = !!ui.open[key], ed = editing(key);
    var row = el('div', 'y27-brow'); row.dataset.y27 = key;

    var line = el('div', 'y27-bline'), main = el('div', 'y27-bmain'), top = el('div', 'y27-btop');
    var name = el('span', 'y27-bname', c.name);
    if (c.sub) name.appendChild(el('span', 'card-sub', c.sub));
    var val = el('span', 'y27-bval num');
    val.append(el('b', '', String(count)), ' / ' + goal + c.unit);
    top.append(name, val);
    var foot = el('div', 'y27-bfoot');
    var toggle = btn('y27-btoggle num', '기록 ' + list.length + (open ? ' 접기' : ' 보기'));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.addEventListener('click', function () {
      ui.open[key] = !open;
      if (open && ed) ui.edit = null;
      h.redraw();
    });
    foot.append(el('span', 'y27-pace num', y27PaceText(count, goal, c.unit, t)), toggle);
    main.append(top, barEl(count, goal, pace));
    var plus = btn('btn y27-bplus', '+1');
    plus.setAttribute('aria-label', c.name + ' +1');
    plus.addEventListener('click', function () {
      var e = h.add(key);
      if (e) ui.edit = { scope: key, id: e.id, fresh: true };
      h.redraw();
    });
    line.append(main, plus);
    row.append(line, foot); // 속도 한 줄은 +1 아래까지 폭을 다 쓴다
    if (key === 'posts') row.appendChild(postLine(y, t));
    if (ed && !open) row.appendChild(editor(y, h, key, c));
    if (open) row.appendChild(entryList(y, h, key, list, c));
    rows.appendChild(row);
  });
  if (tok) rows.appendChild(tokRow(tok));
  if (fx) rows.appendChild(fxRow(fx));
  root.appendChild(rows);
}

/* 클로드 토큰(매주 소진) — 한 줄: 이름, 다 쓴 주 수 / 지난 주 수, 막대, 그 주 상태 한마디와 주 범위, O. */
function tokRow(tok) {
  var row = el('div', 'y27-brow'); row.dataset.y27 = 'tok';
  var line = el('div', 'y27-bline'), main = el('div', 'y27-bmain'), top = el('div', 'y27-btop');
  var name = el('span', 'y27-bname', Y27_TOK.name);
  name.appendChild(el('span', 'card-sub', Y27_TOK.sub));
  var val = el('span', 'y27-bval num');
  val.append(el('b', '', String(tok.done)), ' / ' + tok.weeks + Y27_TOK.unit);
  top.append(name, val);
  var bar = el('div', 'y27-bar'), fill = el('div', 'y27-fill');
  fill.style.width = Math.min(100, tok.weeks ? tok.done / tok.weeks * 100 : 0) + '%';
  bar.appendChild(fill); bar.setAttribute('aria-hidden', 'true');
  main.append(top, bar);

  var o = btn('btn y27-bfx' + (tok.on ? ' on' : ''), 'O');
  o.setAttribute('aria-label', '클로드 토큰 주간 한도 소진 O');
  if (!tok.open) o.disabled = true;
  else {
    o.setAttribute('aria-pressed', String(!!tok.on));
    o.addEventListener('click', function () { tok.set(); });
  }
  line.append(main, o);

  var which = tok.thisWeek ? '이번 주' : '그 주';
  var text = !tok.open ? '집계 전 주.' : tok.on ? which + ' 소진 완료.' : (tok.thisWeek ? '이번 주 아직. 주간 한도를 다 쓰면 O.' : '그 주 기록 없음.');
  var foot = el('div', 'y27-bfoot');
  foot.append(el('span', 'y27-pace', text), el('span', 'y27-bweek num', md(tok.start) + '–' + md(tok.end)));
  row.append(line, foot);
  return row;
}

/* 운동(매일) — 한 줄: 이름, 한 날 수 / 지난 일수, 막대, 그날 상태 한마디, O. 운동 슬롯이나 런닝을 기록한 날은 이미 한 것으로 보고 O를 잠근다. */
function fxRow(fx) {
  var row = el('div', 'y27-brow'); row.dataset.y27 = 'fx';
  var line = el('div', 'y27-bline'), main = el('div', 'y27-bmain'), top = el('div', 'y27-btop');
  var name = el('span', 'y27-bname', Y27_FX.name);
  name.appendChild(el('span', 'card-sub', Y27_FX.sub));
  var val = el('span', 'y27-bval num');
  val.append(el('b', '', String(fx.done)), ' / ' + fx.days + Y27_FX.unit);
  top.append(name, val);
  var bar = el('div', 'y27-bar'), fill = el('div', 'y27-fill');
  fill.style.width = Math.min(100, fx.days ? fx.done / fx.days * 100 : 0) + '%';
  bar.appendChild(fill); bar.setAttribute('aria-hidden', 'true');
  main.append(top, bar);

  var auto = fx.mark === 'slot' || fx.mark === 'run';
  var o = btn('btn y27-bfx' + (fx.mark ? ' on' : ''), auto ? '완료' : 'O');
  o.setAttribute('aria-label', '운동 O');
  if (auto) o.disabled = true;
  else {
    o.setAttribute('aria-pressed', String(!!fx.mark));
    o.addEventListener('click', function () { fx.set(fx.mark ? null : true); });
  }
  line.append(main, o);

  var foot = el('div', 'y27-bfoot');
  foot.appendChild(el('span', 'y27-pace', fxText(fx.mark, fx.isToday)));
  if (fx.mark !== 'run' && fx.openRun) {
    var go = btn('y27-btoggle y27-bgo', '런닝 기록 →');
    go.addEventListener('click', function () { fx.openRun(); });
    foot.appendChild(go);
  }
  row.append(line, foot);
  return row;
}
function fxText(mark, isToday) {
  if (mark === 'slot') return '운동 슬롯 기록으로 인정.';
  if (mark === 'run') return '런닝 기록으로 인정.';
  if (mark) return (isToday ? '오늘' : '그날') + ' 운동 완료.';
  return isToday ? '오늘 아직. 종류 무관, 몸을 쓰면 O.' : '그날 기록 없음.';
}

/* 글: 마지막 공유 뒤 며칠. 14일을 넘으면 숫자만 굵고 밝게(색은 그대로 중립). 다음 차례는 마지막 글 종류의 반대. */
function postLine(y, t) {
  var info = y27PostInfo(y, t), wrap = el('div', 'y27-extra');
  if (!info) { wrap.appendChild(el('span', 'y27-gap', '아직 공유한 글 없음')); return wrap; }
  var gap = el('span', 'y27-gap num');
  gap.append('마지막 공유 후 ', el('b', info.late ? 'y27-late' : '', String(info.days)), '일');
  wrap.appendChild(gap);
  wrap.appendChild(el('span', 'y27-next', info.next ? '다음 차례: ' + info.next : '마지막 글 종류를 고르면 다음 차례가 보임'));
  return wrap;
}
/* ---------- 기록 목록과 고치는 칸 ---------- */
function entryList(y, h, scope, list, counter) {
  var wrap = el('div', 'y27-list');
  if (!list.length) { wrap.appendChild(el('p', 'y27-empty', '기록 없음')); return wrap; }
  var ed = editing(scope);
  y27Sorted(list).forEach(function (e) {
    var on = !!(ed && ed.id === e.id);
    var row = btn('y27-item' + (on ? ' on' : ''));
    row.dataset.entry = e.id;
    row.setAttribute('aria-expanded', String(on));
    var out = !inY27(e.d);
    row.appendChild(el('span', 'y27-item-date num', e.d.slice(0, 4) === '2027' ? md(e.d) : ymd(e.d))); // 2026년 12월 기록은 연도를 붙인다
    row.appendChild(el('span', 'y27-item-title' + (e.title ? '' : ' none'), e.title || '제목 없음'));
    tagsOf(e, counter).forEach(function (tag) { row.appendChild(el('span', 'y27-tag', tag)); });
    if (out) row.appendChild(el('span', 'y27-tag out', '집계 밖'));
    row.addEventListener('click', function () {
      ui.edit = on ? null : { scope: scope, id: e.id };
      h.redraw();
    });
    wrap.appendChild(row);
    if (on) wrap.appendChild(editor(y, h, scope, counter));
  });
  return wrap;
}
function labelOf(pairs, v) {
  var hit = (pairs || []).filter(function (p) { return p[0] === v; })[0];
  return hit ? hit[1] : null;
}
function tagsOf(e, counter) {
  return [labelOf(counter.kinds, e.kind), labelOf(counter.scopes, e.vis)].filter(Boolean);
}

function editor(y, h, scope, counter) {
  var ed = ui.edit, e = y27Find(y, scope, ed.id);
  var wrap = el('div', 'y27-edit'); wrap.dataset.edit = ed.id;
  var ask = counter.ask;

  var head = el('div', 'y27-edit-head');
  head.appendChild(el('span', 'y27-edit-label', ed.fresh ? '저장됨. 아래는 선택 입력' : '기록 고치기'));
  var date = el('input', 'y27-date'); date.type = 'date'; date.value = e.d;
  date.setAttribute('aria-label', '날짜');
  date.addEventListener('change', function () {
    if (date.value) h.patch(scope, e.id, { d: date.value }); else h.redraw();
  });
  head.appendChild(date);
  wrap.appendChild(head);

  var inp = el('input', 'y27-input'); inp.type = 'text'; inp.maxLength = Y27_TEXT_MAX;
  inp.placeholder = ask + ' (선택)'; inp.autocomplete = 'off'; inp.enterKeyHint = 'done';
  inp.setAttribute('aria-label', ask);
  inp.value = e.title || '';
  inp.addEventListener('input', function () { h.text(scope, e.id, inp.value); }); // 입력 중에는 다시 그리지 않는다
  inp.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); close(); }
  });
  wrap.appendChild(inp);

  [['kind', counter.kinds], ['vis', counter.scopes]].forEach(function (group) {
    if (!group[1]) return;
    var chips = el('div', 'y27-chips'); chips.setAttribute('role', 'group');
    group[1].forEach(function (pair) {
      var on = e[group[0]] === pair[0];
      var chip = btn('y27-chip' + (on ? ' on' : ''), pair[1]);
      chip.dataset[group[0]] = pair[0];
      chip.setAttribute('aria-pressed', String(on));
      chip.addEventListener('click', function () {
        var patch = {}; patch[group[0]] = on ? null : pair[0];
        h.patch(scope, e.id, patch);
      });
      chips.appendChild(chip);
    });
    wrap.appendChild(chips);
  });

  function close() { ui.edit = null; h.redraw(); }
  var foot = el('div', 'y27-edit-btns');
  var del = btn('btn y27-del', '삭제');
  del.addEventListener('click', function () { ui.edit = null; h.remove(scope, e.id); });
  var done = btn('btn y27-done', '완료');
  done.addEventListener('click', close);
  foot.append(del, done);
  wrap.appendChild(foot);
  return wrap;
}
