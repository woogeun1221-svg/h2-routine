import { describe, it, expect } from 'vitest';
import {
  Y27, Y27_TODAY, Y27_COUNTERS, normalizeY2027, ensureY2027, mergeY2027, y27Count, y27Pace, y27PaceText,
  y27GapText, y27PostInfo, y27Sorted, y27Add, y27Patch, y27Remove, y27Find, y27SetGoal, y27FxCount,
  y27TokCount, y27TokOn, y27TokInRange, y27TokToggle, y27Cumulative, y27TokWeeks, y27FxDays, y27HasRetired, Y27_CREED
} from '../src/y2027.js';
import { statusOf, streak, monthFullRate, daysBetween } from '../src/logic.js';
import { validateState, importText, exportText, mergeStates, freshState } from '../src/storage.js';

const FULL = { p: 100, s: 100, t: 20, r: 20, w: null, c: 'o', e: 'am' };
const routine = () => ({
  v: 2, startDate: '2027-03-01', investmentReviewStart: '2027-03-01', rrSnapshotStart: '2027-03-01', rrSnapshotEnd: '2027-03-01',
  pullupStart: '2027-03-01', squatEnd: '2027-03-01', postureStart: '2027-03-01', exerciseSlotStart: '2027-03-01',
  days: { '2027-03-11': { ...FULL }, '2027-03-12': { ...FULL, i: true }, '2027-03-13': { p: 30, t: 5, r: 5, w: null, c: 'o' },
    '2027-03-14': { p: 0, t: 0, r: 0, w: 'x' }, '2027-03-15': { ...FULL } }
});

describe('normalizeY2027 — 고쳐 읽기', () => {
  it('키가 없으면 빈 기록과 기본 목표', () => {
    const y = normalizeY2027(undefined);
    expect(y).toEqual({ goals: { media: 100, people: 20, posts: 26 }, log: { media: [], people: [], posts: [] }, tok: [] });
    expect(Y27_COUNTERS.map(c => c.key)).toEqual(['media', 'people', 'posts']);
  });

  it('틀린 모양은 던지지 않고 버리거나 기본값으로 채운다', () => {
    for (const bad of [null, 3, 'x', [], { goals: 'no', log: [], trust: 'no' }]) {
      expect(normalizeY2027(bad).goals.media).toBe(100);
    }
    const y = normalizeY2027({
      goals: { media: 50, people: -1, posts: 2.5 },
      log: { media: [{ id: 'a', d: '2027-02-30' }, { id: 'b', d: '2027-02-28', title: '  책  ', kind: 'nope' }, 'x', null,
        { id: 'b', d: '2027-03-01' }, { d: '2027-03-02', kind: 'film', vis: 'ext' }], posts: 'oops' }
    });
    expect(y.goals).toEqual({ media: 50, people: 20, posts: 26 });
    expect(y.log.media).toEqual([{ id: 'b', d: '2027-02-28', title: '책' }, { id: 'media:5', d: '2027-03-02', kind: 'film' }]);
    expect(y.log.posts).toEqual([]);
  });

  it('랩과 신뢰 명단(2026-12-17에 지움)은 저장돼 있어도 읽지 않는다. 다른 기록은 그대로', () => {
    const stored = { goals: { media: 120, rap: 6 }, tok: ['2026-12-14'],
      log: { media: [{ id: 'm1', d: '2026-12-16', title: '원칙' }], rap: [{ id: 'r1', d: '2026-12-16', title: '1벌스' }] },
      trust: [{ id: 'p1', name: '사람 하나', log: [{ id: 'l1', d: '2026-12-16', memo: 'NAND 글' }] }, { id: 'p2', name: '사람 둘', log: [] }] };
    const y = normalizeY2027(stored);
    expect(y).toEqual({ goals: { media: 120, people: 20, posts: 26 }, log: { media: [{ id: 'm1', d: '2026-12-16', title: '원칙' }], people: [], posts: [] }, tok: ['2026-12-14'] });
    expect(JSON.stringify(y)).not.toMatch(/rap|trust|벌스|사람 하나|NAND/);
  });

  it('지운 항목이 저장된 값에 남아 있는지 알아낸다(남아 있으면 앱이 시작할 때 바로 다시 저장해 지운다)', () => {
    expect(y27HasRetired({ trust: [] })).toBe(true); // 앞 버전은 빈 명단도 저장했다
    expect(y27HasRetired({ log: { rap: [] } })).toBe(true);
    expect(y27HasRetired({ goals: { rap: 4 } })).toBe(true);
    for (const clean of [undefined, null, 'x', [], {}, normalizeY2027(undefined), { goals: { media: 100 }, log: { media: [] }, tok: [] }]) {
      expect(y27HasRetired(clean)).toBe(false);
    }
    const state = routine();
    state.y2027 = { log: { rap: [{ id: 'r1', d: '2026-12-16' }] }, trust: [{ id: 'p1', name: '사람 하나', log: [] }] };
    expect(y27HasRetired(ensureY2027(state))).toBe(false); // 고쳐 읽은 뒤에는 없다
    expect(exportText(state)).not.toMatch(/rap|trust|사람 하나/);
  });
});

