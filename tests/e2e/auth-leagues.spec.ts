import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
const seed = JSON.parse(readFileSync('data/seed.json', 'utf8'));
test('register, sign out and sign in restore the account team instead of a local ID', async ({
  page,
}) => {
  const email = 'auth-' + randomUUID() + '@gmail.com';
  const password = 'AccountTestPassword42!';
  await page.goto('/fantasy/new');
  await expect(page).toHaveURL(/\/fantasy\/login/);
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/fantasy\/new$/);
  const id = randomUUID();
  const request = page.context().request;
  expect(
    (
      await request.post('/api/fantasyTeams', {
        data: {
          ...seed.fantasyTeams[0],
          id,
          isDemo: false,
          name: 'Account XI',
          seasonStarted: false,
          lastRevealedGameweek: 0,
        },
      })
    ).status(),
  ).toBe(201);
  await page.evaluate(() =>
    localStorage.setItem('touchline-fantasy:active-team', 'someone-elses-team'),
  );
  await page.goto('/fantasy/dashboard');
  await expect(page.getByRole('heading', { name: 'Account XI', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.cookie.includes('touchline_session'))).toBe(false);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/fantasy\/login/);
  expect((await request.get('/api/fantasyTeams/' + id)).status()).toBe(404);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Account XI', exact: true })).toBeVisible();
  await request.delete('/api/fantasyTeams/' + id);
});

test('private invites, ownership and a shared server-calculated leaderboard', async ({
  browser,
}) => {
  const contexts = await Promise.all(
    [0, 1, 2].map(() => browser.newContext({ baseURL: 'http://127.0.0.1:4300' })),
  );
  try {
    const [owner, friend, stranger] = contexts.map((c) => c.request);
    const ids = [randomUUID(), randomUUID(), randomUUID()];
    for (let i = 0; i < 3; i++) {
      const req = contexts[i].request;
      expect(
        (
          await req.post('/api/auth/register', {
            data: { email: randomUUID() + '@example.com', password: 'LeaguePassword42!' },
          })
        ).status(),
      ).toBe(201);
      expect(
        (
          await req.post('/api/fantasyTeams', {
            data: {
              ...seed.fantasyTeams[0],
              id: ids[i],
              isDemo: false,
              name: ['Owner XI', 'Friend XI', 'Stranger XI'][i],
              captainId: 'courtois',
              seasonStarted: false,
              lastRevealedGameweek: 0,
            },
          })
        ).status(),
      ).toBe(201);
    }
    expect((await friend.get('/api/fantasyTeams/' + ids[0])).status()).toBe(404);
    expect(
      (await friend.patch('/api/fantasyTeams/' + ids[0], { data: { name: 'Stolen' } })).status(),
    ).toBe(404);
    expect(
      (
        await owner.post('/api/fantasyTeams', {
          data: { ...seed.fantasyTeams[0], id: randomUUID() },
        })
      ).status(),
    ).toBe(409);
    for (const endpoint of ['users', 'db', 'accounts'])
      expect((await owner.get('/api/' + endpoint)).status()).toBe(404);
    expect((await owner.patch('/api/players/lunin', { data: { priceTenths: 0 } })).status()).toBe(
      404,
    );
    const page = await contexts[0].newPage();
    await page.goto('/fantasy/leagues');
    await page.getByLabel('Create a league', { exact: true }).fill('Friends Cup');
    await page.getByRole('button', { name: 'Create league', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('League created');
    const league = (await (await owner.get('/api/leagues')).json())[0];
    expect((await stranger.get('/api/leagues/' + league.id)).status()).toBe(404);
    expect((await friend.post('/api/leagues/join', { data: { code: 'INVALID' } })).status()).toBe(
      404,
    );
    expect(
      (
        await friend.post('/api/leagues/join', { data: { code: league.code.toLowerCase() } })
      ).status(),
    ).toBe(200);
    expect((await friend.post('/api/leagues/join', { data: { code: league.code } })).status()).toBe(
      200,
    );
    expect(
      (
        await friend.post('/api/leagues/' + league.id + '/advance', { data: { gameweek: 1 } })
      ).status(),
    ).toBe(404);
    await page.getByRole('button', { name: 'Refresh standings', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Private league leaderboard' }).locator('tbody tr'),
    ).toHaveCount(2);
    await page.getByRole('button', { name: 'Reveal Gameweek 1', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Gameweek revealed');
    const standings = await (await owner.get('/api/leagues/' + league.id)).json();
    expect(standings.rows.map((r: any) => r.total)).toEqual([46, 46]);
    expect(standings.rows.map((r: any) => r.rank)).toEqual([1, 1]);
    expect(JSON.stringify(standings)).not.toContain('@');
    expect(
      (await friend.patch('/api/fantasyTeams/' + ids[1], { data: { playerIds: [] } })).status(),
    ).toBe(409);
    expect(
      (await stranger.post('/api/leagues/join', { data: { code: league.code } })).status(),
    ).toBe(409);
    expect(
      (
        await owner.post('/api/leagues/' + league.id + '/advance', { data: { gameweek: 1 } })
      ).status(),
    ).toBe(200);
    expect((await (await owner.get('/api/leagues/' + league.id)).json()).rows[0].total).toBe(46);
    await page.screenshot({ path: 'work/private-league-desktop.png', fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: 'work/private-league-mobile.png', fullPage: true });
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
