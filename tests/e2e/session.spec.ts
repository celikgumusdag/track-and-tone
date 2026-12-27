import { expect } from '@playwright/test';
import {
  boardNext,
  flyOn,
  freezeTime,
  inspect,
  rideAround,
  runUntil,
  screen,
  startRide,
  tapAnimal,
  test,
  typeAnswer,
  unlock,
} from './helpers';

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
  await freezeTime(page);
  for (let i = 0; i < 3; i++) await typeAnswer(page, 1);
  await expect(page.getByRole('alert')).toContainText('Too many tries');
  await expect(page.getByRole('button', { name: 'GO' })).toBeDisabled();
  await page.clock.fastForward(21_000);
  await unlock(page);
});

test('every setup starts at 5 minutes and stays between 1 and 15', async ({ page }) => {
  await page.goto('/');
  await unlock(page);
  const minutes = page.locator('#minutes');
  const less = page.getByRole('button', { name: 'One minute less' });
  const more = page.getByRole('button', { name: 'One minute more' });
  await expect(minutes).toHaveValue('5');
  await more.tap();
  await expect(minutes).toHaveValue('6');
  await minutes.fill('500');
  await minutes.blur();
  await expect(minutes).toHaveValue('15');
  await expect(more).toBeDisabled();
  await minutes.fill('0');
  await minutes.blur();
  await expect(minutes).toHaveValue('1');
  await expect(less).toBeDisabled();
  await page.reload();
  await unlock(page);
  await expect(minutes).toHaveValue('5');
});

test('the sound buttons are equally wide and on one line', async ({ page }) => {
  await page.goto('/');
  await unlock(page);
  const boxes = await Promise.all(
    ['Quiet', 'Normal', 'Loud'].map((name) =>
      page.locator('.segments span', { hasText: name }).boundingBox(),
    ),
  );
  expect(new Set(boxes.map((box) => Math.round(box?.width ?? 0))).size).toBe(1);
  expect(new Set(boxes.map((box) => Math.round(box?.y ?? 0))).size).toBe(1);
});

test('the first world shows one thing to do at a time', async ({ page }) => {
  await freezeTime(page);
  await startRide(page, 10);
  await page.clock.runFor(2_000);
  const start = await inspect(page);
  expect(start).toMatchObject({ world: 'meadow', step: 'board', hinting: true, riders: [] });
  expect(start.waiting).toHaveLength(1);
  const whistle = page.locator('#whistle');
  await expect(whistle).toBeHidden();

  // A touch in the wrong place changes nothing, and the circle stays.
  await page.touchscreen.tap(206, 130);
  await page.clock.runFor(500);
  expect(await inspect(page)).toMatchObject({ step: 'board', hinting: true, riders: [] });

  const first = await boardNext(page);
  await runUntil(page, 'whistle');
  await page.clock.runFor(100);
  expect((await inspect(page)).riders).toEqual([first]);
  await expect(whistle).toBeVisible();

  // The train leaves, stops by itself, and somebody new waits there.
  await whistle.tap();
  await page.clock.runFor(100);
  expect(await inspect(page)).toMatchObject({ step: 'ride', hinting: false });
  await expect(whistle).toBeHidden();
  await runUntil(page, 'board');
  const [second] = (await inspect(page)).waiting;
  expect(second?.id).not.toBe(first);
  expect(second?.behind).toBe(false);
});

test('a full train gives a concert, and the balloon flies to an empty new world', async ({
  page,
}) => {
  await freezeTime(page);
  await startRide(page, 10);
  const riders = await rideAround(page);
  expect(new Set(riders).size).toBe(5);
  expect((await inspect(page)).riders).toEqual(riders);

  await flyOn(page);
  expect(await inspect(page)).toMatchObject({ world: 'savanna', step: null, riders: [] });
});

test('the game locks at the exact end and only a parent can start again', async ({ page }) => {
  await freezeTime(page);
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
  for (const { x, y, behind } of frozen.waiting) if (!behind) await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(frozen.balloon.x, frozen.balloon.y);
  await page.clock.runFor(500);
  expect(await inspect(page)).toEqual(frozen);

  // The way back leads through the question, without a shortcut.
  await page.getByRole('button', { name: 'For parents' }).tap();
  await expect(page.getByRole('heading', { name: 'The ride is over' })).toBeVisible();
  await expect(page.locator('#gate-cancel')).toBeHidden();
  await unlock(page);
  await expect(page.locator('#continue')).toBeHidden();
  await page.getByRole('button', { name: 'Start the ride' }).tap();
  await expect(screen(page)).toHaveAttribute('data-screen', 'playing');
});

test('time that passes in the background counts', async ({ page }) => {
  await freezeTime(page);
  await startRide(page, 1);
  // Only the wall clock moves on, as on a sleeping phone.
  await page.clock.setSystemTime(new Date('2026-06-01T11:05:00'));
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
  await expect(page.getByRole('heading', { name: 'Parents only' })).toBeVisible();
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

test('further on, a flashing circle comes after three quiet seconds', async ({ page }) => {
  await freezeTime(page);
  await startRide(page, 10);
  await rideAround(page);
  await flyOn(page);
  // The sky, far from everyone.
  await page.touchscreen.tap(150, 150);
  await page.clock.runFor(100);
  expect((await inspect(page)).hinting).toBe(false);
  await page.clock.runFor(3_500);
  expect((await inspect(page)).hinting).toBe(true);

  // Taps beside the animals still bring one on board, and remove the circle.
  await page.touchscreen.tap(206, 130);
  expect((await inspect(page)).hinting).toBe(false);
  await page.clock.runFor(1_000);
  expect((await inspect(page)).riders).toHaveLength(1);
});

test('swiping turns the planet to the animals on the far side', async ({ page }) => {
  await freezeTime(page);
  await startRide(page, 10);
  await rideAround(page);
  await flyOn(page);
  const hidden = (await inspect(page)).waiting.filter(({ behind }) => behind).map(({ id }) => id);
  expect(hidden).toHaveLength(3);

  await page.evaluate(() => {
    const canvas = document.getElementById('game');
    const send = (type: string, x: number) =>
      canvas?.dispatchEvent(
        new PointerEvent(type, { pointerId: 1, clientX: x, clientY: 560, bubbles: true }),
      );
    // A made-up pointer cannot be captured.
    if (canvas) canvas.setPointerCapture = () => undefined;
    send('pointerdown', 390);
    for (let x = 380; x >= 10; x -= 10) send('pointermove', x);
    send('pointerup', 10);
  });
  await page.clock.runFor(1_500);
  const { waiting } = await inspect(page);
  const facing = waiting.filter(({ id, behind }) => hidden.includes(id) && !behind);
  expect(facing.length).toBeGreaterThan(1);
  // A swipe is not a tap: nobody got on.
  expect((await inspect(page)).riders).toEqual([]);
});