describe('집계와 속도', () => {
  it('시작일(2026-12-16)부터 2027-12-31 날짜의 기록만 센다', () => {
    expect([Y27.start, Y27.end, Y27.days]).toEqual(['2026-12-16', '2027-12-31', daysBetween('2026-12-16', '2027-12-31') + 1]);
    expect(Y27.days).toBe(381);
    const y = normalizeY2027({ log: { media: [
      { id: '1', d: '2026-12-15' }, { id: '2', d: '2026-12-16' }, { id: '3', d: '2027-12-31' }, { id: '4', d: '2028-01-01' }
    ] } });
    expect(y27Count(y, 'media')).toBe(2);
    expect(y.log.media.length).toBe(4);
  });

  it('시작일 전: 속도 대신 시작까지 D-n', () => {
    expect(y27Pace(0, 100, '2026-12-10')).toEqual({ phase: 'before', dday: 6 });
    expect(y27PaceText(0, 100, '개', '2026-12-10')).toBe('시작까지 D-6');
    expect(y27PaceText(3, 4, '벌스', '2026-12-15')).toBe('시작까지 D-1');
  });

  it('2026-12-20은 5일째, 2027-03-15는 90일째. 기대치와 연말 예상은 381일 기준 정수 반올림', () => {
    expect(y27Pace(1, 100, '2026-12-20')).toEqual({ phase: 'run', elapsed: 5, expected: 1, projected: 76, diff: 0 });
    expect(y27PaceText(1, 100, '개', '2026-12-20')).toBe('지금 속도면 연말 76개, 기대치와 같음');
    expect(y27Pace(12, 100, '2027-03-15')).toEqual({ phase: 'run', elapsed: 90, expected: 24, projected: 51, diff: -12 });
    expect(y27PaceText(12, 100, '개', '2027-03-15')).toBe('지금 속도면 연말 51개, 기대치보다 12개 뒤');
    expect(y27PaceText(7, 20, '명', '2027-03-15')).toBe('지금 속도면 연말 30명, 기대치보다 2명 앞');
    expect(y27PaceText(6, 26, '편', '2027-03-15')).toBe('지금 속도면 연말 25편, 기대치와 같음');
    expect(y27PaceText(0, 4, '벌스', '2027-03-15')).toBe('지금 속도면 연말 0벌스, 기대치보다 1벌스 뒤');
  });

  it('기대치와의 차이 한마디', () => {
    expect([y27GapText(-8, '개'), y27GapText(3, '명'), y27GapText(0, '편')]).toEqual(['기대치보다 8개 뒤', '기대치보다 3명 앞', '기대치와 같음']);
  });

  it('첫날과 마지막 날, 해가 지난 뒤', () => {
    expect(y27Pace(1, 100, '2026-12-16')).toMatchObject({ elapsed: 1, expected: 0, projected: 381 });
    expect(y27Pace(72, 100, '2027-12-31')).toMatchObject({ elapsed: 381, expected: 100, projected: 72, diff: -28 });
    expect(y27PaceText(72, 100, '개', '2028-01-02')).toBe('2027 마감, 최종 72개');
  });

  it('화면에 나오는 카운터는 독서와 영화, 새로운 사람, 글 셋', () => {
    expect(Y27_TODAY).toEqual(['media', 'people', 'posts']);
  });

  it('블록 맨 아래 목표 문장은 사용자가 준 글 그대로', () => {
    expect(Y27_CREED.lead + ' ' + Y27_CREED.body).toBe('폴라라이즈. 뾰족함을 목표로, 볼록한 베팅을 고르자. 극단적인 N과 S를 바탕으로 좋은 수익률 및 주변 지인들로부터의 신뢰를.');
  });

  it('문구에 가운뎃점이 없다', () => {
    for (const t of ['2026-12-20', '2027-03-15', '2028-01-01']) expect(y27PaceText(3, 100, '개', t)).not.toContain('·');
    expect(Y27_COUNTERS.map(c => c.name).join('')).not.toContain('·');
  });
});

