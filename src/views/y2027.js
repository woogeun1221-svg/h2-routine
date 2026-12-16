/* 2027 탭 — 연간 카운터 네 개와 신뢰 명단. 판정이 아니라 현황판이라 정상, 최소, 미달 색을 쓰지 않는다(중립 색과 숫자만).
   y: state.y2027(고쳐 읽은 값), t: 오늘.
   h: { add(scope) → 기록, patch(scope, id, {d, kind, vis}), text(scope, id, 글), remove(scope, id), redraw() }
   add와 text는 저장만 하고 다시 그리지 않는다. +1은 한 번 누르면 저장이 끝나고, 제목과 종류는 그 아래 칸에서 골라도 되고 안 골라도 된다.
   펼침과 고치는 중인 기록은 이 화면의 임시 상태(ui)라 저장하지 않는다.
   renderY27Brief는 오늘 화면 맨 위의 요약(2026-12-16, 27 담금질 자리)이다. 같은 기록, 같은 고치는 칸을 쓴다. h.openTab()으로 2027 탭을 연다. */
import {
  Y27, Y27_COUNTERS, Y27_TEXT_MAX, inY27, y27Count, y27Pace, y27PaceText, y27GapText, y27PostInfo, y27RapQuarters,
  y27Sorted, y27TrustRows, y27Find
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

export function renderY27(y, t, h) {
  if (ui.edit && !y27Find(y, ui.edit.scope, ui.edit.id)) ui.edit = null;
  var note = document.getElementById('y27HeadNote');
  if (note) note.textContent = headNote(t);
  var wrap = document.getElementById('y27Counters');
  if (wrap) {
    wrap.replaceChildren();
    Y27_COUNTERS.forEach(function (c) { wrap.appendChild(counterCard(y, t, h, c)); });
  }
  var trust = document.getElementById('y27Trust');
  if (trust) renderTrust(trust, y, t, h);
}

function headNote(t) {
  var p = y27Pace(0, 1, t);
  if (p.phase === 'before') return '2027.1.1 시작';
  if (p.phase === 'after') return '마감';
  return p.elapsed + '일째 / ' + Y27.days + '일';
}

/* ---------- 카운터 카드 ---------- */
function counterCard(y, t, h, c) {
  var scope = c.key, list = y.log[c.key], count = y27Count(y, c.key), goal = y.goals[c.key];
  var pace = y27Pace(count, goal, t), open = !!ui.open[scope], ed = editing(scope);
  var card = el('section', 'card y27-card'); card.dataset.y27 = c.key;

  var top = el('div', 'y27-top');
  var name = el('div', 'card-name', c.name);
  if (c.sub) name.appendChild(el('span', 'card-sub', c.sub));
  var val = el('div', 'y27-val num');
  val.append(el('b', '', String(count)), el('span', 'of', ' / ' + goal + c.unit));
  top.append(name, val);

  card.append(top, barEl(count, goal, pace), el('div', 'y27-pace num', y27PaceText(count, goal, c.unit, t)));
  if (c.key === 'posts') card.appendChild(postLine(y, t));
  if (c.key === 'rap') card.appendChild(rapQuarters(y));

  var actions = el('div', 'y27-actions');
  var plus = btn('btn y27-plus', '+1');
  plus.setAttribute('aria-label', c.name + ' +1');
  plus.addEventListener('click', function () {
    var e = h.add(scope);
    if (e) ui.edit = { scope: scope, id: e.id, fresh: true };
    h.redraw();
  });
  var toggle = btn('btn y27-toggle', '기록 ' + list.length + (open ? ' 접기' : ' 보기'));
  toggle.setAttribute('aria-expanded', String(open));
  toggle.addEventListener('click', function () {
    ui.open[scope] = !open;
    if (open && ed) ui.edit = null;
    h.redraw();
  });
  actions.append(plus, toggle);
  card.appendChild(actions);

  if (ed && !open) card.appendChild(editor(y, h, scope, c));
  if (open) card.appendChild(entryList(y, h, scope, list, c));
  return card;
}

/* 진행 막대 — 채움은 현재 수 / 목표, 눈금은 오늘까지의 기대치 자리(2027년 안에서만). */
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

/* ---------- 오늘 화면 맨 위 요약 ----------
   2027 전에는 시작까지 D-n과 목표만, 2027년에는 카운터 네 줄(현재 수 / 목표, 막대, 기대치와의 차이, +1). 2027이 끝나면 숨긴다. */
export function renderY27Brief(y, t, h) {
  var root = document.getElementById('y27Brief');
  if (!root) return;
  root.replaceChildren();
  root.hidden = t > Y27.end;
  if (root.hidden) return;
  if (ui.edit && !y27Find(y, ui.edit.scope, ui.edit.id)) ui.edit = null;

  var head = el('div', 'y27-brief-head');
  var title = el('div', 'y27-brief-title', '2027');
  title.appendChild(el('span', 'y27-brief-note num', headNote(t)));
  var open = btn('y27-brief-open', '전체 →');
  open.setAttribute('aria-label', '2027 탭 열기');
  open.addEventListener('click', function () { h.openTab(); });
  head.append(title, open);
  root.appendChild(head);

  if (t < Y27.start) {
    root.appendChild(el('div', 'y27-brief-wait num', '시작까지 D-' + y27Pace(0, 1, t).dday));
    root.appendChild(el('div', 'y27-brief-goals num', Y27_COUNTERS.map(function (c) {
      return c.name + ' ' + y.goals[c.key] + c.unit;
    }).join(' / ')));
    return;
  }
  var rows = el('div', 'y27-brows');
  Y27_COUNTERS.forEach(function (c) {
    var count = y27Count(y, c.key), goal = y.goals[c.key], pace = y27Pace(count, goal, t);
    var row = el('div', 'y27-brow'); row.dataset.y27Brief = c.key;
    var line = el('div', 'y27-bline'), main = el('div', 'y27-bmain'), top = el('div', 'y27-btop');
    var val = el('span', 'y27-bval num');
    val.append(el('b', '', String(count)), ' / ' + goal + c.unit);
    top.append(el('span', 'y27-bname', c.name), val);
    main.append(top, barEl(count, goal, pace), el('div', 'y27-bgap num', y27GapText(pace.diff, c.unit)));
    var plus = btn('btn y27-bplus', '+1');
    plus.setAttribute('aria-label', c.name + ' +1');
    plus.addEventListener('click', function () {
      var e = h.add(c.key);
      if (e) ui.edit = { scope: c.key, id: e.id, fresh: true, brief: true };
      h.redraw();
    });
    line.append(main, plus);
    row.appendChild(line);
    if (ui.edit && ui.edit.brief && ui.edit.scope === c.key) row.appendChild(editor(y, h, c.key, c));
    rows.appendChild(row);
  });
  root.appendChild(rows);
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
function rapQuarters(y) {
  var wrap = el('div', 'y27-quarters');
  var q = y27RapQuarters(y);
  wrap.setAttribute('aria-label', '분기별 기록 ' + q.map(function (on, i) { return (i + 1) + 'Q ' + (on ? '있음' : '없음'); }).join(', '));
  q.forEach(function (on, i) { wrap.appendChild(el('i', 'y27-q' + (on ? ' on' : ''), (i + 1) + 'Q')); });
  return wrap;
}

/* ---------- 기록 목록과 고치는 칸 (카운터, 명단 공용) ---------- */
function entryList(y, h, scope, list, counter) {
  var wrap = el('div', 'y27-list');
  if (!list.length) { wrap.appendChild(el('p', 'y27-empty', '기록 없음')); return wrap; }
  var ed = editing(scope);
  y27Sorted(list).forEach(function (e) {
    var on = !!(ed && ed.id === e.id);
    var row = btn('y27-item' + (on ? ' on' : ''));
    row.dataset.entry = e.id;
    row.setAttribute('aria-expanded', String(on));
    var text = counter ? e.title : e.memo;
    var out = !!counter && !inY27(e.d);
    row.appendChild(el('span', 'y27-item-date num', out ? ymd(e.d) : md(e.d)));
    row.appendChild(el('span', 'y27-item-title' + (text ? '' : ' none'), text || (counter ? '제목 없음' : '메모 없음')));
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
  if (!counter) return [];
  return [labelOf(counter.kinds, e.kind), labelOf(counter.scopes, e.vis)].filter(Boolean);
}

function editor(y, h, scope, counter) {
  var ed = ui.edit, e = y27Find(y, scope, ed.id);
  var wrap = el('div', 'y27-edit'); wrap.dataset.edit = ed.id;
  var ask = counter ? counter.ask : '메모';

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
  inp.value = (counter ? e.title : e.memo) || '';
  inp.addEventListener('input', function () { h.text(scope, e.id, inp.value); }); // 입력 중에는 다시 그리지 않는다
  inp.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); close(); }
  });
  wrap.appendChild(inp);

  if (counter) {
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
  }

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

/* ---------- 신뢰 명단 ---------- */
function renderTrust(root, y, t, h) {
  root.replaceChildren();
  var rows = y27TrustRows(y, t);
  if (!rows.length) { root.appendChild(el('p', 'y27-empty', '명단이 비어 있음. 설정에서 추가.')); return; }
  rows.forEach(function (r) {
    var p = r.person, scope = 't:' + p.id, open = !!ui.open[scope], ed = editing(scope);
    var box = el('div', 'y27-trow'); box.dataset.person = p.id;
    var line = el('div', 'y27-tline');
    var main = btn('y27-tmain');
    main.setAttribute('aria-expanded', String(open));
    main.appendChild(el('span', 'y27-tname', p.name));
    var last = el('span', 'y27-tlast num');
    if (r.last) last.append('마지막으로 건넨 날 ' + md(r.last) + ', ', el('b', '', r.days === 0 ? '오늘' : r.days + '일'), r.days === 0 ? '' : ' 지남');
    else last.textContent = '마지막으로 건넨 날 없음';
    main.appendChild(last);
    main.addEventListener('click', function () {
      ui.open[scope] = !open;
      if (open && ed) ui.edit = null;
      h.redraw();
    });
    var today = p.log.filter(function (e) { return e.d === t; })[0];
    var act = btn('btn y27-tbtn' + (today ? ' on' : ''), today ? '오늘 기록됨' : '오늘 기록');
    act.setAttribute('aria-label', p.name + (today ? ' 오늘 기록됨, 메모 고치기' : ' 오늘 기록'));
    act.addEventListener('click', function () {
      var e = today || h.add(scope);
      if (e) ui.edit = { scope: scope, id: e.id, fresh: !today };
      h.redraw();
    });
    line.append(main, act);
    box.appendChild(line);
    if (ed && !open) box.appendChild(editor(y, h, scope, null));
    if (open) box.appendChild(entryList(y, h, scope, p.log, null));
    root.appendChild(box);
  });
}
