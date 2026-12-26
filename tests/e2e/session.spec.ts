import { expect } from '@playwright/test';
import { inspect, screen, startRide, tapAnimal, test, typeAnswer, unlock } from './helpers';

test('the settings stay closed until the math question is solved', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#settings')).toBeHidden();

  await typeAnswer(page, 1);
  await expect(page.getByRole('alert')).toContainText("That's not it");
  await expect(page.locator('#settings')).toBeHidden();

  await unlock(page);
  await expect(page.locator('#version')).toHaveText(/^\d+\.\d+\.\d+/);
});

test('three wrong answers bring a pause', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  for (let i = 0; i < 3; i++) await typeAnswer(page, 1);
  await expect(page.getByRole('alert')).toContainText('Too many tries');
  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled();
  await page.clock.fastForward(21_000);
  await unlock(page);
});

test('presets, steps and typed minutes stay in range and are remembered', async ({ page }) => {
  await page.goto('/');
  await unlock(page);
  const minutes = page.locator('#minutes');
  await expect(minutes).toHaveValue('3');
  await page.getByRole('button', { name: '10 minutes' }).tap();
  await page.getByRole('button', { name: 'One minute more' }).tap();
  await expect(minutes).toHaveValue('11');
  await minutes.fill('500');
  await minutes.blur();
  await expect(minutes).toHaveValue('60');
  await minutes.fill('7');
  await minutes.blur();
  await page.reload();
  await unlock(page);
  await expect(minutes).toHaveValue('7');
});

test('animals get on and off, and the balloon changes the world', async ({ page }) => {
  await page.goto('/');
  await startRide(page);
  const first = await tapAnimal(page);
  await expect.poll(async () => (await inspect(page)).riders).toContain(first);

  const before = (await inspect(page)).world;
  const { balloon } = await inspect(page);
  await page.touchscreen.tap(balloon.x, balloon.y);
  await expect.poll(async () => (await inspect(page)).world, { timeout: 30_000 }).not.toBe(before);
  expect((await inspect(page)).riders).toContain(first);
});

test('the game locks at the exact end and only a grown-up can start again', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-06-01T10:00:00') });
  await page.goto('/');
  // From here on time only moves when the test says so.
  await page.clock.pauseAt(new Date('2026-06-01T11:00:00'));
  await startRide(page, 1);
  await page.clock.runFor(1_000);
  await tapAnimal(page);

  await page.clock.fastForward(58_900);
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
  await page.clock.fastForward(100);
  await expect(screen(page)).toHaveAttribute('data-screen', 'locked');

  // Nothing on the frozen planet answers any more.
  const frozen = await inspect(page);
  expect(frozen.mode).toBe('frozen');
  for (const animal of frozen.waiting) await page.touchscreen.tap(animal.x, animal.y);
  await page.touchscreen.tap(frozen.balloon.x, frozen.balloon.y);
  await page.clock.runFor(500);
  expect(await inspect(page)).toEqual(frozen);

  // The way back leads through the question, without a shortcut.
  await page.getByRole('button', { name: 'For grown-ups' }).tap();
  await expect(page.getByRole('heading', { name: 'The ride is over' })).toBeVisible();
  await expect(page.locator('#gate-cancel')).toBeHidden();
  await unlock(page);
  await expect(page.locator('#continue')).toBeHidden();
  await page.getByRole('button', { name: 'Start the ride' }).tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
});

test('time that passes in the background counts', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-06-01T10:00:00') });
  await page.goto('/');
  await startRide(page, 1);
  // Only the wall clock moves on, as on a sleeping phone.
  await page.clock.setSystemTime(new Date('2026-06-01T10:05:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(screen(page)).toHaveAttribute('data-screen', 'locked');
});

test('a reload never gives extra time', async ({ page }) => {
  await page.goto('/');
  await startRide(page, 1);
  await page.reload();
  await expect(screen(page)).toHaveAttribute('data-screen', 'gate');
});

test('the corner lock needs a long press and an interrupted ride can go on', async ({ page }) => {
  await page.goto('/');
  await startRide(page);
  const lock = page.locator('#grownups');
  await lock.tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');

  await lock.dispatchEvent('pointerdown');
  await expect(page.getByRole('heading', { name: 'Grown-ups only' })).toBeVisible();
  expect((await inspect(page)).mode).toBe('frozen');
  await page.getByRole('button', { name: 'Back to the ride' }).tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
  expect((await inspect(page)).mode).toBe('play');
});

test('a ride shows no words to the child', async ({ page }) => {
  await page.goto('/');
  await startRide(page);
  expect((await page.locator('body').innerText()).trim()).toBe('');
});
