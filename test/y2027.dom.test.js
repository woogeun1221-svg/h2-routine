// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderY27Today, resetY27Ui, closeY27Edit } from '../src/views/y2027.js';
import { renderY27Settings } from '../src/views/y2027Settings.js';
import { normalizeY2027, y27Add, y27Patch, y27Remove, y27SetGoal } from '../src/y2027.js';

/* index.html 오늘 화면의 2027 자리(#y27Brief)와 설정의 2027 목표와 같은 id 골격. 핸들러는 main.js 와 같은 규칙(add, text는 다시 그리지 않음). */
function mount() {
  document.body.innerHTML = `
    <section id="y27Brief" hidden></section>
    <div id="y27GoalRows"></div>`;
  resetY27Ui();
}
function app(y, t) {
  const h = {
    add: scope => y27Add(y, scope, t),
    patch: (scope, id, patch) => { y27Patch(y, scope, id, patch); h.redraw(); },
    text: vi.fn((scope, id, text) => { y27Patch(y, scope, id, { text }); }),
    remove: (scope, id) => { y27Remove(y, scope, id); h.redraw(); },
    redraw: vi.fn(() => renderY27Today(y, t, h))
  };
  h.redraw();
  return h;
}
const brief = () => document.getElementById('y27Brief');
const row = key => document.querySelector(`#y27Brief [data-y27="${key}"]`);
const text = (key, sel) => row(key).querySelector(sel).textContent;
const head = key => row(key).querySelector('.y27-bmain');
const openRow = key => { if (head(key).getAttribute('aria-expanded') !== 'true') head(key).click(); }; // 줄 머리를 눌러 펼친다

