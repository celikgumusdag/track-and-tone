import { test as base, expect, type Page } from '@playwright/test';

/**
 * No test looks at the picture, and drawing it without a graphics card is what
 * made the tests crawl. Shaders still compile and the game runs as usual; only
 * the drawing itself is left out.
 */
function skipDrawing(): void {
  const gl = WebGL2RenderingContext.prototype as unknown as Record<string, () => void>;
  for (const call of [
    'clear',
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
    'drawRangeElements',
  ]) {
    gl[call] = () => undefined;
  }
}

/** Like the normal test, but any error on the page fails it. */
export const test = base.extend<{ quietPage: undefined }>({
  quietPage: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      await page.addInitScript(skipDrawing);
      await use(undefined);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

interface Inspection {
  mode: 'attract' | 'play' | 'frozen';
  world: string;
  riders: string[];
  waiting: { id: string; x: number; y: number; behind: boolean }[];
  balloon: { x: number; y: number };
  zoom: number;
  orbit: number;
  hinting: boolean;
}

export const inspect = (page: Page): Promise<Inspection> =>
  page.evaluate(() =>
    (window as unknown as { trackAndTone: { inspect(): Inspection } }).trackAndTone.inspect(),
  );

/** Opens the game with a clock that only moves when the test says so. */
export async function freezeTime(page: Page): Promise<void> {
  await page.clock.install({ time: new Date('2026-06-01T10:00:00') });
  await page.goto('/');
  await page.clock.pauseAt(new Date('2026-06-01T11:00:00'));
}

export const screen = (page: Page) => page.locator('body');

export async function typeAnswer(page: Page, offset = 0): Promise<void> {
  const question = await page.locator('#sum-question').innerText();
  const [, left, sign, right] = /(\d+) (.) (\d+)/.exec(question) ?? [];
  const [a, b] = [Number(left), Number(right)];
  const answer = sign === '+' ? a + b : sign === '−' ? a - b : a * b;
  for (const digit of String(answer + offset)) {
    await page.locator('.keypad').getByRole('button', { name: digit, exact: true }).tap();
  }
  await page.getByRole('button', { name: 'Check' }).tap();
}

export async function unlock(page: Page): Promise<void> {
  await typeAnswer(page);
  await expect(page.locator('#settings')).toBeVisible();
}

export async function startRide(page: Page, minutes = 5): Promise<void> {
  await unlock(page);
  await page.locator('#minutes').fill(String(minutes));
  await page.getByRole('button', { name: /^Start/ }).tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
}

/** Waits until the camera has stopped gliding, so a tap lands where it was aimed. */
export async function settle(page: Page): Promise<void> {
  let last = Number.NaN;
  await expect
    .poll(
      async () => {
        const y = (await inspect(page)).waiting.at(-1)?.y ?? 0;
        const moved = Math.abs(y - last);
        last = y;
        return moved;
      },
      { timeout: 60_000, intervals: [400] },
    )
    .toBeLessThan(2);
}

/**
 * Taps the first waiting animal on the screen and returns its name. The world is
 * picked at random, and in some of them the first animal stands past the edge.
 */
export async function tapAnimal(page: Page): Promise<string> {
  await settle(page);
  const { waiting } = await inspect(page);
  const width = page.viewportSize()?.width ?? 0;
  const animal = waiting.find(({ x, behind }) => !behind && x > 20 && x < width - 20);
  if (!animal) throw new Error('No animal is waiting');
  await page.touchscreen.tap(animal.x, animal.y);
  return animal.id;
}
