const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rosterError, legalLineup } = require('../src/app/domain/fantasy/squad-rules.ts');
const { scoringLineup } = require('../src/app/domain/fantasy/scoring.ts');
const db = require('../data/seed.json');
const starters = [
  'lunin',
  'rudiger',
  'barcelona-3',
  'inter-4',
  'inter-3',
  'valverde',
  'barcelona-6',
  'inter-6',
  'barcelona-8',
  'inter-8',
  'liverpool-8',
];
const bench = ['barcelona-2', 'liverpool-3', 'bellingham', 'liverpool-6'];
test('15-player roster fits budget and four-club limit; duplicates and fifth substitutes fail', () => {
  assert.equal(rosterError(starters, bench, db.players, db.rules), '');
  assert.match(rosterError(starters, [...bench, 'courtois'], db.players, db.rules), /four/);
  assert.match(rosterError(starters, ['lunin'], db.players, db.rules), /once/);
  assert.match(
    rosterError(starters, bench, db.players, { ...db.rules, budgetTenths: 1 }),
    /budget/,
  );
});
test('legal formations and automatic substitutes respect position and priority', () => {
  const team = { playerIds: starters, benchIds: bench };
  const facts = [...starters, ...bench].map((playerId) => ({
    playerId,
    gameweekId: 'w',
    minutes: 90,
  }));
  assert.deepEqual(scoringLineup(team, db.players, facts, 'w'), starters);
  for (const id of ['lunin', 'rudiger', 'barcelona-3'])
    facts.find((p) => p.playerId === id).minutes = 0;
  const result = scoringLineup(team, db.players, facts, 'w');
  assert.equal(legalLineup(result, db.players), true);
  assert.ok(result.includes('barcelona-2'));
  assert.ok(result.includes('liverpool-3'));
  assert.ok(result.includes('bellingham'));
  assert.ok(!result.includes('liverpool-6'));
  assert.equal(
    legalLineup(
      starters.map((id) => (id === 'lunin' ? 'bellingham' : id)),
      db.players,
    ),
    false,
  );
});
