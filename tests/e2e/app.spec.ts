import { expect } from '@playwright/test';
import { inspect, screen, startRide, test, unlock } from './helpers';

test('the manifest is complete and every picture has the promised size', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const url = new URL(href ?? '', page.url());
  const manifest = await (await page.request.get(url.href)).json();
  expect(manifest).toMatchObject({ name: 'Track & Tone', start_url: './', display: 'fullscreen' });
  const purposes = manifest.icons.map((icon: { purpose: string }) => icon.purpose);
  expect(purposes).toEqual(expect.arrayContaining(['any', 'maskable']));

  for (const { src, sizes } of [...manifest.icons, ...manifest.screenshots]) {
    const size = await page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, new URL(src, url).href);
    expect(size, src).toBe(sizes);
  }
});

test('link previews have an absolute image address', async ({ page }) => {
  await page.goto('/');
  for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    await expect(page.locator(selector)).toHaveAttribute(
      'content',
      /^https:\/\/.+\/icons\/icon-512\.png$/,
    );
  }
  expect((await page.request.get('/icons/icon-512.png')).ok()).toBe(true);
});

test('the game starts and plays without a network', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await startRide(page);
});

test('pinching moves the camera a little but never zooms the page', async ({ page }) => {
  await page.goto('/');
  const viewport = page.locator('meta[name="viewport"]');
  await expect(viewport).toHaveAttribute('content', /maximum-scale=1, user-scalable=no/);
  await startRide(page);
  await expect(page.locator('#game')).toHaveCSS('touch-action', 'none');

  const client = await page.context().newCDPSession(page);
  const touch = (type: string, gap: number) =>
    client.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints:
        type === 'touchEnd'
          ? []
          : [
              { x: 200 - gap, y: 600, id: 1 },
              { x: 200 + gap, y: 600, id: 2 },
            ],
    });
  await touch('touchStart', 20);
  for (let gap = 30; gap <= 150; gap += 20) await touch('touchMove', gap);
  await touch('touchEnd', 0);
  await page.touchscreen.tap(200, 700);
  await page.touchscreen.tap(200, 700);
  expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
  const { zoom } = await inspect(page);
  expect(zoom).toBeGreaterThan(1.3);
  expect(zoom).toBeLessThanOrEqual(1.9);

  const cancelled = await page.evaluate(() =>
    ['gesturestart', 'dblclick', 'contextmenu'].map(
      (type) => !document.dispatchEvent(new Event(type, { cancelable: true })),
    ),
  );
  expect(cancelled).toEqual([true, true, true]);
});

for (const [name, width, height] of [
  ['small phone', 320, 568],
  ['phone', 390, 844],
  ['phone on its side', 844, 390],
  ['tablet', 820, 1180],
] as const) {
  test(`the ticket fits a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Check' })).toBeInViewport({ ratio: 1 });
    await unlock(page);
    await expect(page.getByRole('button', { name: 'Start the ride' })).toBeInViewport({ ratio: 1 });
    await expect(screen(page)).toHaveAttribute('data-screen', 'settings');
  });
}
