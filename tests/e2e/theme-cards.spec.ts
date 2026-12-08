import { test, expect } from './account-fixture';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const seed = JSON.parse(readFileSync('data/seed.json', 'utf8'));
let id: string;
test.beforeEach(async ({ page, request }) => {
  id = 'theme-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      isDemo: false,
      seasonStarted: false,
      lastRevealedGameweek: 0,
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

test('all five saved clubs theme the app after reload and identity changes apply immediately', async ({
  page,
  request,
}) => {
  const backgrounds = new Set<string>();
  for (const club of seed.clubs) {
    await request.patch('/api/fantasyTeams/' + id, { data: { favoriteClubId: club.id } });
    await page.goto('/fantasy/squad');
    await expect(page.locator('html')).toHaveAttribute('data-club-theme', club.id);
    const palette = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const button = getComputedStyle(document.querySelector('.button:not(.secondary)')!);
      return {
        background: root.backgroundColor,
        primary: root.getPropertyValue('--club-primary').trim(),
        button: button.backgroundColor,
        ink: button.color,
      };
    });
    expect(palette.primary.toLowerCase()).toBe(club.colors[0].hex.toLowerCase());
    backgrounds.add(palette.background);
    const rgb = (v: string) =>
      v
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number)
        .map((n) => n / 255)
        .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
        .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
    const a = rgb(palette.button),
      b = rgb(palette.ink);
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
  expect(backgrounds.size).toBe(5);
  await page.goto('/fantasy/new');
  await page.getByRole('button', { name: 'Support Liverpool FC', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes', exact: false }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await expect(page.locator('html')).toHaveAttribute('data-club-theme', 'liverpool');
});

test('every player has a collectible card and missing images fall back to a club shirt', async ({
  page,
}) => {
  await page.route('**/players/courtois.webp', (r) => r.abort());
  await page.goto('/fantasy/market');
  await expect(page.locator('app-fantasy-player-card')).toHaveCount(32);
  await expect(page.locator('app-fantasy-player-card .kit')).toHaveCount(1);
  await page.goto('/fantasy/squad');
  await expect(page.locator('app-pitch-player app-fantasy-player-card')).toHaveCount(11);
  await expect(page.locator('app-pitch-player .kit')).toHaveCount(1);
  await page.screenshot({ path: 'work/themed-squad-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/themed-squad-mobile.png', fullPage: true });
  for (const card of await page.locator('app-pitch-player .collectible').all()) {
    const bounds = await card.boundingBox();
    expect(bounds!.width).toBeGreaterThan(50);
  }
});
