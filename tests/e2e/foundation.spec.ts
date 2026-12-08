import { test, expect } from './account-fixture';
test('empty catalogue has useful states', async ({ page }) => {
  await page.route('**/api/clubs', (route) => route.fulfill({ json: [] }));
  await page.route('**/api/players', (route) => route.fulfill({ json: [] }));
  await page.goto('/fantasy/new');
  await expect(page.getByText('No clubs are available yet.')).toBeVisible();
  await page.goto('/fantasy/market');
  await expect(page.getByText('No players are available for this club.')).toBeVisible();
});

test('a stalled API times out and offers retry', async ({ page }) => {
  await page.route('**/api/clubs', () => {});
  await page.goto('/fantasy/new');
  await expect(page.getByRole('status')).toContainText(
    'Loading',
  );
  await expect(page.getByRole('alert')).toContainText('could not load', { timeout: 15000 });
  await page.unroute('**/api/clubs');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: /^Support / })).toHaveCount(5);
});

test('missing video falls back to a poster without blocking selection', async ({ page }) => {
  await page.route('**/videos/*.mp4', (route) => route.abort());
  await page.goto('/fantasy/new');
  const club = page.getByRole('button', { name: 'Support Real Madrid', exact: true });
  await expect(club.locator('video')).toHaveCount(0);
  await expect
    .poll(() => club.locator('.poster').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await club.click();
  await expect(club).toHaveAttribute('aria-pressed', 'true');
});
test('HTTP catalogue and navigation work across direct routes', async ({ page }) => {
  await page.goto('/fantasy');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('YOUR ELEVEN');
  await expect(page.getByLabel('Competition rules')).toContainText('32');
  await page.screenshot({ path: 'work/foundation-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Meet the players' }).click();
  await expect(page.locator('article')).toHaveCount(32);
  await page.getByRole('button', { name: 'Inter Milan', exact: true }).click();
  await expect(page.locator('article')).toHaveCount(8);
  await page.goto('/fantasy/new');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Support Real Madrid', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(
    'Real Madrid',
  );
  await page.getByRole('button', { name: 'Support Inter Milan', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Support Real Madrid', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('status')).toContainText(
    'Inter Milan',
  );
  await page.screenshot({ path: 'work/clubs-desktop.png', fullPage: true });
  for (const route of ['gameweeks']) {
    await page.goto('/fantasy/' + route);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('YOUR SEASON');
  }
  await page.goto('/not-a-route');
  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
});
test('failed HTTP load can be retried', async ({ page }) => {
  await page.route('**/api/clubs', (route) => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('/fantasy/new');
  await expect(page.getByRole('alert')).toContainText('could not load');
  await page.unroute('**/api/clubs');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: /^Support / })).toHaveCount(5);
});
test('mobile navigation and club selection fit the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fantasy');
  await expect(page.getByLabel('Competition rules')).toBeVisible();
  await page.screenshot({ path: 'work/foundation-mobile.png', fullPage: true });
  await page.goto('/fantasy/new');
  await page.getByRole('button', { name: 'Support Liverpool FC', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(
    'Liverpool FC',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/clubs-mobile.png', fullPage: true });
});

