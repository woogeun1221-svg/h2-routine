// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderY27Today, resetY27Ui, closeY27Edit } from '../src/views/y2027.js';
import { renderY27Settings, resetY27SettingsUi } from '../src/views/y2027Settings.js';
import { normalizeY2027, y27Add, y27Patch, y27Remove, y27SetGoal, y27TrustAdd, y27TrustRename, y27TrustRemove } from '../src/y2027.js';

/* index.html 오늘 화면의 2027 자리(#y27Brief, #y27More)와 설정의 2027 묶음과 같은 id 골격. 핸들러는 main.js 와 같은 규칙(add, text는 다시 그리지 않음). */
function mount() {
  document.body.innerHTML = `
    <section id="y27Brief" hidden></section>
    <details id="y27More" hidden><summary></summary><div id="y27Rap"></div><div id="y27Trust"></div></details>
    <div id="y27GoalRows"></div><div id="y27TrustRows"></div>`;
  resetY27Ui(); resetY27SettingsUi();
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
const rap = () => document.querySelector('#y27Rap [data-y27="rap"]');
const text = (key, sel) => row(key).querySelector(sel).textContent;

describe('오늘 화면의 2027', () => {
  beforeEach(mount);

  it('맨 위 블록에 세 줄(독서와 영화, 새로운 사람, 글), 접는 칸에 랩 카드와 신뢰 명단', () => {
    app(normalizeY2027(undefined), '2027-03-15');
    expect(brief().hidden).toBe(false);
    expect(document.getElementById('y27More').hidden).toBe(false);
    expect([...brief().querySelectorAll('.y27-brow')].map(r => r.dataset.y27)).toEqual(['media', 'people', 'posts']);
    expect([...brief().querySelectorAll('.y27-bname')].map(n => n.textContent)).toEqual(['독서, 영화', '새로운 사람', '글결과물 공유']);
    expect(text('media', '.y27-bval')).toBe('0 / 100개');
    expect(text('people', '.y27-bval')).toBe('0 / 20명');
    expect(text('posts', '.y27-bval')).toBe('0 / 26편');
    expect(brief().querySelectorAll('.y27-bplus').length).toBe(3);
    expect(brief().querySelectorAll('.y27-bar').length).toBe(3);
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('90일째 / 381일');
    expect(rap().querySelector('.y27-val').textContent).toBe('0 / 4벌스');
    expect(document.querySelectorAll('#y27Trust .y27-trow').length).toBe(8);
    expect(document.body.textContent).not.toContain('·');
  });

  it('지금(2026-12-16)부터 시작: 첫날부터 +1과 속도가 보이고, 그 전과 2027이 끝난 뒤에는 숨는다', () => {
    const y = normalizeY2027(undefined);
    app(y, '2026-12-16');
    expect(brief().hidden).toBe(false);
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('1일째 / 381일');
    expect(text('media', '.y27-pace')).toBe('지금 속도면 연말 0개, 기대치와 같음');
    row('media').querySelector('.y27-bplus').click();
    expect(y.log.media[0].d).toBe('2026-12-16');
    expect(text('media', '.y27-bval')).toBe('1 / 100개'); // 2026년 12월 기록도 센다
    for (const t of ['2026-12-15', '2028-01-01']) {
      app(y, t);
      expect(brief().hidden).toBe(true);
      expect(brief().children.length).toBe(0);
      expect(document.getElementById('y27More').hidden).toBe(true);
    }
  });

  it('2026-12-20과 2027-03-15의 속도 한 줄과 막대', () => {
    const y = normalizeY2027({ log: { media: [{ id: 'd', d: '2026-12-18' }] } });
    app(y, '2026-12-20');
    expect(brief().querySelector('.y27-brief-note').textContent).toBe('5일째 / 381일');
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

  it('기록 n을 누르면 그 줄 아래 목록, 날짜 수정과 개별 삭제', () => {
    const y = normalizeY2027({ log: { media: [
      { id: 'a', d: '2027-01-05', title: '원칙', kind: 'book' }, { id: 'b', d: '2027-02-01', kind: 'film' },
      { id: 'c', d: '2026-12-20', title: '12월 책' }, { id: 'd', d: '2026-12-01', title: '시작 전 책' }
    ] } });
    app(y, '2027-03-15');
    expect(row('media').querySelector('.y27-list')).toBe(null);
    expect(text('media', '.y27-btoggle')).toBe('기록 4 보기');
    row('media').querySelector('.y27-btoggle').click();
    expect(text('media', '.y27-btoggle')).toBe('기록 4 접기');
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

  it('랩 카드: +1, 분기 네 칸은 기록이 있는 분기만 채움', () => {
    const y = normalizeY2027({ log: { rap: [{ id: 'a', d: '2027-02-14' }, { id: 'b', d: '2027-08-01' }] } });
    app(y, '2027-09-01');
    const cells = () => [...rap().querySelectorAll('.y27-q')];
    expect(cells().map(c => c.textContent)).toEqual(['1Q', '2Q', '3Q', '4Q']);
    expect(cells().map(c => c.classList.contains('on'))).toEqual([true, false, true, false]);
    expect(brief().querySelector('.y27-quarters')).toBe(null);
    rap().querySelector('.y27-plus').click();
    expect(y.log.rap.length).toBe(3);
    expect(rap().querySelector('.y27-val').textContent).toBe('3 / 4벌스');
    expect(rap().querySelector('.y27-edit')).not.toBe(null);
  });

  it('신뢰 명단: 오래된 순, 오늘 기록 한 번, 다시 누르면 겹쳐 쌓이지 않고 메모 칸', () => {
    const y = normalizeY2027(undefined);
    y.trust[0].log.push({ id: 'l1', d: '2027-03-02', memo: 'NAND 글' });
    app(y, '2027-03-15');
    const rows = () => [...document.querySelectorAll('#y27Trust .y27-trow')];
    expect(rows().length).toBe(8);
    expect(rows()[0].querySelector('.y27-tname').textContent).toBe('완선');
    expect(rows()[0].querySelector('.y27-tlast').textContent).toBe('마지막으로 건넨 날 없음');
    expect(rows()[7].querySelector('.y27-tname').textContent).toBe('재현');
    expect(rows()[7].querySelector('.y27-tlast').textContent).toBe('마지막으로 건넨 날 3.2, 13일 지남');
    expect(document.getElementById('y27Trust').textContent).not.toMatch(/%|목표/);

    rows()[0].querySelector('.y27-tbtn').click();
    expect(y.trust[1].log).toEqual([{ id: y.trust[1].log[0].id, d: '2027-03-15' }]);
    const done = document.querySelector('#y27Trust [data-person="p2"]');
    expect(rows()[7]).toBe(done); // 방금 건넨 사람은 맨 아래로
    expect(done.querySelector('.y27-tlast').textContent).toBe('마지막으로 건넨 날 3.15, 오늘');
    expect(done.querySelector('.y27-tbtn').textContent).toBe('오늘 기록됨');
    const memo = done.querySelector('.y27-edit .y27-input');
    memo.value = '하이닉스 메모'; memo.dispatchEvent(new Event('input'));
    expect(y.trust[1].log[0].memo).toBe('하이닉스 메모');
    document.querySelector('#y27Trust [data-person="p2"] .y27-tbtn').click();
    expect(y.trust[1].log.length).toBe(1);

    document.querySelector('#y27Trust [data-person="p1"] .y27-tmain').click();
    const item = document.querySelector('#y27Trust [data-person="p1"] .y27-item');
    expect(item.textContent).toBe('3.2NAND 글');
    item.click();
    document.querySelector('#y27Trust [data-person="p1"] .y27-del').click();
    expect(y.trust[0].log).toEqual([]);
  });

  it('정상, 최소, 미달 표시 클래스를 쓰지 않는다', () => {
    const y = normalizeY2027({ log: { posts: [{ id: 'a', d: '2027-01-01', kind: 'inv' }], rap: [{ id: 'r', d: '2027-01-02' }] } });
    app(y, '2027-03-15');
    row('posts').querySelector('.y27-btoggle').click();
    expect(document.querySelectorAll('.sel-o, .sel-x, .done-flag, .full, .min, .miss, .bar-fill, .danger, .forge-row').length).toBe(0);
  });
});

describe('설정의 2027 묶음', () => {
  beforeEach(mount);
  function settings(y) {
    const h = {
      setGoal: vi.fn((k, n) => y27SetGoal(y, k, n)), trustRename: vi.fn((id, n) => y27TrustRename(y, id, n)),
      trustAdd: vi.fn(n => { y27TrustAdd(y, n); h.redraw(); }), trustRemove: vi.fn(id => { y27TrustRemove(y, id); h.redraw(); }),
      redraw: () => renderY27Settings(y, h)
    };
    h.redraw();
    return h;
  }

  it('목표치 네 줄, 유효한 값만 저장', () => {
    const y = normalizeY2027({ goals: { media: 120 } });
    const h = settings(y);
    const inputs = [...document.querySelectorAll('#y27GoalRows input')];
    expect(inputs.map(i => i.value)).toEqual(['120', '20', '26', '4']);
    inputs[3].value = '8'; inputs[3].dispatchEvent(new Event('change'));
    expect(h.setGoal).toHaveBeenCalledWith('rap', 8);
    expect(y.goals.rap).toBe(8);
    vi.stubGlobal('alert', vi.fn());
    inputs[0].value = '0'; inputs[0].dispatchEvent(new Event('change'));
    expect(alert).toHaveBeenCalled();
    expect(inputs[0].value).toBe('120');
    expect(y.goals.media).toBe(120);
    vi.unstubAllGlobals();
  });

  it('명단 추가, 이름 수정, 두 번 눌러 삭제', () => {
    const y = normalizeY2027(undefined);
    y.trust[0].log.push({ id: 'l1', d: '2027-03-02' });
    settings(y);
    const rows = () => [...document.querySelectorAll('#y27TrustRows [data-person]')];
    expect(rows().length).toBe(8);
    const name = rows()[1].querySelector('input');
    name.value = '완선이'; name.dispatchEvent(new Event('change'));
    expect(y.trust[1].name).toBe('완선이');
    name.value = '  '; name.dispatchEvent(new Event('change'));
    expect(y.trust[1].name).toBe('완선이');

    const add = document.querySelector('#y27TrustRows .y27-set-add');
    add.querySelector('input').value = '새 사람';
    add.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(y.trust.map(p => p.name).slice(-1)).toEqual(['새 사람']);
    expect(rows().length).toBe(9);

    rows()[0].querySelector('.y27-set-del').click();
    expect(y.trust.length).toBe(9); // 한 번으로는 안 지워진다
    expect(rows()[0].querySelector('.y27-set-yes').textContent).toBe('기록 1건도 삭제');
    rows()[0].querySelector('.y27-set-yes').click();
    expect(y.trust.map(p => p.name)).not.toContain('재현');
    expect(rows().length).toBe(8);
  });
});
