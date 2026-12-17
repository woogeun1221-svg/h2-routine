// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';
import { renderY27Trends } from '../src/views/y2027Trends.js';
import { normalizeY2027 } from '../src/y2027.js';

/* index.html 추이 화면의 2027 누적 자리(#y27Trends)와 같은 id 골격. */
const base = (y2027, days = {}) => ({ startDate: '2026-07-01', days, y2027: normalizeY2027(y2027) });
const root = () => document.getElementById('y27Trends');
const block = key => root().querySelector(`[data-y27t="${key}"]`);
const press = (node, x, y = 0.5) => {
  node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 70 });
  node.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300 * x, clientY: 70 * y, bubbles: true }));
};

describe('추이 화면의 2027 누적', () => {
  beforeEach(() => { document.body.innerHTML = '<section id="y27Trends" hidden></section>'; });

  it('시작 전에는 숨기고, 시작하면 다섯 칸(카운터 셋, 클로드 토큰, 운동)을 오늘 화면과 같은 순서로 그린다', () => {
    renderY27Trends(base(), '2026-12-15');
    expect(root().hidden).toBe(true);
    expect(root().children.length).toBe(0);
    renderY27Trends(base(), '2027-03-15');
    expect(root().hidden).toBe(false);
    expect([...root().querySelectorAll('.y27t-block')].map(b => b.dataset.y27t)).toEqual(['media', 'people', 'posts', 'tok', 'fx']);
    expect(root().querySelector('.strip-title').textContent).toBe('2027 누적');
    expect(root().querySelector('.strip-head .legend').textContent).toBe('90일째 / 381일');
    expect(root().textContent).not.toContain('·');
  });

  it('카운터: 누적 선과 기대치 점선, 끝 점, 숫자와 오늘 한 줄', () => {
    const y = { goals: { media: 120 }, log: { media: [{ id: 'a', d: '2026-12-18' }, { id: 'b', d: '2027-02-01' }, { id: 'c', d: '2027-03-15' }] } };
    renderY27Trends(base(y), '2027-03-15');
    const b = block('media');
    expect(b.querySelector('.y27t-val').textContent).toBe('3 / 120개');
    expect(b.querySelectorAll('.y27t-line, .y27t-expected, .y27t-dot, .y27t-base').length).toBe(4);
    expect(b.querySelector('.y27t-line').getAttribute('d')).toMatch(/^M0 /);
    expect((b.querySelector('.y27t-line').getAttribute('d').match(/V/g) || []).length).toBe(3); // 세 번 오른다
    expect(b.querySelector('.y27t-svg').getAttribute('aria-label')).toBe('독서, 영화 누적 3개, 오늘까지 기대치 28개, 목표 120개');
    expect([...b.querySelectorAll('.y27t-axis span')].map(n => n.textContent)).toEqual(['12.16', '12.31 목표 120개']);
    expect(b.querySelector('.y27t-cap').textContent).toBe('오늘 누적 3개, 기대치 28개, 기대치보다 25개 뒤');
  });

  it('카운터 그림을 누르면 그날 값이 아래 한 줄에 나오고, 오늘 뒤를 눌러도 오늘 값', () => {
    const y = { log: { people: [{ id: 'a', d: '2026-12-18' }, { id: 'b', d: '2027-02-01' }] } };
    renderY27Trends(base(y), '2027-03-15');
    const b = block('people'), plot = b.querySelector('.y27t-plot');
    press(plot, 0); // 시작일
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.16 누적 0명, 기대치 0명');
    expect(b.querySelector('.y27t-cross').style.display).toBe('');
    press(plot, 10 / 380); // 열흘 뒤 = 12.26
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.26 누적 1명, 기대치 1명');
    press(plot, 1);
    expect(b.querySelector('.y27t-cap').textContent).toBe('오늘 누적 2명, 기대치 5명, 기대치보다 3명 뒤');
  });

  it('클로드 토큰: 55칸, 다 쓴 주와 비운 주와 남은 주, 누르면 그 주', () => {
    renderY27Trends(base({ tok: ['2026-12-14', '2027-03-08'] }), '2027-03-15');
    const b = block('tok'), cells = [...b.querySelectorAll('.y27t-week')];
    expect(cells.length).toBe(55);
    expect(b.querySelector('.y27t-val').textContent).toBe('2 / 14주');
    expect(cells.slice(0, 2).map(c => c.className)).toEqual(['y27t-week done', 'y27t-week miss']);
    expect(cells.slice(12, 15).map(c => c.className)).toEqual(['y27t-week done', 'y27t-week open', 'y27t-week future']);
    expect(b.querySelector('.y27t-cap').textContent).toBe('이번 주 3.15–3.21 아직');
    const rowEl = b.querySelector('.y27t-weeks');
    press(rowEl, 0.5 / 55);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.14–12.20 소진');
    press(rowEl, 1.5 / 55);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.21–12.27 비움');
    expect(cells[1].classList.contains('pick')).toBe(true);
    press(rowEl, 0.999);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.27–1.2 남은 주');
    expect([...b.querySelectorAll('.y27t-legend span')].map(n => n.textContent)).toEqual(['다 쓴 주', '비운 주', '남은 주']);
  });

  it('운동: 381칸, 운동 슬롯과 런닝과 O를 한 날로, 누르면 그날', () => {
    const days = { '2026-12-16': { e: 'am' }, '2026-12-17': { runs: [{ km: 5, min: 30 }] }, '2026-12-18': { fx: true } };
    renderY27Trends(base(undefined, days), '2026-12-20');
    const b = block('fx'), rects = [...b.querySelectorAll('.y27t-day')];
    expect(rects.length).toBe(381);
    expect(b.querySelector('.y27t-val').textContent).toBe('3 / 5일');
    expect(rects.slice(0, 6).map(r => r.getAttribute('class'))).toEqual(
      ['y27t-day done', 'y27t-day done', 'y27t-day done', 'y27t-day miss', 'y27t-day open', 'y27t-day future']);
    expect(rects[0].getAttribute('data-day')).toBe('2026-12-16');
    expect([rects[0].getAttribute('x'), rects[0].getAttribute('y')]).toEqual(['0', '12']); // 첫 주의 수요일 줄
    expect(b.querySelector('.y27t-cap').textContent).toBe('오늘 12.20 일 아직');
    const plot = b.querySelector('.y27t-plot');
    press(plot, 0.5 / 55, 2.5 / 7);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.16 수 운동 슬롯');
    press(plot, 0.5 / 55, 3.5 / 7);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.17 목 런닝');
    press(plot, 0.5 / 55, 4.5 / 7);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.18 금 운동 O');
    press(plot, 0.5 / 55, 5.5 / 7);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.19 토 기록 없음');
    press(plot, 0.5 / 55, 0.5 / 7); // 기간 밖 자리(12.14 월): 그대로 둔다
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.19 토 기록 없음');
    press(plot, 1.5 / 55, 0.5 / 7);
    expect(b.querySelector('.y27t-cap').textContent).toBe('12.21 월 남은 날');
    const months = [...b.querySelectorAll('.y27t-months span')].map(n => n.textContent);
    expect(months).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']); // 시작 달(12)은 1월과 붙어서 뺀다
  });

  it('정상, 최소, 미달 표시 클래스를 쓰지 않고, 마감 뒤에는 마지막 값에서 멈춘다', () => {
    renderY27Trends(base({ log: { posts: [{ id: 'a', d: '2027-06-01' }] }, tok: ['2027-06-07'] }), '2028-02-01');
    expect(document.querySelectorAll('.full, .min, .miss:not(.y27t-week):not(.y27t-day):not(.y27t-sw), .sel-o, .ft, .forge-row').length).toBe(0);
    expect(root().querySelector('.strip-head .legend').textContent).toBe('2027 마감');
    expect(block('posts').querySelector('.y27t-val').textContent).toBe('1 / 26편');
    expect(block('tok').querySelector('.y27t-val').textContent).toBe('1 / 55주');
    expect(block('fx').querySelector('.y27t-val').textContent).toBe('0 / 381일');
    expect(block('fx').querySelectorAll('.y27t-day.future').length).toBe(0);
  });
});
