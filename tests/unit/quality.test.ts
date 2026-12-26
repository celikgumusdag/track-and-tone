import { describe, expect, it } from 'vitest';
import { Quality } from '../../src/scene/quality';

const run = (quality: Quality, elapsed: number, frames: number) => {
  for (let i = 0; i < frames; i++) quality.watch(elapsed);
};

describe('picture quality', () => {
  it('draws sharp screens in full and coarse ones finer than they are', () => {
    const quality = new Quality();
    quality.fit(390, 844, 3);
    expect(quality.ratio).toBe(3);
    quality.fit(1280, 720, 1);
    expect(quality.ratio).toBe(2.4);
  });

  it('never draws more pixels than a 4K screen has', () => {
    const quality = new Quality();
    quality.fit(2560, 1440, 2);
    expect(2560 * 1440 * quality.ratio ** 2).toBeCloseTo(3840 * 2160, -2);
  });

  it('shrugs off a single stall', () => {
    const quality = new Quality();
    quality.fit(390, 844, 3);
    run(quality, 16, 210);
    quality.watch(900);
    expect(quality.ratio).toBe(3);
  });

  it('gets coarser while frames stay slow', () => {
    const quality = new Quality();
    quality.fit(1280, 720, 1);
    run(quality, 60, 300);
    expect(quality.ratio).toBeLessThan(2.4);
  });

  it('does not return to a sharpness that was too slow', () => {
    const quality = new Quality();
    quality.fit(390, 844, 3);
    run(quality, 60, 300);
    const settled = quality.ratio;
    run(quality, 16, 2000);
    expect(quality.ratio).toBe(settled);
  });

  it('stays sharp at 30 frames a second and never goes below one and a half', () => {
    const quality = new Quality();
    quality.fit(390, 844, 3);
    run(quality, 34, 2000);
    expect(quality.ratio).toBe(3);
    run(quality, 90, 5000);
    expect(quality.ratio).toBe(1.5);
  });
});
