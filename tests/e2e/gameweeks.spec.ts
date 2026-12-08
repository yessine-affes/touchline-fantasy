import { test, expect } from './account-fixture';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
const seed = JSON.parse(readFileSync('data/seed.json', 'utf8'));
let id: string;
test.beforeEach(async ({ page, request }) => {
  id = 'season-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      isDemo: false,
      seasonStarted: false,
      lastRevealedGameweek: 0,
      captainId: 'courtois',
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

test('start, reveal all three weeks, retain totals on reload and lock the squad', async ({
  page,
  request,
}) => {
  await page.goto('/fantasy/gameweeks');
  await expect(page.locator('app-gameweek-results')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start season & lock squad' }).click();
  await expect(page.getByRole('status')).toContainText('Season started');
  let seasonTotal = 0;
  for (const week of seed.gameweeks) {
    await page.getByRole('button', { name: 'Reveal ' + week.label, exact: true }).click();
    await expect(page.locator('app-gameweek-results article')).toHaveCount(11);
    // Independent calculation from raw facts, rather than calling production scoring code.
    let total = 0;
    for (const playerId of seed.fantasyTeams[0].playerIds) {
      const p = seed.players.find((p: any) => p.id === playerId);
      const f = seed.performances.find(
        (f: any) => f.playerId === playerId && f.gameweekId === week.id,
      );
      const points =
        (f.minutes >= 60 ? 2 : f.minutes > 0 ? 1 : 0) +
        f.goals * ({ GK: 6, DEF: 6, MID: 5, FWD: 4 } as Record<string, number>)[p.position] +
        f.assists * 3 +
        (f.cleanSheet && f.minutes >= 60
          ? ({ GK: 4, DEF: 4, MID: 1, FWD: 0 } as Record<string, number>)[p.position]
          : 0) -
        f.yellowCards -
        3 * f.redCards;
      total += points * (playerId === 'courtois' ? 2 : 1);
    }
    seasonTotal += total;
    await expect(page.getByLabel('Gameweek total', { exact: true })).toHaveText(total + ' pts');
    await expect(page.getByLabel('Season total', { exact: true })).toContainText(
      String(seasonTotal),
    );
    await page.reload();
    await expect(page.getByLabel('Season total', { exact: true })).toContainText(
      String(seasonTotal),
    );
  }
  await expect(page.getByText('SEASON COMPLETE', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Reveal / })).toHaveCount(0);
  await page.getByRole('button', { name: 'Gameweek 1 · Revealed' }).click();
  await page.getByText('Points breakdown for Courtois', { exact: true }).click();
  await expect(page.getByText('Captain ×2', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'work/gameweeks-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/gameweeks-mobile.png', fullPage: true });
  const saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.lastRevealedGameweek).toBe(3);
  expect(saved.seasonStarted).toBe(true);
  await page.goto('/fantasy/captain');
  await expect(page.getByRole('button', { name: 'Clear captain' })).toBeDisabled();
  await page.goto('/fantasy/squad');
  await expect(page.getByRole('button', { name: 'Remove Courtois', exact: true })).toBeDisabled();
});

test('incomplete, captainless and unsaved squads cannot start', async ({ page, request }) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { captainId: null } });
  await page.goto('/fantasy/gameweeks');
  await expect(page.getByRole('button', { name: 'Start season & lock squad' })).toBeDisabled();
  await request.patch('/api/fantasyTeams/' + id, {
    data: { captainId: 'courtois', playerIds: ['courtois'] },
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start season & lock squad' })).toBeDisabled();
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: seed.fantasyTeams[0].playerIds },
  });
  await page.goto('/fantasy/squad');
  await page.getByRole('button', { name: 'Remove Courtois', exact: true }).click();
  await page.getByRole('link', { name: 'Gameweeks', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start season & lock squad' })).toBeDisabled();
});

test('failed progress saves and lost responses can be retried without skipping a week', async ({
  page,
  request,
}) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { seasonStarted: true } });
  await page.goto('/fantasy/gameweeks');
  await page.route('**/api/fantasyTeams/' + id, async (route) => {
    if (route.request().method() === 'PATCH') {
      await route.fetch(); // Server commits; browser receives a failure.
      await route.fulfill({ status: 503, json: {} });
    } else await route.continue();
  });
  await page.getByRole('button', { name: 'Reveal Gameweek 1', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Season progress could not be saved');
  await expect(page.locator('app-gameweek-results')).toHaveCount(0);
  await page.unroute('**/api/fantasyTeams/' + id);
  await page.getByRole('button', { name: 'Reveal Gameweek 1', exact: true }).click();
  await expect(page.locator('app-gameweek-results article')).toHaveCount(11);
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).lastRevealedGameweek).toBe(
    1,
  );
});

test('missing facts prevent reveal and HTTP failures offer retry', async ({ page, request }) => {
  await request.patch('/api/fantasyTeams/' + id, { data: { seasonStarted: true } });
  await page.route('**/api/performances', (route) => route.fulfill({ status: 503, json: {} }));
  await page.goto('/fantasy/gameweeks');
  await expect(page.getByRole('alert')).toContainText('could not load the performance facts');
  await page.unroute('**/api/performances');
  await page.route('**/api/performances', (route) => route.fulfill({ json: [] }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('button', { name: 'Reveal Gameweek 1', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('missing, duplicated or invalid');
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).lastRevealedGameweek).toBe(
    0,
  );
  await page.unroute('**/api/performances');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('button', { name: 'Reveal Gameweek 1', exact: true }).click();
  await expect(page.locator('app-gameweek-results article')).toHaveCount(11);
});

test('starting checks the latest saved captain and rejects stale state', async ({
  page,
  request,
}) => {
  await page.goto('/fantasy/gameweeks');
  await expect(page.getByRole('button', { name: 'Start season & lock squad' })).toBeEnabled();
  await request.patch('/api/fantasyTeams/' + id, { data: { captainId: null } });
  await page.getByRole('button', { name: 'Start season & lock squad' }).click();
  await expect(page.getByRole('alert')).toContainText('squad or captain has changed');
  expect((await (await request.get('/api/fantasyTeams/' + id)).json()).seasonStarted).toBe(false);
});
