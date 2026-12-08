const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rankTeams } = require('../src/app/domain/fantasy/standings.ts');
const row = (id, total) => ({
  id,
  name: id,
  managerName: 'Manager',
  total,
  latest: 0,
  isYou: false,
});
test('competition ranking shares ties and skips ranks without mutating input', () => {
  const input = [row('C', 5), row('B', 10), row('A', 10), row('D', -2)];
  assert.deepEqual(
    rankTeams(input).map((r) => [r.id, r.rank]),
    [
      ['A', 1],
      ['B', 1],
      ['C', 3],
      ['D', 4],
    ],
  );
  assert.equal(input[0].id, 'C');
});
test('empty leagues and all-zero ties are deterministic', () => {
  assert.deepEqual(rankTeams([]), []);
  assert.deepEqual(
    rankTeams([row('B', 0), row('A', 0)]).map((r) => r.rank),
    [1, 1],
  );
});
