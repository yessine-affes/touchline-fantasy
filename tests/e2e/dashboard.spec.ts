import { test, expect } from './account-fixture';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { FantasyTeam, Player, Performance, Gameweek } from '../../src/app/core/models/models';
const seed = JSON.parse(readFileSync('data/seed.json', 'utf8')) as {
  fantasyTeams: FantasyTeam[];
  players: Player[];
  performances: Performance[];
  gameweeks: Gameweek[];
};
let id: string;
test.beforeEach(async ({ page, request }) => {
  id = 'dashboard-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      name: 'Dashboard XI',
      isDemo: false,
      seasonStarted: true,
      captainId: 'courtois',
      lastRevealedGameweek: 1,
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

function total(team: FantasyTeam, through: number) {
  return seed.gameweeks
    .filter((w) => w.number <= through)
    .reduce(
      (sum, week) =>
        sum +
        team.playerIds.reduce((points, playerId) => {
          const p = seed.players.find((p) => p.id === playerId)!;
          const f = seed.performances.find(
            (f) => f.playerId === playerId && f.gameweekId === week.id,
          )!;
          const base =
            (f.minutes >= 60 ? 2 : f.minutes > 0 ? 1 : 0) +
            f.goals * { GK: 6, DEF: 6, MID: 5, FWD: 4 }[p.position] +
            f.assists * 3 +
            (f.cleanSheet && f.minutes >= 60 ? { GK: 4, DEF: 4, MID: 1, FWD: 0 }[p.position] : 0) -
            f.yellowCards -
            f.redCards * 3;
          return points + base * (team.captainId === playerId ? 2 : 1);
        }, 0),
      0,
    );
}
test('league uses the same revealed weeks for everyone and updates after reveal and reload', async ({
  page,
}) => {
  await page.goto('/fantasy/dashboard');
  const table = page.getByRole('region', { name: 'Mini-league' });
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(page.getByLabel('Dashboard total', { exact: true })).toContainText('46');
  for (const team of seed.fantasyTeams) {
    await expect(
      table.getByRole('row', { name: team.name, exact: true }).locator('td').last(),
    ).toHaveText(String(total(team, 1)));
  }
  await expect(page.getByLabel('Gameweek history')).not.toContainText('Gameweek 2');
  await expect(page.getByRole('row', { name: 'Your standing', exact: true })).toContainText('You');
  await page.getByRole('link', { name: 'Continue season', exact: false }).click();
  await page.getByRole('button', { name: 'Reveal Gameweek 2', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Gameweek 2 revealed');
  await page.getByRole('link', { name: 'My team', exact: true }).click();
  const yourTeam = { ...seed.fantasyTeams[0], captainId: 'courtois' };
  await expect(page.getByLabel('Dashboard total', { exact: true })).toContainText(
    String(total(yourTeam, 2)),
  );
  await page.reload();
  await expect(page.getByLabel('Dashboard total', { exact: true })).toContainText(
    String(total(yourTeam, 2)),
  );
  for (const team of seed.fantasyTeams)
    await expect(
      table.getByRole('row', { name: team.name, exact: true }).locator('td').last(),
    ).toHaveText(String(total(team, 2)));
  await page.screenshot({ path: 'work/dashboard-league-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/dashboard-league-mobile.png', fullPage: true });
});
test('preseason has zero totals, no ranks and a useful next step', async ({ page, request }) => {
  await request.delete('/api/fantasyTeams/' + id);
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      isDemo: false,
      playerIds: [],
      captainId: null,
      seasonStarted: false,
      lastRevealedGameweek: 0,
    },
  });
  await page.goto('/fantasy/dashboard');
  await expect(page.getByRole('link', { name: 'Build your squad', exact: false })).toBeVisible();
  const rows = page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr');
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row.locator('td').first()).toHaveText('—');
    await expect(row.locator('td').last()).toHaveText('0');
  }
  await expect(page.getByLabel('Gameweek history')).toHaveCount(0);
});
test('opponent HTTP failure retries without losing the personal score', async ({ page }) => {
  await page.route('**/api/fantasyTeams?isDemo=true', (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.goto('/fantasy/dashboard');
  await expect(page.getByRole('alert')).toContainText('could not load the demo opponents');
  await expect(page.getByLabel('Dashboard total', { exact: true })).toContainText('46');
  await expect(page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr')).toHaveCount(
    0,
  );
  await page.unroute('**/api/fantasyTeams?isDemo=true');
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr')).toHaveCount(
    4,
  );
});
test('missing opponent facts suppress rankings; empty opponents are explicit', async ({ page }) => {
  const onlyOpponentId = seed.fantasyTeams
    .flatMap((t) => t.playerIds)
    .find((id) => !seed.fantasyTeams[0].playerIds.includes(id))!;
  await page.route('**/api/performances', (route) =>
    route.fulfill({ json: seed.performances.filter((p) => p.playerId !== onlyOpponentId) }),
  );
  await page.goto('/fantasy/dashboard');
  await expect(page.getByRole('alert')).toContainText('Standings are unavailable');
  await expect(page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr')).toHaveCount(
    0,
  );
  await page.unroute('**/api/performances');
  await page.getByRole('button', { name: 'Reload league data', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr')).toHaveCount(
    4,
  );
  await page.route('**/api/fantasyTeams?isDemo=true', (route) => route.fulfill({ json: [] }));
  await page.reload();
  await expect(page.getByText('No demo opponents are available.', { exact: false })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Mini-league' }).locator('tbody tr')).toHaveCount(
    1,
  );
});
