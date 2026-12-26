export interface TimeSources {
  /** Wall clock in milliseconds. Keeps counting while the phone sleeps, but can be changed. */
  wall: () => number;
  /** Steady clock in milliseconds. Cannot be changed, but may stop while the phone sleeps. */
  steady: () => number;
}

const SYSTEM: TimeSources = { wall: () => Date.now(), steady: () => performance.now() };

/** How often the sky follows the clock. */
const TICK_MS = 250;

/**
 * Counts down one play session.
 *
 * It compares two clocks with fixed end times and believes whichever says less
 * time is left. Slow timers, a sleeping phone or a changed clock can therefore
 * never make a session longer.
 */
export class SessionClock {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private duration = 0;
  private wallEnd = 0;
  private steadyEnd = 0;

  constructor(
    private readonly onTick: (progress: number) => void,
    private readonly onExpire: () => void,
    private readonly time: TimeSources = SYSTEM,
  ) {}

  get running(): boolean {
    return this.timer !== null;
  }

  get remainingMs(): number {
    if (!this.running) return 0;
    const left = Math.min(this.wallEnd - this.time.wall(), this.steadyEnd - this.time.steady());
    return Math.min(this.duration, Math.max(0, left));
  }

  start(minutes: number): void {
    this.stop();
    this.duration = minutes * 60_000;
    this.wallEnd = this.time.wall() + this.duration;
    this.steadyEnd = this.time.steady() + this.duration;
    this.timer = setTimeout(() => this.check(), 0);
  }

  stop(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Runs by itself, and must also be called when the page becomes visible again. */
  check(): void {
    if (!this.running) return;
    const left = this.remainingMs;
    this.stop();
    if (left <= 0) {
      this.onExpire();
      return;
    }
    this.timer = setTimeout(() => this.check(), Math.min(TICK_MS, left));
    this.onTick(1 - left / this.duration);
  }
}

/** Minutes and seconds, such as 2:05. Rounds up, so it never shows 0:00 while time is left. */
export function formatRemaining(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
