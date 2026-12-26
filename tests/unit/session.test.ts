import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Challenge } from '../../src/app/Challenge';
import { FIRST_SCREEN, type FlowEvent, nextScreen, type Screen } from '../../src/app/flow';
import { clampMinutes, loadPreferences } from '../../src/app/preferences';
import { formatRemaining, SessionClock } from '../../src/app/SessionClock';

describe('SessionClock', () => {
  let wallShift = 0;
  let steadyShift = 0;
  const ticks: number[] = [];
  const expired = vi.fn();
  const create = () =>
    new SessionClock((progress) => ticks.push(progress), expired, {
      wall: () => Date.now() + wallShift,
      steady: () => performance.now() + steadyShift,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    wallShift = 0;
    steadyShift = 0;
    ticks.length = 0;
    expired.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('ends exactly after the chosen minutes', () => {
    create().start(3);
    vi.advanceTimersByTime(179_999);
    expect(expired).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expired).toHaveBeenCalledOnce();
  });

  it('reports steadily growing progress', () => {
    create().start(1);
    vi.advanceTimersByTime(30_000);
    expect(ticks.at(-1)).toBeCloseTo(0.5, 2);
    expect(ticks).toEqual([...ticks].sort((a, b) => a - b));
  });

  it('counts time that passed while timers were asleep', () => {
    const clock = create();
    clock.start(5);
    vi.advanceTimersByTime(1000);
    wallShift = 10 * 60_000;
    clock.check();
    expect(expired).toHaveBeenCalledOnce();
  });

  it('gains nothing when the phone clock is set back', () => {
    const clock = create();
    clock.start(1);
    wallShift = -60 * 60_000;
    expect(clock.remainingMs).toBeLessThanOrEqual(60_000);
    vi.advanceTimersByTime(60_000);
    expect(expired).toHaveBeenCalledOnce();
  });

  it('forgets the old end when a new ride starts', () => {
    const clock = create();
    clock.start(1);
    vi.advanceTimersByTime(50_000);
    clock.start(2);
    vi.advanceTimersByTime(119_000);
    expect(expired).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(expired).toHaveBeenCalledOnce();
  });

  it('formats what is left', () => {
    expect(formatRemaining(125_000)).toBe('2:05');
    expect(formatRemaining(1)).toBe('0:01');
  });
});

describe('screen flow', () => {
  const EVENTS: FlowEvent[] = [
    'solved',
    'start',
    'continue',
    'askGrownUp',
    'cancel',
    'expired',
    'abandoned',
  ];

  it('reaches a ride from a locked screen only through a solved question', () => {
    // Every sequence of up to five events that never solves the question.
    const others = EVENTS.filter((event) => event !== 'solved');
    let screens: Screen[] = [{ name: 'locked' }, FIRST_SCREEN];
    for (let depth = 0; depth < 5; depth++) {
      screens = screens.flatMap((from) => others.map((event) => nextScreen(from, event, false)));
      expect(screens.some(({ name }) => name === 'playing' || name === 'settings')).toBe(false);
    }
  });

  it('locks a ride as soon as time is up, also behind the question', () => {
    expect(nextScreen({ name: 'playing' }, 'expired', false).name).toBe('locked');
    const interrupted: Screen = { name: 'gate', reason: 'interrupt' };
    expect(nextScreen(interrupted, 'expired', false).name).toBe('locked');
  });

  it('goes back to an interrupted ride only while time is left', () => {
    const interrupted: Screen = { name: 'gate', reason: 'interrupt' };
    expect(nextScreen(interrupted, 'cancel', true).name).toBe('playing');
    expect(nextScreen(interrupted, 'cancel', false)).toBe(interrupted);
  });
});

describe('Challenge', () => {
  it('mixes plus, minus and times and knows the answers', () => {
    const challenge = new Challenge();
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const { text, answer } = challenge.question;
      const [left = 0, sign = '', right = 0] = text
        .split(' ')
        .map((part) => (/\d/.test(part) ? Number(part) : part)) as [number, string, number];
      const expected = { '+': left + right, '−': left - right, '×': left * right }[sign];
      expect(answer, text).toBe(expected);
      for (const digit of [left, right]) {
        expect(digit, text).toBeGreaterThanOrEqual(2);
        expect(digit, text).toBeLessThanOrEqual(9);
      }
      expect(answer, text).toBeGreaterThan(0);
      expect(challenge.check(answer)).toBe('solved');
      seen.add(sign);
      challenge.renew();
      expect(challenge.question.text.split(' ')[1]).not.toBe(sign);
    }
    expect([...seen].sort()).toEqual(['+', '×', '−'].sort());
  });

  it('pauses after three mistakes, even for the right answer', () => {
    let now = 0;
    const challenge = new Challenge(Math.random, () => now);
    expect(challenge.check(-1)).toBe('wrong');
    expect(challenge.check(-1)).toBe('wrong');
    expect(challenge.check(-1)).toBe('paused');
    expect(challenge.check(challenge.question.answer)).toBe('paused');
    now = 20_000;
    expect(challenge.check(challenge.question.answer)).toBe('solved');
  });
});

describe('preferences', () => {
  it('keeps minutes between 1 and 15 and starts at 5', () => {
    expect([0, 1, 7.4, 16, Number.NaN].map(clampMinutes)).toEqual([1, 1, 7, 15, 5]);
  });

  it('survives broken storage', () => {
    for (const saved of ['oops', 'null', '{"volume":"toString"}']) {
      expect(loadPreferences({ getItem: () => saved })).toEqual({ volume: 'normal' });
    }
  });
});
