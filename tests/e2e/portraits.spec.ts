import { test, expect } from './account-fixture';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

test('all 32 players display their own loaded portrait, including squad and captain', async ({
  page,
  request,
}) => {
  const seed = JSON.parse(readFileSync('data/seed.json', 'utf8'));
  const id = 'portrait-test-' + randomUUID();
  await request.post('/api/fantasyTeams', {
    data: {
      ...seed.fantasyTeams[0],
      id,
      isDemo: false,
      seasonStarted: false,
      lastRevealedGameweek: 0,
    },
  });
  try {
    await page.addInitScript(
      (teamId) => localStorage.setItem('touchline-fantasy:active-team', teamId),
      id,
    );
    await page.goto('/fantasy/market');
    await expect(page.locator('app-fantasy-player-card')).toHaveCount(32);
    await expect(page.locator('app-fantasy-player-card .portrait')).toHaveCount(32);
    await expect
      .poll(() =>
        page
          .locator('app-fantasy-player-card .portrait')
          .evaluateAll((images) =>
            images.every(
              (img) =>
                (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 100,
            ),
          ),
      )
      .toBe(true);
    await expect(page.locator('app-fantasy-player-card .kit')).toHaveCount(0);
    const sources = await page
      .locator('app-fantasy-player-card .portrait')
      .evaluateAll((images) => images.map((img) => img.getAttribute('src')));
    expect(new Set(sources).size).toBe(32);
    await page.screenshot({ path: 'work/all-player-portraits.png', fullPage: true });
    await page.goto('/fantasy/squad');
    await expect(page.locator('app-pitch-player .portrait')).toHaveCount(11);
    await expect
      .poll(() =>
        page
          .locator('app-pitch-player .portrait')
          .evaluateAll((images) =>
            images.every((img) => (img as HTMLImageElement).naturalWidth > 100),
          ),
      )
      .toBe(true);
    await page.screenshot({ path: 'work/squad-real-portraits-desktop.png', fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: 'work/squad-real-portraits-mobile.png', fullPage: true });
    await page.goto('/fantasy/captain');
    await expect(page.locator('app-captain-panel img.portrait')).toHaveCount(11);
  } finally {
    await request.delete('/api/fantasyTeams/' + id);
  }
});
