import { describe, expect, it } from 'vitest';
import { Guide } from '../../src/game/Guide';
import { STATIONS, stationAngle } from '../../src/scene/ground';
import { parkedAngle } from '../../src/scene/Train';

describe('Guide', () => {
  it('asks for one thing at a time, from the first animal to the next world', () => {
    const guide = new Guide(2);
    expect(guide.step).toBe('board');
    guide.boarded();
    expect(guide.step).toBe('whistle');
    expect(guide.whistle()).toBe(true);
    expect(guide.step).toBe('ride');
    guide.arrived();
    expect([guide.step, guide.stop]).toEqual(['board', 1]);
    guide.boarded();
    expect(guide.step).toBe('concert');
    guide.concertOver();
    expect(guide.step).toBe('track');
    guide.trackLaid();
    expect(guide.step).toBe('whistle');
    expect(guide.whistle()).toBe(true);
    expect(guide.step).toBe('travel');
  });

  it('ignores whatever is not the next step', () => {
    const guide = new Guide(2);
    expect(guide.whistle()).toBe(false);
    guide.arrived();
    guide.concertOver();
    guide.trackLaid();
    expect([guide.step, guide.stop]).toEqual(['board', 0]);
  });

  it('starts at the first station after a trip', () => {
    const guide = new Guide(2, 'arrive');
    guide.boarded();
    expect(guide.step).toBe('arrive');
    guide.arrived();
    expect([guide.step, guide.stop]).toEqual(['board', 0]);
  });
});

describe('stations', () => {
  it('lie one after the other, so the train only moves forward', () => {
    const stops = STATIONS.map((_, stop) => stop);
    for (const stop of stops.slice(1)) {
      expect(stationAngle(stop)).toBeGreaterThan(stationAngle(stop - 1));
      expect(parkedAngle(stop)).toBeGreaterThan(parkedAngle(stop - 1));
    }
  });
});