describe('오늘 화면의 2027', () => {
  beforeEach(mount);

  it('맨 위 블록에 세 줄(독서와 영화, 새로운 사람, 글)', () => {
    app(normalizeY2027(undefined), '2027-03-15');
    expect(brief().hidden).toBe(false);
    expect([...brief().querySelectorAll('.y27-brow')].map(r => r.dataset.y27)).toEqual(['media', 'people', 'posts']);
    expect([...brief().querySelectorAll('.y27-bname')].map(n => n.textContent)).toEqual(['독서, 영화', '새로운 사람', '글결과물 공유']);
    expect(text('media', '.y27-bval')).toBe('0 / 100개');
    expect(text('people', '.y27-bval')).toBe('0 / 20명');
    expect(text('posts', '.y27-bval')).toBe('0 / 26편');
    expect(brief().querySelectorAll('.y27-bplus').length).toBe(3);
    expect(brief().querySelectorAll('.y27-bar').length).toBe(3);
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('90일째 / 381일');
    expect(document.body.textContent).not.toContain('·');
  });

  it('접힌 줄은 이름, 숫자, 막대, 버튼만. 줄 머리를 누르면 속도 문장과 기록 목록이 펼쳐지고 다시 누르면 접힌다', () => {
    const y = normalizeY2027({ log: { media: [{ id: 'a', d: '2027-01-05', title: '원칙' }] } });
    const h = app(y, '2027-03-15');
    expect(brief().querySelectorAll('.y27-pace, .y27-list, .y27-bdetail, .y27-btoggle').length).toBe(0);
    expect(head('media').getAttribute('aria-expanded')).toBe('false');
    head('media').click();
    expect(head('media').getAttribute('aria-expanded')).toBe('true');
    expect(row('media').classList.contains('open')).toBe(true);
    expect(text('media', '.y27-bdetail .y27-pace')).toBe('지금 속도면 연말 4개, 기대치보다 23개 뒤');
    expect(row('media').querySelectorAll('.y27-item').length).toBe(1);
    expect(row('people').querySelector('.y27-bdetail')).toBe(null); // 다른 줄은 그대로
    head('people').click();
    expect(row('people').querySelector('.y27-empty').textContent).toBe('기록 없음');
    expect(row('media').querySelector('.y27-bdetail')).not.toBe(null); // 여러 줄을 같이 펼칠 수 있다
    row('media').querySelector('.y27-item').click();
    expect(row('media').querySelector('.y27-edit')).not.toBe(null);
    head('media').click(); // 접으면 고치던 칸도 닫힌다
    expect(row('media').querySelector('.y27-bdetail, .y27-edit')).toBe(null);
    expect(h.redraw).toHaveBeenCalled();
  });

  it('접힌 줄의 한마디: 기대치보다 뒤처졌을 때만 짧게, 같거나 앞서면 없음, 펼치면 문장으로 대신', () => {
    const y = normalizeY2027({ log: { people: [1, 2, 3, 4, 5, 6, 7].map(i => ({ id: 'p' + i, d: '2027-01-0' + i })),
      posts: [1, 2, 3, 4, 5, 6].map(i => ({ id: 'w' + i, d: '2027-03-0' + i, kind: 'inv' })) } });
    app(y, '2027-03-15');
    expect(text('media', '.y27-bhint')).toBe('기대치보다 24개 뒤'); // 0 / 100, 기대치 24
    expect(row('people').querySelector('.y27-bhint')).toBe(null);   // 7 / 20, 기대치 5: 앞
    expect(row('posts').querySelector('.y27-bhint')).toBe(null);    // 6 / 26, 기대치 6: 같음
    openRow('media');
    expect(row('media').querySelector('.y27-bhint')).toBe(null);
    expect(text('media', '.y27-pace')).toBe('지금 속도면 연말 0개, 기대치보다 24개 뒤');
    app(normalizeY2027(undefined), '2026-12-16'); // 첫날: 기대치 0이라 아무 줄에도 한마디가 없다
    expect(brief().querySelectorAll('.y27-bhint').length).toBe(0);
  });

  it('맨 아래에 목표 문장: 첫 낱말은 굵게, 나머지는 사용자가 준 글 그대로', () => {
    app(normalizeY2027(undefined), '2027-03-15');
    const creed = brief().querySelector('.y27-creed');
    expect(creed.textContent).toBe('폴라라이즈. 뾰족함을 목표로, 볼록한 베팅을 고르자. 극단적인 N과 S를 바탕으로 좋은 수익률 및 주변 지인들로부터의 신뢰를.');
    expect(creed.querySelector('b').textContent).toBe('폴라라이즈.');
    expect(brief().lastElementChild).toBe(creed); // 줄들 아래, 블록의 맨 끝
    expect(creed.previousElementSibling.className).toBe('y27-brows');
    app(normalizeY2027(undefined), '2026-12-15'); // 기간 밖에서는 블록과 함께 숨는다
    expect(brief().querySelector('.y27-creed')).toBe(null);
  });

  it('랩과 신뢰 명단은 화면 어디에도 없다', () => {
    app(normalizeY2027(undefined), '2027-03-15');
    ['media', 'people', 'posts'].forEach(key => row(key).querySelector('.y27-bplus').click());
    expect(document.querySelector('[data-y27="rap"]')).toBe(null);
    expect(document.querySelectorAll('.y27-card, .y27-quarters, .y27-trow, #y27More, #y27Rap, #y27Trust').length).toBe(0);
    expect(document.body.textContent).not.toMatch(/랩|벌스|신뢰 명단|건넨 날/);
  });

  it('지금(2026-12-16)부터 시작: 첫날부터 +1과 속도가 보이고, 그 전과 2027이 끝난 뒤에는 숨는다', () => {
    const y = normalizeY2027(undefined);
    app(y, '2026-12-16');
    expect(brief().hidden).toBe(false);
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('1일째 / 381일');
    openRow('media');
    expect(text('media', '.y27-pace')).toBe('지금 속도면 연말 0개, 기대치와 같음');
    row('media').querySelector('.y27-bplus').click();
    expect(y.log.media[0].d).toBe('2026-12-16');
    expect(text('media', '.y27-bval')).toBe('1 / 100개'); // 2026년 12월 기록도 센다
    for (const t of ['2026-12-15', '2028-01-01']) {
      app(y, t);
      expect(brief().hidden).toBe(true);
      expect(brief().children.length).toBe(0);
    }
  });

  it('2026-12-20과 2027-03-15의 속도 한 줄과 막대', () => {
    const y = normalizeY2027({ log: { media: [{ id: 'd', d: '2026-12-18' }] } });
    app(y, '2026-12-20');
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('5일째 / 381일');
    openRow('media');
    expect(text('media', '.y27-pace')).toBe('지금 속도면 연말 76개, 기대치와 같음');
    for (let i = 0; i < 11; i++) y.log.media.push({ id: 'm' + i, d: '2027-02-' + String(i + 1).padStart(2, '0') });
    app(y, '2027-03-15');
    expect(text('media', '.y27-bval')).toBe('12 / 100개');
    expect(text('media', '.y27-pace')).toBe('지금 속도면 연말 51개, 기대치보다 12개 뒤');
    expect(row('media').querySelector('.y27-fill').style.width).toBe('12%');
    expect(row('media').querySelectorAll('.y27-tick').length).toBe(1);
  });

  it('+1 한 번으로 오늘 날짜 기록이 저장되고, 입력 없이 끝낼 수 있다', () => {
    const y = normalizeY2027(undefined);
    app(y, '2027-03-15');
    row('media').querySelector('.y27-bplus').click();
    expect(y.log.media).toEqual([{ id: y.log.media[0].id, d: '2027-03-15' }]);
    expect(text('media', '.y27-bval')).toBe('1 / 100개');
    const edit = row('media').querySelector('.y27-edit');
    expect(edit.querySelector('.y27-date').value).toBe('2027-03-15');
    expect(document.activeElement).not.toBe(edit.querySelector('.y27-input')); // 자판을 띄우지 않는다
    edit.querySelector('.y27-done').click();
    expect(row('media').querySelector('.y27-edit')).toBe(null);
    expect(y.log.media.length).toBe(1);
  });

  it('제목은 입력 중 다시 그리지 않고 저장, 종류와 공개 범위는 눌러서 고르고 다시 누르면 해제', () => {
    const y = normalizeY2027(undefined);
    const h = app(y, '2027-03-15');
    row('posts').querySelector('.y27-bplus').click();
    const draws = h.redraw.mock.calls.length;
    const inp = row('posts').querySelector('.y27-input');
    inp.value = 'NAND 사이클'; inp.dispatchEvent(new Event('input'));
    expect(y.log.posts[0].title).toBe('NAND 사이클');
    expect(h.redraw.mock.calls.length).toBe(draws);
    row('posts').querySelector('[data-kind="inv"]').click();
    row('posts').querySelector('[data-vis="ext"]').click();
    expect(y.log.posts[0]).toMatchObject({ title: 'NAND 사이클', kind: 'inv', vis: 'ext' });
    expect(row('posts').querySelector('.y27-input').value).toBe('NAND 사이클');
    expect(row('posts').querySelector('[data-kind="inv"]').getAttribute('aria-pressed')).toBe('true');
    row('posts').querySelector('[data-kind="inv"]').click();
    expect(y.log.posts[0].kind).toBe(undefined);
    expect(row('people').querySelector('.y27-edit')).toBe(null);
    closeY27Edit(); h.redraw(); // 화면을 옮기면 고치던 칸이 닫힌다
    expect(brief().querySelector('.y27-edit')).toBe(null);
    expect(y.log.posts.length).toBe(1);
  });

  it('줄을 펼치면 그 아래 기록 목록, 날짜 수정과 개별 삭제', () => {
    const y = normalizeY2027({ log: { media: [
      { id: 'a', d: '2027-01-05', title: '원칙', kind: 'book' }, { id: 'b', d: '2027-02-01', kind: 'film' },
      { id: 'c', d: '2026-12-20', title: '12월 책' }, { id: 'd', d: '2026-12-01', title: '시작 전 책' }
    ] } });
    app(y, '2027-03-15');
    expect(row('media').querySelector('.y27-list')).toBe(null);
    openRow('media');
    const rows = () => [...row('media').querySelectorAll('.y27-item')];
    expect(rows().map(r => r.dataset.entry)).toEqual(['b', 'a', 'c', 'd']);
    expect(rows()[0].textContent).toBe('2.1제목 없음영화');
    expect(rows()[1].textContent).toBe('1.5원칙책');
    expect(rows()[2].textContent).toBe('26.12.2012월 책');          // 시작일 뒤의 2026년 기록은 집계 안
    expect(rows()[3].textContent).toBe('26.12.1시작 전 책집계 밖');
    expect(text('media', '.y27-bval')).toBe('3 / 100개');

    rows()[3].click();
    const date = row('media').querySelector('.y27-edit .y27-date');
    date.value = '2027-01-01'; date.dispatchEvent(new Event('change'));
    expect(y.log.media.find(e => e.id === 'd').d).toBe('2027-01-01');
    expect(text('media', '.y27-bval')).toBe('4 / 100개');
    expect(rows()[2].textContent).toBe('1.1시작 전 책');

    row('media').querySelector('.y27-edit .y27-del').click();
    expect(y.log.media.map(e => e.id)).toEqual(['a', 'b', 'c']);
    expect(text('media', '.y27-bval')).toBe('3 / 100개');
    expect(row('media').querySelector('.y27-edit')).toBe(null);
  });

  it('글: 마지막 공유 후 n일, 14일을 넘으면 숫자만 강조, 다음 차례', () => {
    const y = normalizeY2027({ log: { posts: [{ id: 'a', d: '2027-03-01', kind: 'inv' }] } });
    app(y, '2027-03-15');
    expect(row('posts').querySelector('.y27-gap')).toBe(null); // 14일까지는 접힌 줄에 안 나온다
    app(y, '2027-03-16');
    expect(text('posts', '.y27-bhint .y27-gap')).toBe('마지막 공유 후 15일'); // 14일을 넘으면 접힌 줄에도 나온다
    expect(text('posts', '.y27-bhint .y27-late')).toBe('15');
    app(y, '2027-03-15');
    openRow('posts');
    expect(text('posts', '.y27-gap')).toBe('마지막 공유 후 14일');
    expect(row('posts').querySelector('.y27-late')).toBe(null);
    expect(text('posts', '.y27-next')).toBe('다음 차례: 잡상');
    app(y, '2027-03-16');
    expect(text('posts', '.y27-gap')).toBe('마지막 공유 후 15일');
    expect(text('posts', '.y27-late')).toBe('15');
    y.log.posts.push({ id: 'b', d: '2027-03-16', kind: 'misc' });
    app(y, '2027-03-16');
    expect(text('posts', '.y27-gap')).toBe('마지막 공유 후 0일');
    expect(text('posts', '.y27-next')).toBe('다음 차례: 투자 글');
    app(normalizeY2027(undefined), '2027-03-16');
    expect(text('posts', '.y27-gap')).toBe('아직 공유한 글 없음');
    expect(row('media').querySelector('.y27-gap')).toBe(null);
  });

  it('정상, 최소, 미달 표시 클래스를 쓰지 않는다', () => {
    const y = normalizeY2027({ log: { posts: [{ id: 'a', d: '2027-01-01', kind: 'inv' }] } });
    app(y, '2027-03-15');
    openRow('posts');
    expect(document.querySelectorAll('.sel-o, .sel-x, .done-flag, .full, .min, .miss, .bar-fill, .danger, .forge-row').length).toBe(0);
  });
});

