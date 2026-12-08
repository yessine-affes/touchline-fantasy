import { test, expect, Page } from './account-fixture';

const createdIds = new Set<string>();
test.beforeEach(async ({ page }) => {
  createdIds.clear();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/api/fantasyTeams')) {
      createdIds.add(request.postDataJSON().id);
    }
  });
});
test.afterEach(async ({ request }) => {
  // Delete only records created by this test, never seeded or user-owned teams.
  for (const id of createdIds) await request.delete('/api/fantasyTeams/' + encodeURIComponent(id));
});
async function fillIdentity(page: Page) {
  await page.goto('/fantasy/new');
  await page.getByLabel('Manager name', { exact: true }).fill('  Yessine  ');
  await page.getByLabel('Fantasy team name').fill('  Touchline XI  ');
  await page.getByRole('button', { name: 'Support Inter Milan', exact: true }).click();
}

test('names and favourite club are validated before any POST', async ({ page }) => {
  await page.goto('/fantasy/new');
  const submit = page.getByRole('button', { name: 'Create my team' });
  await submit.click();
  await expect(
    page.getByText('Enter a manager name of 2–30 characters. Spaces alone do not count.'),
  ).toBeVisible();
  await expect(
    page.getByText('Enter a team name of 3–30 characters. Spaces alone do not count.'),
  ).toBeVisible();
  await expect(page.getByText('Choose one of the available clubs.')).toBeVisible();
  for (const [manager, team] of [
    ['  ', '   '],
    ['A', 'AB'],
    ['A'.repeat(31), 'B'.repeat(31)],
  ]) {
    await page.getByLabel('Manager name', { exact: true }).fill(manager);
    await page.getByLabel('Fantasy team name').fill(team);
    await submit.click();
    await expect(page.getByLabel('Manager name', { exact: true })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(page.getByLabel('Fantasy team name')).toHaveAttribute('aria-invalid', 'true');
  }
  expect(createdIds.size).toBe(0);
});

test('create, reload and PATCH preserve team identity and unrelated data', async ({
  page,
  request,
}) => {
  await fillIdentity(page);
  await page.screenshot({ path: 'work/onboarding-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page).toHaveURL(/\/fantasy\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Touchline XI', exact: true })).toBeVisible();
  const id = await page.evaluate(() => localStorage.getItem('touchline-fantasy:active-team'));
  let saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.managerName).toBe('Yessine');
  expect(saved.name).toBe('Touchline XI');
  expect(saved.favoriteClubId).toBe('inter');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Touchline XI', exact: true })).toBeVisible();
  // Simulate later gameplay data to ensure profile PATCH never wipes it.
  await request.patch('/api/fantasyTeams/' + id, {
    data: { playerIds: ['mbappe'], captainId: 'mbappe' },
  });
  await page.getByRole('link', { name: 'Edit team details' }).click();
  await expect(page.getByLabel('Manager name', { exact: true })).toHaveValue('Yessine');
  await page.getByLabel('Fantasy team name').fill('Armband United');
  await page.getByRole('button', { name: 'Support Liverpool FC', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Armband United', exact: true })).toBeVisible();
  saved = await (await request.get('/api/fantasyTeams/' + id)).json();
  expect(saved.playerIds).toEqual(['mbappe']);
  expect(saved.captainId).toBe('mbappe');
  expect(saved.favoriteClubId).toBe('liverpool');
  expect(createdIds.size).toBe(1);
  await page.screenshot({ path: 'work/team-profile-desktop.png', fullPage: true });
});

test('failed save retains entries and can be retried', async ({ page }) => {
  await fillIdentity(page);
  await page.route('**/api/fantasyTeams', (route) => route.fulfill({ status: 503, json: {} }));
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page.getByRole('alert')).toContainText('could not be saved');
  await expect(page.getByLabel('Fantasy team name')).toHaveValue('  Touchline XI  ');
  await expect(
    page.getByRole('button', { name: 'Support Inter Milan', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.unroute('**/api/fantasyTeams');
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page).toHaveURL(/\/fantasy\/dashboard$/);
  expect(createdIds.size).toBe(1);
});

test('lost POST response is reconciled without creating a second team', async ({
  page,
  request,
}) => {
  await fillIdentity(page);
  await page.route('**/api/fantasyTeams', async (route) => {
    await route.fetch(); // Server commits the team, but client does not receive success.
    await route.abort('failed');
  });
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page.getByRole('alert')).toContainText('could not be saved');
  const id = await page.evaluate(() => localStorage.getItem('touchline-fantasy:active-team'));
  await page.unroute('**/api/fantasyTeams');
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page).toHaveURL(/\/fantasy\/dashboard$/);
  const teams = await (await request.get('/api/fantasyTeams?id=' + id)).json();
  expect(teams).toHaveLength(1);
});

test('restore failure blocks creation until retry succeeds', async ({ page }) => {
  await fillIdentity(page);
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page).toHaveURL(/\/fantasy\/dashboard$/);
  await page.route('**/api/account/team', (route) => route.fulfill({ status: 503, json: {} }));
  await page.goto('/fantasy/new');
  await expect(page.getByRole('alert')).toContainText('could not restore');
  await expect(page.getByLabel('Fantasy team name')).toHaveCount(0);
  await page.unroute('**/api/account/team');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByLabel('Fantasy team name')).toHaveValue('Touchline XI');
});

test('mobile creation accepts boundary lengths and prevents duplicate submission', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fillIdentity(page);
  await page.getByLabel('Manager name', { exact: true }).fill('AB');
  await page.getByLabel('Fantasy team name').fill('A'.repeat(30));
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/fantasyTeams', async (route) => {
    await pending;
    await route.continue();
  });
  await page.getByRole('button', { name: 'Create my team' }).click();
  await expect(page.getByRole('button', { name: 'Saving' })).toBeDisabled();
  await expect(page.getByLabel('Manager name', { exact: true })).toBeDisabled();
  release();
  await expect(page).toHaveURL(/\/fantasy\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'A'.repeat(30), exact: true })).toBeVisible();
  expect(createdIds.size).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/team-profile-mobile.png', fullPage: true });
});

test('stale saved ID recovers to creation and empty dashboard offers onboarding', async ({
  page,
}) => {
  await page.goto('/fantasy/dashboard');
  await expect(page.getByRole('link', { name: 'Create your team', exact: false })).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem('touchline-fantasy:active-team', 'missing-test-' + crypto.randomUUID()),
  );
  await page.goto('/fantasy/new');
  await expect(page.getByLabel('Fantasy team name')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Create my team' })).toBeEnabled();
});
