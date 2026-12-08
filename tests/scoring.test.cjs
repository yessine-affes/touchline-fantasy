const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scorePerformance, validPerformances } = require('../src/app/domain/fantasy/scoring.ts');
const fact = {
  id: 'p1',
  playerId: 'a',
  gameweekId: 'gw1',
  minutes: 90,
  goals: 0,
  assists: 0,
  cleanSheet: false,
  yellowCards: 0,
  redCards: 0,
};
test('appearance and clean-sheet thresholds are exact', () => {
  for (const [minutes, expected] of [
    [0, 0],
    [1, 1],
    [59, 1],
    [60, 6],
    [90, 6],
  ]) {
    assert.equal(scorePerformance('DEF', { ...fact, minutes, cleanSheet: true }).total, expected);
  }
});
test('goals and clean sheets vary by position; assists count equally', () => {
  for (const [position, total] of [
    ['GK', 21],
    ['DEF', 21],
    ['MID', 16],
    ['FWD', 13],
  ]) {
    assert.equal(
      scorePerformance(position, { ...fact, goals: 2, assists: 1, cleanSheet: true }).total,
      total,
    );
  }
});
test('card deductions can produce negative totals', () => {
  assert.equal(
    scorePerformance('FWD', { ...fact, minutes: 10, yellowCards: 1, redCards: 1 }).total,
    -3,
  );
});
test('missing, duplicate and malformed facts are rejected', () => {
  assert.equal(validPerformances([fact], ['a'], 'gw1'), true);
  assert.equal(validPerformances([], ['a'], 'gw1'), false);
  assert.equal(validPerformances([fact, fact], ['a'], 'gw1'), false);
  assert.equal(validPerformances([fact], ['a'], 'gw2'), false);
  for (const patch of [{ minutes: -1 }, { goals: 0.5 }, { minutes: 121 }, { cleanSheet: null }]) {
    assert.equal(validPerformances([{ ...fact, ...patch }], ['a'], 'gw1'), false);
  }
});
