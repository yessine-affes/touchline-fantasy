const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../data/seed.json');
test('seed is complete and every reference resolves', () => {
  assert.equal(db.clubs.length, 5);
  assert.equal(db.clubs.filter((c) => c.inCompetition).length, 4);
  for (const club of db.clubs) {
    assert.equal(club.colors.length, 2);
    assert.equal(club.color, club.colors[0].hex);
  }
  assert.equal(db.players.length, 32);
  assert.equal(db.gameweeks.length, 3);
  for (const key of ['clubs', 'players', 'gameweeks', 'performances', 'fantasyTeams']) {
    assert.equal(new Set(db[key].map((x) => x.id)).size, db[key].length);
  }
  for (const p of db.players) {
    assert.ok(db.clubs.some((c) => c.id === p.clubId));
    assert.ok(p.position in db.rules.formation);
    assert.ok(Number.isInteger(p.priceTenths) && p.priceTenths > 0);
  }
  for (const gw of db.gameweeks) {
    assert.equal(new Set(gw.fixtures.flatMap((f) => [f.homeClubId, f.awayClubId])).size, 4);
    for (const p of db.players)
      assert.equal(
        db.performances.filter((x) => x.gameweekId === gw.id && x.playerId === p.id).length,
        1,
      );
  }
  for (const performance of db.performances) {
    assert.ok(db.players.some((p) => p.id === performance.playerId));
    assert.ok(db.gameweeks.some((g) => g.id === performance.gameweekId));
  }
});
test('all demo opponents have affordable, valid squads and captains', () => {
  for (const team of db.fantasyTeams) {
    assert.equal(team.playerIds.length, 11);
    assert.equal(new Set(team.playerIds).size, 11);
    assert.ok(team.playerIds.includes(team.captainId));
    const players = team.playerIds.map((id) => db.players.find((p) => p.id === id));
    assert.ok(players.every(Boolean));
    assert.ok(players.reduce((sum, p) => sum + p.priceTenths, 0) <= db.rules.budgetTenths);
    for (const [position, count] of Object.entries(db.rules.formation))
      assert.equal(players.filter((p) => p.position === position).length, count);
    for (const club of db.clubs) assert.ok(players.filter((p) => p.clubId === club.id).length <= 3);
  }
});