describe('글', () => {
  it('마지막 공유 뒤 지난 일수, 14일을 넘어야 강조, 다음 차례는 마지막 글 종류의 반대', () => {
    const y = normalizeY2027({ log: { posts: [
      { id: 'a', d: '2027-02-20', kind: 'misc' }, { id: 'b', d: '2027-03-01', kind: 'inv' }, { id: 'c', d: '2027-04-01', kind: 'misc' }
    ] } });
    expect(y27PostInfo(y, '2027-03-15')).toMatchObject({ days: 14, late: false, next: '잡상' });
    expect(y27PostInfo(y, '2027-03-16')).toMatchObject({ days: 15, late: true, next: '잡상' });
    expect(y27PostInfo(y, '2027-04-01')).toMatchObject({ days: 0, late: false, next: '투자 글' });
    expect(y27PostInfo(y, '2027-02-01')).toBe(null);
    expect(y27PostInfo(normalizeY2027({ log: { posts: [{ id: 'a', d: '2027-03-01' }] } }), '2027-03-02').next).toBe(null);
  });
});

describe('클로드 토큰(매주 소진)', () => {
  it('주는 월요일부터 일요일. 켜면 그 주 월요일 날짜가 남고, 다시 누르면 지워진다', () => {
    const y = normalizeY2027(undefined);
    expect(y.tok).toEqual([]);
    expect(y27TokToggle(y, '2026-12-17')).toBe(true);   // 목요일 → 12.14 주
    expect(y.tok).toEqual(['2026-12-14']);
    expect([y27TokOn(y, '2026-12-14'), y27TokOn(y, '2026-12-20'), y27TokOn(y, '2026-12-21')]).toEqual([true, true, false]);
    expect(y27TokToggle(y, '2027-01-03')).toBe(true);   // 일요일 → 12.28 주
    expect(y27TokToggle(y, '2026-12-23')).toBe(true);
    expect(y.tok).toEqual(['2026-12-14', '2026-12-21', '2026-12-28']); // 늘 오름차순
    expect(y27TokToggle(y, '2026-12-20')).toBe(false);
    expect(y.tok).toEqual(['2026-12-21', '2026-12-28']);
  });

  it('다 쓴 주 수 / 지난 주 수: 첫 주는 시작일이 속한 주, 모두 55주', () => {
    const y = normalizeY2027({ tok: ['2026-12-14', '2026-12-28', '2027-03-15'] });
    expect(y27TokCount(y, '2026-12-16')).toEqual({ done: 1, weeks: 1 });
    expect(y27TokCount(y, '2026-12-20')).toEqual({ done: 1, weeks: 1 });
    expect(y27TokCount(y, '2026-12-21')).toEqual({ done: 1, weeks: 2 });
    expect(y27TokCount(y, '2027-01-03')).toEqual({ done: 2, weeks: 3 });
    expect(y27TokCount(y, '2027-03-14')).toEqual({ done: 2, weeks: 13 }); // 오늘 뒤 주는 세지 않는다
    expect(y27TokCount(y, '2027-03-15')).toEqual({ done: 3, weeks: 14 });
    expect(y27TokCount(y, '2027-12-31')).toEqual({ done: 3, weeks: 55 });
    expect(y27TokCount(y, '2028-02-01')).toEqual({ done: 3, weeks: 55 });
    expect(y27TokCount(y, '2026-12-10')).toEqual({ done: 0, weeks: 0 });
  });

  it('기간 밖의 주는 받지 않는다', () => {
    const y = normalizeY2027(undefined);
    expect([y27TokInRange('2026-12-13'), y27TokInRange('2026-12-14'), y27TokInRange('2028-01-02'), y27TokInRange('2028-01-03')]).toEqual([false, true, true, false]);
    expect(y27TokToggle(y, '2026-12-13')).toBe(null);
    expect(y27TokToggle(y, '2028-01-03')).toBe(null);
    expect(y27TokToggle(y, 'nope')).toBe(null);
    expect(y.tok).toEqual([]);
  });

  it('고쳐 읽기: 틀린 값은 버리고, 월요일로 맞추고, 겹침 없이 오름차순', () => {
    expect(normalizeY2027({ tok: ['2027-01-06', '2026-12-14', '2026-12-16', 'x', 3, null, '2027-02-30'] }).tok).toEqual(['2026-12-14', '2027-01-04']);
    for (const bad of [undefined, null, 'x', {}, 5]) expect(normalizeY2027({ tok: bad }).tok).toEqual([]);
  });

  it('내보내기와 가져오기: 주 기록도 실리고 합쳐진다(같은 파일을 두 번 가져와도 겹치지 않는다)', () => {
    const mine = routine(); ensureY2027(mine).tok = ['2026-12-14', '2027-01-04'];
    const text = exportText(mine);
    expect(JSON.parse(text).y2027.tok).toEqual(['2026-12-14', '2027-01-04']);
    const fresh = freshState('2027-03-16'); ensureY2027(fresh);
    expect(mergeStates(fresh, importText(text, '2027-03-16')).state.y2027.tok).toEqual(['2026-12-14', '2027-01-04']);
    const other = routine(); ensureY2027(other).tok = ['2026-12-21', '2027-01-04'];
    const once = mergeStates(other, importText(text, '2027-03-16')).state;
    expect(once.y2027.tok).toEqual(['2026-12-14', '2026-12-21', '2027-01-04']);
    expect(mergeStates(once, importText(text, '2027-03-16')).state.y2027.tok).toEqual(once.y2027.tok);
    const old = importText(JSON.stringify({ startDate: '2026-06-29', days: {} }), '2027-03-16'); // tok 없는 예전 파일
    expect(mergeStates(other, old).state.y2027.tok).toEqual(['2026-12-21', '2027-01-04']);
    expect(mergeY2027(other.y2027, { log: {} }).tok).toEqual(['2026-12-21', '2027-01-04']);
  });

  it('주 기록은 하루 상태, 스트릭, 이달 정상률, days를 바꾸지 않는다', () => {
    const state = routine(), t = '2027-03-16';
    const snap = () => JSON.stringify([state.days, Object.keys(state.days).map(d => statusOf(state, d)), streak(state, t), monthFullRate(state, t)]);
    const before = snap();
    const y = ensureY2027(state);
    y27TokToggle(y, '2027-03-15'); y27TokToggle(y, '2027-03-08');
    expect(snap()).toBe(before);
    expect(validateState(state)).toBe(null);
  });
});

