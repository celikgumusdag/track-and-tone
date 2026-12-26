import { expect, type Page } from '@playwright/test';
import { screen, startRide, tapAnimal, test } from './helpers';

/** Listens in on whatever reaches the speakers. */
async function tapSpeakers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (...args: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 16_384;
        connect.call(this, analyser);
        Object.assign(window, { speakers: analyser });
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
  });
}

const loudness = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const { speakers } = window as unknown as { speakers?: AnalyserNode };
    if (speakers?.context.state !== 'running') return 0;
    const samples = new Float32Array(speakers.fftSize);
    speakers.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  });

test('music plays during a ride and stops at the lock', async ({ page }) => {
  await tapSpeakers(page);
  await page.goto('/');
  await startRide(page, 1);
  await tapAnimal(page);
  await tapAnimal(page);
  await expect.poll(() => loudness(page), { timeout: 20_000 }).toBeGreaterThan(0.02);

  // Both clocks jump to the last seconds, so nobody waits out the whole minute.
  await page.evaluate(() => {
    for (const clock of [Date, performance]) {
      const now = clock.now.bind(clock);
      clock.now = () => now() + 55_000;
    }
  });
  await expect(screen(page)).toHaveAttribute('data-screen', 'locked');
  await expect.poll(() => loudness(page), { timeout: 3_000 }).toBe(0);
});
