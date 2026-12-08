import { test, expect } from './account-fixture';

test('all five original clips play as opaque HD video, one at a time', async ({ page }) => {
  await page.goto('/fantasy/new');
  await expect(page.getByRole('button', { name: /^Support / })).toHaveCount(5);
  for (const name of [
    'Real Madrid',
    'FC Barcelona',
    'Inter Milan',
    'Liverpool FC',
    'Manchester City',
  ]) {
    const panel = page.getByRole('button', { name: 'Support ' + name, exact: true });
    await panel.hover();
    const clip = panel.locator('video');
    await expect(clip).toHaveClass('playing');
    await expect(clip).toHaveCSS('opacity', '1');
    await expect
      .poll(() => clip.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0.25);
    expect(
      await clip.evaluate((video: HTMLVideoElement) => ({
        width: video.videoWidth,
        height: video.videoHeight,
        muted: video.muted,
      })),
    ).toEqual({ width: 1920, height: 1080, muted: true });
    expect(
      await page
        .locator('video')
        .evaluateAll(
          (videos) => videos.filter((video) => !(video as HTMLVideoElement).paused).length,
        ),
    ).toBe(1);
    await expect(panel.locator('app-club-colours')).toBeVisible();
  }
  const city = page.getByRole('button', { name: 'Support Manchester City', exact: true });
  for (const target of [
    page.getByRole('heading', { level: 1 }),
    page.getByRole('button', { name: 'Support Inter Milan', exact: true }),
  ]) {
    await city.locator('video').evaluate((video: HTMLVideoElement) => {
      video.currentTime = 4;
    });
    await expect
      .poll(() => city.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThanOrEqual(4);
    await target.hover();
    await city.hover();
    await expect
      .poll(() => city.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeLessThan(2);
    await expect(city.locator('video')).toHaveClass('playing');
  }
  await city.click();
  await expect(page.getByText('Sky blue accent + White detail')).toBeVisible();
  await page.screenshot({ path: 'work/club-colours-desktop.png', fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => city.locator('video').evaluate((video: HTMLVideoElement) => video.paused))
    .toBe(true);
  await expect(city.locator('.poster')).toBeVisible();
});

test('mobile club colours remain visible and do not overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fantasy/new');
  const city = page.getByRole('button', { name: 'Support Manchester City', exact: true });
  await city.click();
  await expect(city.locator('app-club-colours')).toContainText('Sky blue');
  await expect(page.getByText('Sky blue accent + White detail')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'work/club-colours-mobile.png', fullPage: true });
});
