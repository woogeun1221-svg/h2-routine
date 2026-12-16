/* 설정 화면의 2027 묶음 — 카운터 목표치와 신뢰 명단 편집. 루틴 목표치(settings.js)와 별개이고 판정에 닿지 않는다.
   h: { setGoal(key, n), trustAdd(name), trustRename(id, name), trustRemove(id), redraw() }
   삭제는 두 번 눌러야 한다(그 사람의 건넨 기록도 같이 지워지므로). 확인 중인 줄은 임시 상태(armed)다. */
import { Y27_COUNTERS, Y27_GOAL_MAX, Y27_TEXT_MAX } from '../y2027.js';

var armed = null;
export function resetY27SettingsUi() { armed = null; }

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function renderY27Settings(y, h) {
  var goals = document.getElementById('y27GoalRows');
  if (goals) renderGoals(goals, y, h);
  var trust = document.getElementById('y27TrustRows');
  if (trust) renderTrust(trust, y, h);
}

function renderGoals(wrap, y, h) {
  wrap.replaceChildren();
  Y27_COUNTERS.forEach(function (c) {
    var row = el('div', 'goal-row'); row.dataset.y27Goal = c.key;
    var name = el('div', 'goal-name', c.name);
    name.appendChild(el('span', 'goal-unit', c.unit));
    var inp = el('input', 'goal-input');
    inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = '1'; inp.max = String(Y27_GOAL_MAX);
    inp.value = y.goals[c.key];
    inp.addEventListener('change', function () {
      var n = Number(inp.value);
      if (!inp.value.trim() || !isFinite(n) || n < 1 || n > Y27_GOAL_MAX || Math.floor(n) !== n) {
        alert('1부터 ' + Y27_GOAL_MAX + '까지의 정수만.');
        inp.value = y.goals[c.key];
        return;
      }
      if (n !== y.goals[c.key]) h.setGoal(c.key, n);
    });
    var field = el('label', 'goal-field');
    field.append(el('span', '', '목표'), inp);
    row.append(name, field);
    wrap.appendChild(row);
  });
}

function renderTrust(wrap, y, h) {
  wrap.replaceChildren();
  if (armed && !y.trust.some(function (p) { return p.id === armed; })) armed = null;
  y.trust.forEach(function (p) {
    var row = el('div', 'goal-row y27-set-row'); row.dataset.person = p.id;
    var inp = el('input', 'y27-set-name'); inp.type = 'text'; inp.maxLength = Y27_TEXT_MAX; inp.autocomplete = 'off';
    inp.value = p.name; inp.setAttribute('aria-label', p.name + ' 이름');
    inp.addEventListener('change', function () {
      var name = inp.value.trim();
      if (!name) { inp.value = p.name; return; }
      if (name !== p.name) h.trustRename(p.id, name);
    });
    row.appendChild(inp);
    if (armed === p.id) {
      var yes = el('button', 'btn y27-set-btn y27-set-yes', p.log.length ? '기록 ' + p.log.length + '건도 삭제' : '삭제 확정');
      yes.type = 'button';
      yes.addEventListener('click', function () { armed = null; h.trustRemove(p.id); });
      var no = el('button', 'btn y27-set-btn', '취소'); no.type = 'button';
      no.addEventListener('click', function () { armed = null; h.redraw(); });
      row.append(yes, no);
    } else {
      var del = el('button', 'btn y27-set-btn y27-set-del', '삭제'); del.type = 'button';
      del.setAttribute('aria-label', p.name + ' 삭제');
      del.addEventListener('click', function () { armed = p.id; h.redraw(); });
      row.appendChild(del);
    }
    wrap.appendChild(row);
  });

  var add = el('form', 'goal-row y27-set-row y27-set-add');
  var name = el('input', 'y27-set-name'); name.type = 'text'; name.maxLength = Y27_TEXT_MAX; name.autocomplete = 'off';
  name.placeholder = '새 이름'; name.setAttribute('aria-label', '새 이름');
  var ok = el('button', 'btn y27-set-btn', '추가'); ok.type = 'submit';
  add.append(name, ok);
  add.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (name.value.trim()) h.trustAdd(name.value);
  });
  wrap.appendChild(add);
}