describe('운동(매일)', () => {
  const st = days => ({ ...routine(), days });
  it('시작일(2026-12-16)부터 오늘까지: 운동 슬롯, 런닝, 손으로 누른 O 어느 것이든 한 날', () => {
    const state = st({
      '2026-12-15': { fx: true },                                   // 시작 전: 세지 않는다
      '2026-12-16': { fx: true }, '2026-12-17': { e: 'am' },
      '2026-12-18': { runs: [{ km: 5, min: 30 }] }, '2026-12-19': { p: 100 }, '2026-12-21': { fx: true } // 오늘 뒤: 세지 않는다
    });
    expect(y27FxCount(state, '2026-12-20')).toEqual({ done: 3, days: 5 });
    expect(y27FxCount(state, '2026-12-16')).toEqual({ done: 1, days: 1 });
    expect(y27FxCount(st({}), '2027-03-15')).toEqual({ done: 0, days: 90 });
  });

  it('시작 전에는 0일, 마감 뒤에는 381일에서 멈춘다', () => {
    const state = st({ '2026-12-10': { fx: true }, '2027-12-31': { fx: true }, '2028-01-01': { fx: true } });
    expect(y27FxCount(state, '2026-12-10')).toEqual({ done: 0, days: 0 });
    expect(y27FxCount(state, '2028-01-05')).toEqual({ done: 1, days: 381 });
  });

  it('운동 O는 하루 상태, 스트릭, 이달 정상률을 바꾸지 않는다', () => {
    const state = routine(), t = '2027-03-16';
    const snap = () => JSON.stringify([Object.keys(state.days).map(d => statusOf(state, d)), streak(state, t), monthFullRate(state, t)]);
    const before = snap();
    state.days['2027-03-13'].fx = true; state.days['2027-03-14'].fx = true;
    expect(snap()).toBe(before);
    expect(validateState(state)).toBe(null);
  });
});

