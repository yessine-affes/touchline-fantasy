import { test, expect } from './account-fixture';
import { randomUUID } from 'node:crypto';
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
test('bench swaps, formation selection, captain clearing and persistence', async ({
  page,
  request,
}) => {
  const id = 'bench-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      id,
      name: 'Bench Test',
      managerName: 'Test',
      favoriteClubId: 'inter',
      playerIds: starters,
      benchIds: bench,
      captainId: 'liverpool-8',
      seasonStarted: false,
      lastRevealedGameweek: 0,
      isDemo: false,
    },
  });
  try {
    await page.addInitScript((id) => localStorage.setItem('touchline-fantasy:active-team', id), id);
    await page.goto('/fantasy/squad');
    await expect(page.getByLabel('Substitutes').locator('app-pitch-player')).toHaveCount(4);
    await expect(page.getByText('SQUAD CHECKLIST')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Review the market ↗', exact: true })).toHaveCount(
      1,
    );
    await page.getByLabel('Formation', { exact: true }).selectOption('3-5-2');
    await expect(page.getByLabel('Your 3-5-2 formation').locator('app-pitch-player')).toHaveCount(
      11,
    );
    await page.getByRole('button', { name: 'Save squad', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('saved');
    await page.reload();
    await expect(page.getByLabel('Formation', { exact: true })).toHaveValue('3-5-2');
    const saved = await (await request.get('/api/fantasyTeams/' + id)).json();
    expect(saved.benchIds).toHaveLength(4);
    expect(saved.captainId).toBeNull();
    await page.getByRole('button', { name: 'Swap Lunin', exact: true }).click();
    await page.getByRole('button', { name: 'Swap Iñaki Peña', exact: true }).click();
    await expect(
      page.getByLabel('Your 3-5-2 formation').locator('[data-player-id="barcelona-2"]'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Restore saved squad', exact: true }).click();
    await expect(
      page.getByLabel('Your 3-5-2 formation').locator('[data-player-id="lunin"]'),
    ).toBeVisible();
    await page.screenshot({ path: 'work/bench-desktop.png', fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: 'work/bench-mobile.png', fullPage: true });
  } finally {
    await request.delete('/api/fantasyTeams/' + id);
  }
});

test('market can build an affordable fifteen with four substitutes', async ({ page, request }) => {
  const id = 'bench-market-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      id,
      name: 'Fifteen Test',
      managerName: 'Test',
      favoriteClubId: 'inter',
      playerIds: [],
      benchIds: [],
      captainId: null,
      seasonStarted: false,
      lastRevealedGameweek: 0,
      isDemo: false,
    },
  });
  try {
    await page.addInitScript((id) => localStorage.setItem('touchline-fantasy:active-team', id), id);
    await page.goto('/fantasy/market');
    const players = await (await request.get('/api/players')).json();
    for (const id of [...starters, ...bench])
      await page
        .getByRole('button', {
          name: 'Add ' + players.find((p: any) => p.id === id).name,
          exact: true,
        })
        .click();
    await expect(page.getByLabel('Squad budget and progress')).toContainText('15 / 15 players');
    await page.getByRole('button', { name: 'Save squad', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('saved');
    const saved = await (await request.get('/api/fantasyTeams/' + id)).json();
    expect(saved.playerIds).toHaveLength(11);
    expect(saved.benchIds).toEqual(bench);
  } finally {
    await request.delete('/api/fantasyTeams/' + id);
  }
});
