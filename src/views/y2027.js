/* 오늘 화면의 2027 카운터와 신뢰 명단. 판정이 아니라 현황판이라 정상, 최소, 미달 색을 쓰지 않는다(중립 색과 숫자만).
   맨 위 블록(#y27Brief)에 독서와 영화, 새로운 사람, 글 세 줄. 아래 접는 칸(#y27More)에 랩 카드(#y27Rap)와 신뢰 명단(#y27Trust).
   y: state.y2027(고쳐 읽은 값), t: 오늘.
   h: { add(scope) → 기록, patch(scope, id, {d, kind, vis}), text(scope, id, 글), remove(scope, id), redraw() }
   add와 text는 저장만 하고 다시 그리지 않는다. +1은 한 번 누르면 저장이 끝나고, 제목과 종류는 그 아래 칸에서 골라도 되고 안 골라도 된다.
   펼침과 고치는 중인 기록은 이 화면의 임시 상태(ui)라 저장하지 않는다. */
import {
  Y27, Y27_TODAY, Y27_TEXT_MAX, inY27, y27Counter, y27Count, y27Pace, y27PaceText, y27PostInfo, y27RapQuarters,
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

/* 기간(Y27.start부터 Y27.end) 밖에서는 블록과 접는 칸을 모두 숨긴다. */
export function renderY27Today(y, t, h) {
  if (ui.edit && !y27Find(y, ui.edit.scope, ui.edit.id)) ui.edit = null;
  var live = t >= Y27.start && t <= Y27.end;
  var brief = document.getElementById('y27Brief');
  if (brief) { brief.replaceChildren(); brief.hidden = !live; if (live) renderBrief(brief, y, t, h); }
  var more = document.getElementById('y27More');
  if (more) more.hidden = !live;
  var rap = document.getElementById('y27Rap');
  if (rap) { rap.replaceChildren(); if (live) rap.appendChild(counterCard(y, t, h, y27Counter('rap'))); }
  var trust = document.getElementById('y27Trust');
  if (trust) { trust.replaceChildren(); if (live) renderTrust(trust, y, t, h); }
}

/* ---------- 카운터 카드 (접는 칸 안의 랩) ---------- */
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
function renderBrief(root, y, t, h) {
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
    row.appendChild(el('span', 'y27-item-date num', e.d.slice(0, 4) === '2027' ? md(e.d) : ymd(e.d))); // 2026년 12월 기록은 연도를 붙인다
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