describe('클로드 토큰(매주 소진) 줄', () => {
  beforeEach(mount);
  const tokRow = () => document.querySelector('#y27Brief [data-y27="tok"]');
  function draw(tok, fx, expand = true) {
    const h = { add: vi.fn(), patch: vi.fn(), text: vi.fn(), remove: vi.fn(), redraw: vi.fn() };
    const full = { done: 2, weeks: 14, on: false, thisWeek: true, open: true, start: '2027-03-15', end: '2027-03-21', set: vi.fn(), ...tok };
    const paint = () => renderY27Today(normalizeY2027(undefined), '2027-03-15', h, fx, full);
    paint();
    const main = tokRow().querySelector('.y27-bmain');
    if (expand && main.getAttribute('aria-expanded') !== 'true') { main.click(); paint(); } // 그 주 상태 한마디는 펼친 줄에 있다
    return full;
  }

  it('접힌 줄: 이번 주면 한마디 없음, 지난 주를 보고 있으면 O가 남는 주를 알린다', () => {
    draw({}, undefined, false);
    expect(tokRow().querySelector('.y27-bhint, .y27-pace, .y27-bweek')).toBe(null);
    expect(tokRow().querySelector('.y27-bfx').textContent).toBe('O');
    draw({ thisWeek: false, start: '2027-03-08', end: '2027-03-14' }, undefined, false);
    expect(tokRow().querySelector('.y27-bhint').textContent).toBe('3.8–3.14 주');
  });

  it('글과 운동 사이: 다 쓴 주 수 / 지난 주 수, 막대, 주 범위, O', () => {
    draw({}, { done: 3, days: 5, mark: null, isToday: true, set: vi.fn(), openRun: vi.fn() });
    expect([...brief().querySelectorAll('.y27-brow')].map(r => r.dataset.y27)).toEqual(['media', 'people', 'posts', 'tok', 'fx']);
    expect(tokRow().querySelector('.y27-bname').textContent).toBe('클로드 토큰매주 소진');
    expect(tokRow().querySelector('.y27-bval').textContent).toBe('2 / 14주');
    expect(tokRow().querySelector('.y27-fill').style.width).toBe(2 / 14 * 100 + '%');
    expect(tokRow().querySelector('.y27-pace').textContent).toBe('이번 주 아직. 주간 한도를 다 쓰면 O.');
    expect(tokRow().querySelector('.y27-bweek').textContent).toBe('3.15–3.21');
    expect(tokRow().querySelector('.y27-bfx').getAttribute('aria-pressed')).toBe('false');
    expect(brief().querySelectorAll('.y27-bplus').length).toBe(3);
    expect(brief().textContent).not.toContain('·');
  });

  it('O 한 번으로 그 주 기록, 다시 누르면 해제', () => {
    const off = draw({});
    tokRow().querySelector('.y27-bfx').click();
    expect(off.set).toHaveBeenCalledTimes(1);
    draw({ on: true, done: 3 });
    expect(tokRow().querySelector('.y27-bfx').classList.contains('on')).toBe(true);
    expect(tokRow().querySelector('.y27-bfx').getAttribute('aria-pressed')).toBe('true');
    expect(tokRow().querySelector('.y27-pace').textContent).toBe('이번 주 소진 완료.');
    expect(tokRow().querySelector('.y27-bval').textContent).toBe('3 / 14주');
  });

  it('지난 주를 볼 때는 그 주 문구, 기간 밖의 주는 잠근다', () => {
    draw({ thisWeek: false, start: '2027-03-08', end: '2027-03-14' });
    expect(tokRow().querySelector('.y27-pace').textContent).toBe('그 주 기록 없음.');
    expect(tokRow().querySelector('.y27-bweek').textContent).toBe('3.8–3.14');
    draw({ thisWeek: false, on: true });
    expect(tokRow().querySelector('.y27-pace').textContent).toBe('그 주 소진 완료.');
    const out = draw({ thisWeek: false, open: false, start: '2026-12-07', end: '2026-12-13' });
    expect(tokRow().querySelector('.y27-bfx').disabled).toBe(true);
    expect(tokRow().querySelector('.y27-pace').textContent).toBe('집계 전 주.');
    tokRow().querySelector('.y27-bfx').click();
    expect(out.set).not.toHaveBeenCalled();
  });

  it('판정 표시 클래스를 쓰지 않고, 넘기지 않으면 그리지 않는다', () => {
    draw({ on: true });
    expect(document.querySelectorAll('.sel-o, .sel-x, .done-flag, .full, .min, .miss, .forge-row, .ft').length).toBe(0);
    renderY27Today(normalizeY2027(undefined), '2027-03-15', { add: vi.fn(), patch: vi.fn(), text: vi.fn(), remove: vi.fn(), redraw: vi.fn() });
    expect(tokRow()).toBe(null);
  });
});

