/* 설정 화면의 2027 목표 — 오늘 화면 카운터 셋(독서와 영화, 새로운 사람, 글)의 목표치. 루틴 목표치(settings.js)와 별개이고 판정에 닿지 않는다.
   h: { setGoal(key, n) } */
import { Y27_TODAY, Y27_GOAL_MAX, y27Counter } from '../y2027.js';

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function renderY27Settings(y, h) {
  var wrap = document.getElementById('y27GoalRows');
  if (!wrap) return;
  wrap.replaceChildren();
  Y27_TODAY.forEach(function (key) {
    var c = y27Counter(key);
    var row = el('div', 'goal-row'); row.dataset.y27Goal = key;
    var name = el('div', 'goal-name', c.name);
    name.appendChild(el('span', 'goal-unit', c.unit));
    var inp = el('input', 'goal-input');
    inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = '1'; inp.max = String(Y27_GOAL_MAX);
    inp.value = y.goals[key];
    inp.addEventListener('change', function () {
      var n = Number(inp.value);
      if (!inp.value.trim() || !isFinite(n) || n < 1 || n > Y27_GOAL_MAX || Math.floor(n) !== n) {
        alert('1부터 ' + Y27_GOAL_MAX + '까지의 정수만.');
        inp.value = y.goals[key];
        return;
      }
      if (n !== y.goals[key]) h.setGoal(key, n);
    });
    var field = el('label', 'goal-field');
    field.append(el('span', '', '목표'), inp);
    row.append(name, field);
    wrap.appendChild(row);
  });
}
