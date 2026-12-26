import { test as base, expect, type Page } from '@playwright/test';

/** Like the normal test, but any error on the page fails it. */
export const test = base.extend<{ quietPage: undefined }>({
  quietPage: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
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
  waiting: { id: string; x: number; y: number }[];
  balloon: { x: number; y: number };
}

export const inspect = (page: Page): Promise<Inspection> =>
  page.evaluate(() =>
    (window as unknown as { trackAndTone: { inspect(): Inspection } }).trackAndTone.inspect(),
  );

export const screen = (page: Page) => page.locator('body');

export async function typeAnswer(page: Page, offset = 0): Promise<void> {
  const question = await page.locator('#sum-question').innerText();
  const [left = 0, right = 0] = (question.match(/\d+/g) ?? []).map(Number);
  for (const digit of String(left * right + offset)) {
    await page.locator('.keypad').getByRole('button', { name: digit, exact: true }).tap();
  }
  await page.getByRole('button', { name: 'Check' }).tap();
}

export async function unlock(page: Page): Promise<void> {
  await typeAnswer(page);
  await expect(page.locator('#settings')).toBeVisible();
}

export async function startRide(page: Page, minutes = 3): Promise<void> {
  await unlock(page);
  await page.locator('#minutes').fill(String(minutes));
  await page.getByRole('button', { name: /^Start/ }).tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
}

/** Taps the first waiting animal and returns its name. */
export async function tapAnimal(page: Page): Promise<string> {
  const { waiting } = await inspect(page);
  const [animal] = waiting;
  if (!animal) throw new Error('No animal is waiting');
  await page.touchscreen.tap(animal.x, animal.y);
  return animal.id;
}
