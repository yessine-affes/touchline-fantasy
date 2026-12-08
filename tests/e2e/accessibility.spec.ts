import { test, expect } from './account-fixture';

test('custom directive focuses validation errors in order without submitting invalid data', async ({
  page,
}) => {
  let posts = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST') posts++;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fantasy/new');
  const submit = page.getByRole('button', { name: 'Create my team', exact: false });
  await submit.click();
  await expect(page.getByLabel('Manager name', { exact: true })).toBeFocused();
  await page.getByLabel('Manager name', { exact: true }).fill('Test Manager');
  await submit.click();
  await expect(page.getByLabel('Fantasy team name')).toBeFocused();
  await page.getByLabel('Fantasy team name').fill('Test Eleven');
  await submit.click();
  await expect(
    page.getByRole('button', { name: 'Support Real Madrid', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Support Real Madrid', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(posts).toBe(0);
});

test('skip link and internal navigation move keyboard focus to main content', async ({ page }) => {
  await page.goto('/fantasy');
  await expect(page.getByRole('link', { name: 'Touchline Fantasy home' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.getByRole('link', { name: 'Market', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/fantasy\/market$/);
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('link', { name: 'Market', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('all main routes fit a 320px viewport and provide one main heading', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['', '/new', '/market', '/squad', '/captain', '/dashboard', '/gameweeks']) {
    await page.goto('/fantasy' + path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  }
  const summary = page.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Each assist: 3 points.', { exact: true })).toBeVisible();
  await expect(summary).toBeFocused();
  expect(await summary.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
});

test('primary text, muted navigation and primary button colours meet normal-text contrast', async ({
  page,
}) => {
  await page.goto('/fantasy');
  function luminance(rgb: string) {
    const channels = rgb
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number)
      .map((n) => (rgb.startsWith('color(srgb') ? n : n / 255))
      .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  await expect(page.getByRole('link', { name: 'Create your team', exact: false })).toBeVisible();
  const palette = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const nav = getComputedStyle(document.querySelector('nav a:not(.active)')!);
    const button = getComputedStyle(document.querySelector('.button')!);
    return [
      [root.color, root.backgroundColor],
      [nav.color, root.backgroundColor],
      [button.color, button.backgroundColor],
    ];
  });
  for (const [fg, bg] of palette) {
    const a = luminance(fg),
      b = luminance(bg);
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
});
