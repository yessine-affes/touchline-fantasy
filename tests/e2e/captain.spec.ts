import { test, expect, Page } from './account-fixture';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { FantasyTeam } from '../../src/app/core/models/models';

const seed = JSON.parse(readFileSync('data/seed.json', 'utf8')) as { fantasyTeams: FantasyTeam[] };
let id: string;
test.beforeEach(async ({ page, request }) => {
  id = 'captain-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      isDemo: false,
      name: 'Armband Test XI',
      captainId: null,
      seasonStarted: false,
    },
  });
  await page.addInitScript(
    (teamId) => localStorage.setItem('touchline-fantasy:active-team', teamId),
    id,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(async ({ request }) => {
  await request.delete('/api/fantasyTeams/' + id);
});
async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Explore ' + name, exact: true }).click();
  await page.getByRole('button', { name: 'Make ' + name + ' captain', exact: true }).click();
}

test('select, replace, reload and clear a captain from the saved eleven', async ({
  page,
  request,
}) => {
  await page.goto('/fantasy/captain');
  await expect(page.locator('app-captain-panel')).toHaveCount(11);
  await choose(page, 'Courtois');
  await expect(page.getByRole('status')).toContainText('Captain saved');
  await page.reload();
  await expect(page.locator('app-captain-panel.captained')).toContainText('Courtois');
  await choose(page, 'Rüdiger');
  await expect(page.locator('app-captain-panel.captained')).toHaveCount(1);
  await expect(page.locator('app-captain-panel.captained')).toContainText('Rüdiger');
  let saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.captainId).toBe('rudiger');
  expect(saved.playerIds).toEqual(seed.fantasyTeams[0].playerIds);
  await page.screenshot({ path: 'work/captain-live-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'View team profile' }).click();
  await expect(page.getByText('Captain: Rüdiger')).toBeVisible();
  await page.getByRole('link', { name: 'Review captain' }).click();
  await page.getByRole('button', { name: 'Clear captain' }).click();
  await expect(page.getByRole('status')).toContainText('Captain cleared');
  await expect(page.locator('.badge.selected')).toHaveCount(0);
  saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.captainId).toBeNull();
});

test('failed captain save retains the previous captain and supports retry', async ({
  page,
  request,
}) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { captainId: 'courtois' } });
  await page.goto('/fantasy/captain');
  await page.route('**/api/fantasyTeams/' + id, (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({ status: 503, json: {} })
      : route.continue(),
  );
  await choose(page, 'Rüdiger');
  await expect(page.getByRole('alert')).toContainText('could not be saved');
  await expect(page.locator('app-captain-panel.captained')).toContainText('Courtois');
  await page.unroute('**/api/fantasyTeams/' + id);
  await page.getByRole('button', { name: 'Retry captain save' }).click();
  await expect(page.locator('app-captain-panel.captained')).toContainText('Rüdiger');
});

test('incomplete and unsaved squads cannot choose a captain', async ({ page, request }) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { playerIds: ['courtois'] } });
  await page.goto('/fantasy/captain');
  await expect(
    page.getByText('Save a complete, valid starting XI before choosing a captain.'),
  ).toBeVisible();
  await expect(page.locator('app-captain-panel')).toHaveCount(0);
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: seed.fantasyTeams[0].playerIds },
  });
  await page.goto('/fantasy/squad');
  await page.getByRole('button', { name: 'Remove Courtois', exact: true }).click();
  await page.getByRole('link', { name: 'Captain', exact: true }).click();
  await expect(page.getByText('You have unsaved squad changes.', { exact: false })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Make Courtois captain', exact: true }),
  ).toBeDisabled();
  await page.getByRole('link', { name: 'Back to squad' }).click();
  await page.getByRole('button', { name: 'Restore saved squad' }).click();
});

test('fresh server state prevents choosing a removed player or changing a locked captain', async ({
  page,
  request,
}) => {
  await page.goto('/fantasy/captain');
  await expect(page.locator('app-captain-panel')).toHaveCount(11);
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: seed.fantasyTeams[0].playerIds.filter((p) => p !== 'courtois') },
  });
  await choose(page, 'Courtois');
  await expect(page.getByRole('alert')).toContainText('saved squad has changed');
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).captainId).toBeNull();
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: seed.fantasyTeams[0].playerIds, captainId: 'courtois' },
  });
  await page.reload();
  await expect(page.locator('app-captain-panel')).toHaveCount(11);
  await request.patch('/api/fantasyTeams/' + id, { data: { seasonStarted: true } });
  await choose(page, 'Rüdiger');
  await expect(page.getByRole('alert')).toContainText('Captain changes are locked');
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).captainId).toBe('courtois');
});

test('keyboard and mobile selection show a single saved captain', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fantasy/captain');
  await page.getByRole('button', { name: 'Explore Courtois', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Make Courtois captain', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Captain saved');
  await choose(page, 'Salah');
  await expect(page.locator('.badge.selected')).toHaveCount(1);
  await expect(page.locator('app-captain-panel.captained')).toContainText('Salah');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/captain-live-mobile.png', fullPage: true });
});