describe('추이 화면의 2027 누적 계산', () => {
  it('날짜별 누적: 시작일이 0번째, 오늘까지만, 끝값은 집계 수와 같다', () => {
    const y = normalizeY2027({ log: { media: [
      { id: 'a', d: '2026-12-16' }, { id: 'b', d: '2026-12-18' }, { id: 'c', d: '2026-12-18' },
      { id: 'x', d: '2026-12-10' },  // 시작 전: 안 센다
      { id: 'f', d: '2026-12-25' }   // 오늘 뒤 날짜로 적힌 기록: 마지막 칸에 넣어 집계 수와 맞춘다
    ] } });
    expect(y27Cumulative(y, 'media', '2026-12-20')).toEqual([1, 1, 3, 3, 4]);
    expect(y27Cumulative(y, 'media', '2026-12-20').slice(-1)[0]).toBe(y27Count(y, 'media'));
    expect(y27Cumulative(y, 'media', '2026-12-16')).toEqual([4]);
    expect(y27Cumulative(y, 'people', '2026-12-18')).toEqual([0, 0, 0]);
    expect(y27Cumulative(y, 'media', '2026-12-15')).toEqual([]);
    const end = y27Cumulative(y, 'media', '2028-03-01');
    expect([end.length, end[380], end[9]]).toEqual([381, 4, 4]);
  });

  it('클로드 토큰 주별 칸: 55주, 다 쓴 주, 비운 주, 이번 주, 남은 주', () => {
    const y = normalizeY2027({ tok: ['2026-12-14', '2026-12-28'] });
    const weeks = y27TokWeeks(y, '2027-01-06'); // 1.4 주
    expect(weeks.length).toBe(55);
    expect(weeks.slice(0, 5).map(w => [w.start, w.end, w.state])).toEqual([
      ['2026-12-14', '2026-12-20', 'done'], ['2026-12-21', '2026-12-27', 'miss'], ['2026-12-28', '2027-01-03', 'done'],
      ['2027-01-04', '2027-01-10', 'open'], ['2027-01-11', '2027-01-17', 'future']
    ]);
    expect(weeks[54]).toEqual({ start: '2027-12-27', end: '2028-01-02', state: 'future' });
    expect(weeks.filter(w => w.state === 'done').length).toBe(y27TokCount(y, '2027-01-06').done);
    expect(y27TokWeeks(y, '2028-02-01').filter(w => w.state === 'miss').length).toBe(53);
    expect(y27TokWeeks(normalizeY2027(undefined), '2026-12-10').every(w => w.state === 'future')).toBe(true);
  });

  it('운동 날짜별 칸: 381일, 한 날, 안 한 날, 오늘, 남은 날', () => {
    const state = { ...routine(), days: {
      '2026-12-16': { e: 'am' }, '2026-12-17': { runs: [{ km: 5, min: 30 }] }, '2026-12-18': { fx: true }, '2026-12-19': { p: 100 },
      '2026-12-22': { fx: true } // 오늘 뒤: 아직 남은 날
    } };
    const days = y27FxDays(state, '2026-12-20');
    expect(days.length).toBe(381);
    expect(days.slice(0, 6).map(d => [d.ds, d.mark, d.state])).toEqual([
      ['2026-12-16', 'slot', 'done'], ['2026-12-17', 'run', 'done'], ['2026-12-18', 'manual', 'done'],
      ['2026-12-19', null, 'miss'], ['2026-12-20', null, 'open'], ['2026-12-21', null, 'future']
    ]);
    expect(days[6].state).toBe('future');
    expect(days[380].ds).toBe('2027-12-31');
    expect(days.filter(d => d.state === 'done').length).toBe(y27FxCount(state, '2026-12-20').done);
  });
});

