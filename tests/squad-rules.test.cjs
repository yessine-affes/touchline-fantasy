const { test } = require('node:test');
const assert = require('node:assert/strict');
const { squadError, squadComplete } = require('../src/app/domain/fantasy/squad-rules.ts');
const db = require('../data/seed.json');
const valid = db.fantasyTeams[0].playerIds;

test('empty and incomplete drafts are valid but not complete', () => {
  assert.equal(squadError([], db.players, db.rules), '');
  assert.equal(squadError(valid.slice(0, 5), db.players, db.rules), '');
  assert.equal(squadComplete(valid.slice(0, 5), db.players, db.rules), false);
});
test('a valid eleven is complete', () => {
  assert.equal(squadError(valid, db.players, db.rules), '');
  assert.equal(squadComplete(valid, db.players, db.rules), true);
});
test('duplicate and unknown players are rejected', () => {
  assert.match(squadError(['courtois', 'courtois'], db.players, db.rules), /once/);
  assert.match(squadError(['missing'], db.players, db.rules), /no longer available/);
});
test('position and overall squad limits are enforced', () => {
  assert.match(squadError(['courtois', 'lunin'], db.players, db.rules), /Goalkeeper limit/);
  const ids = [...valid, db.players.find((p) => !valid.includes(p.id)).id];
  assert.match(squadError(ids, db.players, db.rules), /at most 11/);
});
test('four players from one club are allowed; a fifth is rejected', () => {
  const ids = ['courtois', 'rudiger', 'bellingham', 'mbappe'];
  assert.equal(squadError(ids, db.players, db.rules), '');
  assert.match(squadError([...ids, 'vini'], db.players, db.rules), /Club limit/);
});
test('exact budget is allowed; one tenth over budget is rejected', () => {
  const players = db.players.map((p) => ({ ...p }));
  const target = players.find((p) => p.id === valid.at(-1));
  const otherCost = players
    .filter((p) => valid.includes(p.id) && p.id !== target.id)
    .reduce((sum, p) => sum + p.priceTenths, 0);
  target.priceTenths = db.rules.budgetTenths - otherCost;
  assert.equal(squadError(valid, players, db.rules), '');
  target.priceTenths += 1;
  assert.match(squadError(valid, players, db.rules), /budget/);
  assert.equal(squadComplete(valid, players, db.rules), false);
});