describe('운동(매일) 줄', () => {
  beforeEach(mount);
  const fxRow = () => document.querySelector('#y27Brief [data-y27="fx"]');
  function draw(fx, t = '2027-03-15') {
    const y = normalizeY2027(undefined);
    const h = { add: vi.fn(), patch: vi.fn(), text: vi.fn(), remove: vi.fn(), redraw: vi.fn() };
    const full = { done: 3, days: 5, mark: null, isToday: true, set: vi.fn(), openRun: vi.fn(), ...fx };
    const paint = () => renderY27Today(y, t, h, full);
    paint();
    const main = fxRow() && fxRow().querySelector('.y27-bmain');
    if (main && main.getAttribute('aria-expanded') !== 'true') { main.click(); paint(); } // 그날 상태 한마디와 런닝 바로가기는 펼친 줄에 있다
    return full;
  }

  it('세 줄 아래 네 번째 줄: 한 날 수 / 지난 일수, 막대, O', () => {
    draw({});
    expect([...brief().querySelectorAll('.y27-brow')].map(r => r.dataset.y27)).toEqual(['media', 'people', 'posts', 'fx']);
    expect(fxRow().querySelector('.y27-bname').textContent).toBe('운동매일');
    expect(fxRow().querySelector('.y27-bval').textContent).toBe('3 / 5일');
    expect(fxRow().querySelector('.y27-fill').style.width).toBe('60%');
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('오늘 아직. 종류 무관, 몸을 쓰면 O.');
    expect(fxRow().querySelector('.y27-bfx').textContent).toBe('O');
    expect(fxRow().querySelector('.y27-bfx').getAttribute('aria-pressed')).toBe('false');
    expect(brief().querySelectorAll('.y27-bplus').length).toBe(3); // +1은 카운터 셋에만
    expect(brief().textContent).not.toContain('·');
  });

  it('O 한 번으로 그날 기록, 다시 누르면 해제', () => {
    const off = draw({});
    fxRow().querySelector('.y27-bfx').click();
    expect(off.set).toHaveBeenCalledWith(true);
    const on = draw({ mark: 'manual', done: 4 });
    expect(fxRow().querySelector('.y27-bfx').classList.contains('on')).toBe(true);
    expect(fxRow().querySelector('.y27-bfx').getAttribute('aria-pressed')).toBe('true');
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('오늘 운동 완료.');
    fxRow().querySelector('.y27-bfx').click();
    expect(on.set).toHaveBeenCalledWith(null);
  });

  it('운동 슬롯이나 런닝을 기록한 날은 이미 한 것으로 보고 O를 잠근다', () => {
    const slot = draw({ mark: 'slot' });
    expect(fxRow().querySelector('.y27-bfx').disabled).toBe(true);
    expect(fxRow().querySelector('.y27-bfx').textContent).toBe('완료');
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('운동 슬롯 기록으로 인정.');
    fxRow().querySelector('.y27-bfx').click();
    expect(slot.set).not.toHaveBeenCalled();
    expect(fxRow().querySelector('.y27-bgo').textContent).toBe('런닝 기록 →');
    draw({ mark: 'run' });
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('런닝 기록으로 인정.');
    expect(fxRow().querySelector('.y27-bgo')).toBe(null);
  });

  it('런닝 기록 → 은 헬스 탭 런닝 화면으로, 지난 날을 볼 때는 그날 문구', () => {
    const fx = draw({ isToday: false });
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('그날 기록 없음.');
    fxRow().querySelector('.y27-bgo').click();
    expect(fx.openRun).toHaveBeenCalled();
    draw({ isToday: false, mark: 'manual' });
    expect(fxRow().querySelector('.y27-pace').textContent).toBe('그날 운동 완료.');
  });

  it('판정 표시 클래스를 쓰지 않고, 기간 밖에서는 블록과 함께 숨는다', () => {
    draw({ mark: 'manual' });
    expect(document.querySelectorAll('.sel-o, .sel-x, .done-flag, .full, .min, .miss, .forge-row, .ft').length).toBe(0);
    draw({}, '2026-12-15');
    expect(brief().hidden).toBe(true);
    expect(fxRow()).toBe(null);
  });
});