describe('기록 바꾸기', () => {
  it('+1은 오늘 날짜만으로 저장된다. 제목과 종류는 나중에 붙인다', () => {
    const y = normalizeY2027(undefined);
    const e = y27Add(y, 'posts', '2027-03-15');
    expect(y.log.posts).toEqual([{ id: e.id, d: '2027-03-15' }]);
    y27Patch(y, 'posts', e.id, { text: ' NAND 사이클 ', kind: 'inv', vis: 'ext' });
    expect(y27Find(y, 'posts', e.id)).toEqual({ id: e.id, d: '2027-03-15', title: 'NAND 사이클', kind: 'inv', vis: 'ext' });
    y27Patch(y, 'posts', e.id, { text: '', kind: null, vis: 'nope', d: '2027-13-01' });
    expect(y27Find(y, 'posts', e.id)).toEqual({ id: e.id, d: '2027-03-15' });
    y27Patch(y, 'posts', e.id, { d: '2026-12-15' });
    expect(y27Count(y, 'posts')).toBe(0);
    expect(y27Remove(y, 'posts', e.id)).toBe(true);
    expect(y27Remove(y, 'posts', e.id)).toBe(false);
    expect(y.log.posts).toEqual([]);
  });

  it('종류가 없는 카운터에는 종류가 붙지 않고, 모르는 키는 아무것도 바꾸지 않는다', () => {
    const y = normalizeY2027(undefined);
    const e = y27Add(y, 'people', '2027-03-15');
    y27Patch(y, 'people', e.id, { kind: 'book', vis: 'ext', text: '새 사람' });
    expect(y.log.people[0]).toEqual({ id: e.id, d: '2027-03-15', title: '새 사람' });
    for (const key of ['nope', 'rap', 't:p1', 'trust', 'tok']) {
      expect(y27Add(y, key, '2027-03-15')).toBe(null);
      expect(y27Find(y, key, e.id)).toBe(null);
      expect(y27Patch(y, key, e.id, { text: 'x' })).toBe(null);
      expect(y27Remove(y, key, e.id)).toBe(false);
    }
    expect(y).toEqual({ ...normalizeY2027(undefined), log: { media: [], people: [{ id: e.id, d: '2027-03-15', title: '새 사람' }], posts: [] } });
  });

  it('목록은 최근 날짜가 위, 같은 날은 나중에 넣은 것이 위', () => {
    const list = [{ id: 'a', d: '2027-01-02' }, { id: 'b', d: '2027-01-05' }, { id: 'c', d: '2027-01-05' }];
    expect(y27Sorted(list).map(e => e.id)).toEqual(['c', 'b', 'a']);
  });

  it('목표는 1 이상 정수만', () => {
    const y = normalizeY2027(undefined);
    expect(y27SetGoal(y, 'media', 120)).toBe(true);
    for (const bad of [0, -3, 1.5, NaN, 10000, '5']) expect(y27SetGoal(y, 'media', bad)).toBe(false);
    expect(y27SetGoal(y, 'nope', 5)).toBe(false);
    expect(y.goals.media).toBe(120);
  });
});

