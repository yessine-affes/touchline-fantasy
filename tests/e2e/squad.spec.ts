import { test, expect } from './account-fixture';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { FantasyTeam, Player } from '../../src/app/core/models/models';

const seed = JSON.parse(readFileSync('data/seed.json', 'utf8')) as {
  players: Player[];
  fantasyTeams: FantasyTeam[];
};
let id: string;
test.beforeEach(async ({ page, request }) => {
  id = 'squad-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      id,
      name: 'Touchline Test XI',
      managerName: 'Test Manager',
      favoriteClubId: 'inter',
      playerIds: [],
      captainId: null,
      seasonStarted: false,
      lastRevealedGameweek: 0,
      isDemo: false,
    },
  });
  await page.addInitScript(
    (teamId) => localStorage.setItem('touchline-fantasy:active-team', teamId),
    id,
  );
});
test.afterEach(async ({ request }) => {
  await request.delete('/api/fantasyTeams/' + id);
});

test('market builds a legal eleven, shares it with the pitch and persists it', async ({
  page,
  request,
}) => {
  await page.goto('/fantasy/market');
  const ids = seed.fantasyTeams[0].playerIds;
  for (const playerId of ids) {
    const name = seed.players.find((p) => p.id === playerId)!.name;
    await page.getByRole('button', { name: 'Add ' + name, exact: true }).click();
  }
  await expect(page.getByLabel('Squad budget and progress')).toContainText('11 / 15 players');
  await page.getByRole('link', { name: 'View your squad on the pitch' }).click();
  await expect(page.locator('app-pitch-player')).toHaveCount(11);
  await expect(page.getByText('Your starting XI is complete.')).toBeVisible();
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('complete eleven is saved');
  await page.reload();
  await expect(page.locator('app-pitch-player')).toHaveCount(11);
  const saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.playerIds).toEqual(ids);
  expect(saved.name).toBe('Touchline Test XI');
  await page.screenshot({ path: 'work/squad-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/squad-mobile.png', fullPage: true });
});

test('position and club limits explain rejected additions; filters combine', async ({ page }) => {
  await page.goto('/fantasy/market');
  await page.getByRole('button', { name: 'Add Courtois', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add Lunin', exact: true })).toBeEnabled();
  await expect(
    page
      .locator('app-player-card')
      .filter({ has: page.getByRole('heading', { name: 'Lunin', exact: true }) }),
  ).toContainText('Lunin');
  await page.getByRole('button', { name: 'Add Rüdiger', exact: true }).click();
  await page.getByRole('button', { name: 'Add Bellingham', exact: true }).click();
  await page.getByRole('button', { name: 'Add Vini Jr.', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add Mbappé', exact: true })).toBeDisabled();
  await expect(
    page
      .locator('app-player-card')
      .filter({ has: page.getByRole('heading', { name: 'Mbappé', exact: true }) }),
  ).toContainText('Club limit');
  await page.getByRole('button', { name: 'Remove Rüdiger', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add Mbappé', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Inter Milan', exact: true }).click();
  await page.getByLabel('Position', { exact: true }).selectOption('FWD');
  await page.getByLabel('Search players').fill('lautaro');
  await expect(page.locator('app-player-card')).toHaveCount(1);
  await page.getByLabel('Search players').fill('no match');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('app-player-card')).toHaveCount(32);
  await page.getByRole('button', { name: 'Restore saved squad' }).click();
});

test('incomplete save retries retain draft and removing a captain clears the saved captain', async ({
  page,
  request,
}) => {
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: ['courtois'], captainId: 'courtois' },
  });
  await page.goto('/fantasy/market');
  await page.getByRole('button', { name: 'Remove Courtois', exact: true }).click();
  await page.getByRole('button', { name: 'Add Lunin', exact: true }).click();
  await page.route('**/api/fantasyTeams/' + id, (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({ status: 503, json: {} })
      : route.continue(),
  );
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('draft is still here');
  await expect(page.getByRole('button', { name: 'Remove Lunin', exact: true })).toBeVisible();
  await page.unroute('**/api/fantasyTeams/' + id);
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('draft saved');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove Lunin', exact: true })).toBeVisible();
  const saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.playerIds).toEqual(['lunin']);
  expect(saved.captainId).toBeNull();
});