describe('설정의 2027 목표', () => {
  beforeEach(mount);
  function settings(y) {
    const h = { setGoal: vi.fn((k, n) => y27SetGoal(y, k, n)) };
    renderY27Settings(y, h);
    return h;
  }

  it('목표치 세 줄(랩 없음), 유효한 값만 저장', () => {
    const y = normalizeY2027({ goals: { media: 120 } });
    const h = settings(y);
    const rows = [...document.querySelectorAll('#y27GoalRows .goal-row')];
    expect(rows.map(r => r.dataset.y27Goal)).toEqual(['media', 'people', 'posts']);
    const inputs = rows.map(r => r.querySelector('input'));
    expect(inputs.map(i => i.value)).toEqual(['120', '20', '26']);
    inputs[2].value = '30'; inputs[2].dispatchEvent(new Event('change'));
    expect(h.setGoal).toHaveBeenCalledWith('posts', 30);
    expect(y.goals.posts).toBe(30);
    vi.stubGlobal('alert', vi.fn());
    inputs[0].value = '0'; inputs[0].dispatchEvent(new Event('change'));
    expect(alert).toHaveBeenCalled();
    expect(inputs[0].value).toBe('120');
    expect(y.goals.media).toBe(120);
    expect(y.goals).toEqual({ media: 120, people: 20, posts: 30 });
    expect(document.body.textContent).not.toMatch(/랩|신뢰/);
    vi.unstubAllGlobals();
  });
});