describe('하루 판정과 분리', () => {
  it('2027 기록을 넣고 지워도 하루 상태, 스트릭, 이달 정상률, days가 그대로다', () => {
    const state = routine(), t = '2027-03-16';
    const snap = () => JSON.stringify({
      days: state.days, st: Object.keys(state.days).map(d => statusOf(state, d)), streak: streak(state, t), rate: monthFullRate(state, t)
    });
    const before = snap();
    const y = ensureY2027(state);
    expect(snap()).toBe(before);
    const ids = Y27_COUNTERS.map(c => y27Add(y, c.key, '2027-03-15').id);
    y27Patch(y, 'media', ids[0], { text: '원칙', kind: 'book' });
    y27SetGoal(y, 'media', 120);
    expect(snap()).toBe(before);
    Y27_COUNTERS.forEach((c, i) => y27Remove(y, c.key, ids[i]));
    expect(snap()).toBe(before);
    expect(validateState(state)).toBe(null);
  });
});

describe('내보내기와 가져오기', () => {
  const used = () => {
    const state = routine();
    const y = ensureY2027(state);
    y.log.media.push({ id: 'm1', d: '2027-01-03', title: '원칙', kind: 'book' }, { id: 'm2', d: '2027-02-01', kind: 'film' });
    y.log.posts.push({ id: 'w1', d: '2027-01-10', title: 'NAND', kind: 'inv', vis: 'ext' });
    y.log.people.push({ id: 'n1', d: '2027-02-14', title: '새 사람' });
    y.goals.media = 120;
    y.tok.push('2027-01-04');
    return state;
  };

  it('내보낸 JSON에 y2027이 들어 있다', () => {
    const out = JSON.parse(exportText(used())).y2027;
    expect(out.log.media.length).toBe(2);
    expect(Object.keys(out)).toEqual(['goals', 'log', 'tok']);
    expect(Object.keys(out.log)).toEqual(['media', 'people', 'posts']);
  });

  it('내보내기, 초기화, 가져오기 뒤 2027 기록이 그대로 돌아온다', () => {
    const original = used(), text = exportText(original);
    const fresh = freshState('2027-03-16');
    ensureY2027(fresh);
    const merged = mergeStates(fresh, importText(text, '2027-03-16')).state;
    expect(merged.y2027).toEqual(original.y2027);
    expect(merged.days).toEqual(original.days);
  });

  it('y2027이 없는 예전 내보내기 파일도 가져와지고, 이 기기의 2027 기록은 그대로 남는다', () => {
    const old = JSON.stringify({ startDate: '2026-06-29', days: { '2026-06-29': { p: 100, s: 100, r: 20, w: 'o' } } });
    const incoming = importText(old, '2027-03-16');
    expect(incoming.y2027).toBe(undefined);
    const fresh = freshState('2027-03-16');
    const viaFresh = mergeStates(fresh, incoming).state;
    expect(viaFresh.days['2026-06-29'].p).toBe(100);
    expect(ensureY2027(viaFresh)).toEqual(normalizeY2027(undefined)); // 빈 값으로 초기화
    const mine = used();
    const viaUsed = mergeStates(mine, incoming).state;
    expect(viaUsed.y2027).toEqual(mine.y2027);
  });

  it('합치기: 같은 id는 가져온 쪽, 없는 건 보탠다. 목표는 가져온 파일에 있는 것만 따른다', () => {
    const base = normalizeY2027({ goals: { media: 150, posts: 30 }, log: { media: [{ id: 'm1', d: '2027-01-03', title: '옛 제목' }, { id: 'm9', d: '2027-03-01' }] } });
    const out = mergeY2027(base, { goals: { media: 120 }, log: { media: [{ id: 'm1', d: '2027-01-04', title: '새 제목' }, { id: 'm2', d: '2027-02-01' }] } });
    expect(out.goals).toEqual({ media: 120, people: 20, posts: 30 });
    expect(out.log.media).toEqual([{ id: 'm1', d: '2027-01-04', title: '새 제목' }, { id: 'm9', d: '2027-03-01' }, { id: 'm2', d: '2027-02-01' }]);
    expect(base.log.media[0].title).toBe('옛 제목'); // 원본은 안 바뀐다
  });

  it('예전 내보내기 파일에 랩과 신뢰 명단이 들어 있어도 가져오지 않는다. 나머지 기록은 가져온다', () => {
    const oldFile = JSON.stringify({ startDate: '2026-06-29', days: {}, y2027: { goals: { rap: 8 },
      log: { media: [{ id: 'm7', d: '2027-01-20', title: '옛 파일의 책' }], rap: [{ id: 'r1', d: '2026-12-16', title: '1벌스' }] },
      trust: [{ id: 'p1', name: '사람 하나', log: [{ id: 'l1', d: '2026-12-16', memo: 'NAND 글' }] }] } });
    const mine = used();
    const merged = mergeStates(mine, importText(oldFile, '2027-03-16')).state;
    expect(merged.y2027.log.media.map(e => e.id)).toEqual(['m1', 'm2', 'm7']);
    expect(Object.keys(merged.y2027)).toEqual(['goals', 'log', 'tok']);
    expect(JSON.stringify(merged.y2027)).not.toMatch(/rap|trust|벌스|사람 하나/);
    const fresh = freshState('2027-03-16'); ensureY2027(fresh);
    expect(JSON.stringify(mergeStates(fresh, importText(oldFile, '2027-03-16')).state.y2027)).not.toMatch(/rap|trust|벌스|사람 하나/);
  });

  it('가져온 y2027이 깨졌거나 일부만 있으면 이 기기 기록과 목표를 건드리지 않는다', () => {
    const mine = used().y2027;
    for (const bad of [null, 'x', [], 3]) expect(mergeY2027(mine, bad)).toEqual(mine);
    const partial = mergeY2027(mine, { log: { people: [{ id: 'n2', d: '2027-05-01' }] } });
    expect(partial.goals).toEqual(mine.goals);
    expect(partial.tok).toEqual(mine.tok);
    expect(partial.log.people.map(e => e.id)).toEqual(['n1', 'n2']);
    const state = mergeStates(used(), { ...importText(JSON.stringify({ startDate: '2026-06-29', days: {} }), '2027-03-16'), y2027: null }).state;
    expect(state.y2027).toEqual(mine);
  });

  it('같은 파일을 두 번 가져와도 기록이 겹치지 않는다', () => {
    const text = exportText(used());
    const once = mergeStates(used(), importText(text, '2027-03-16')).state;
    const twice = mergeStates(once, importText(text, '2027-03-16')).state;
    expect(twice.y2027).toEqual(used().y2027);
  });

  it('y2027이 깨져 있어도 루틴 기록 검증은 통과한다(저장된 기록 전체가 무효가 되지 않는다)', () => {
    const state = routine();
    state.y2027 = { log: 'broken', trust: 3 };
    expect(validateState(state)).toBe(null);
    expect(ensureY2027(state)).toEqual(normalizeY2027(undefined));
    expect(Object.keys(state.days).length).toBe(5);
  });
});