test('a season started on the server is rechecked before saving', async ({ page, request }) => {
  await page.goto('/fantasy/market');
  await page.getByRole('button', { name: 'Add Courtois', exact: true }).click();
  await request.patch('/api/fantasyTeams/' + id, { data: { seasonStarted: true } });
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Squad changes are locked');
  await expect(page.getByRole('button', { name: 'Add Mbappé', exact: true })).toBeDisabled();
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).playerIds).toEqual([]);
  await page.getByRole('button', { name: 'Restore saved squad' }).click();
});

test('unknown saved players can be removed and guest visitors get an onboarding link', async ({
  page,
  request,
}) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { playerIds: ['missing-player'] } });
  await page.goto('/fantasy/squad');
  await expect(page.getByRole('alert')).toContainText('no longer available');
  await page.getByRole('button', { name: 'Remove missing-player' }).click();
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('draft saved');
  await page.evaluate(() => localStorage.removeItem('touchline-fantasy:active-team'));
  // New context without the test's startup script simulates a guest.
  const context = await page.context().browser()!.newContext();
  const guest = await context.newPage();
  await guest.goto('http://127.0.0.1:4300/fantasy/squad');
  await expect(guest.getByRole('link', { name: 'Create your team' })).toBeVisible();
  await context.close();
});

test('pitch drag swaps persist, reset works, and cross-position drops are rejected', async ({
  page,
  request,
}) => {
  const playerIds = ['barcelona-1', 'rudiger', 'trent', 'bellingham'];
  await request.patch('/api/fantasyTeams/' + id, { data: { playerIds } });
  await page.goto('/fantasy/squad');
  const order = () =>
    page
      .locator('app-pitch-player')
      .evaluateAll((elements) => elements.map((el) => el.getAttribute('data-player-id')));
  const drag = async (from: string, to: string) => {
    const source = page.getByRole('button', { name: 'Swap ' + from, exact: true });
    const target = page.getByRole('button', { name: 'Swap ' + to, exact: true });
    await source.scrollIntoViewIfNeeded();
    const a = (await source.boundingBox())!;
    const b = (await target.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await page.mouse.up();
  };
  await expect(page.locator('app-pitch-player')).toHaveCount(4);
  await drag('Rüdiger', 'Trent');
  await expect.poll(order).toEqual(['bellingham', 'trent', 'rudiger', 'barcelona-1']);
  await page.getByRole('button', { name: 'Restore saved squad' }).click();
  await expect.poll(order).toEqual(['bellingham', 'rudiger', 'trent', 'barcelona-1']);
  await drag('Rüdiger', 'Bellingham');
  await expect(page.locator('.swap-feedback')).toContainText('same position');
  await expect(page.getByRole('button', { name: 'Save squad', exact: true })).toBeDisabled();
  await drag('Rüdiger', 'Trent');
  await page.getByRole('button', { name: 'Save squad', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('draft saved');
  await page.reload();
  await expect.poll(order).toEqual(['bellingham', 'trent', 'rudiger', 'barcelona-1']);
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).playerIds).toEqual([
    'barcelona-1',
    'trent',
    'rudiger',
    'bellingham',
  ]);
});

test('pitch swaps support keyboard, cancellation and locked squads', async ({ page, request }) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { playerIds: ['rudiger', 'trent'] } });
  await page.goto('/fantasy/squad');
  const first = page.getByRole('button', { name: 'Swap Rüdiger', exact: true });
  const second = page.getByRole('button', { name: 'Swap Trent', exact: true });
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await first.press('Space');
  await second.press('Enter');
  await expect(page.locator('app-pitch-player').first()).toHaveAttribute('data-player-id', 'trent');
  await page.setViewportSize({ width: 390, height: 844 });
  await first.click();
  await second.click();
  await expect(page.locator('app-pitch-player').first()).toHaveAttribute(
    'data-player-id',
    'rudiger',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await request.patch('/api/fantasyTeams/' + id, { data: { seasonStarted: true } });
  await page.reload();
  await expect(first).toBeDisabled();
  await expect(second).toBeDisabled();
});
