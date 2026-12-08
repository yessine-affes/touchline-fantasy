const { test } = require('node:test');
const assert = require('node:assert/strict');
const { applyCaptainBonus } = require('../src/app/domain/fantasy/captain-rules.ts');
test('captain points are doubled exactly once', () => {
  assert.equal(applyCaptainBonus(6, true), 12);
  assert.equal(applyCaptainBonus(6, false), 6);
});
test('zero and negative captain points are handled consistently', () => {
  assert.equal(applyCaptainBonus(0, true), 0);
  assert.equal(applyCaptainBonus(-2, true), -4);
  assert.equal(applyCaptainBonus(-2, false), -2);
});
