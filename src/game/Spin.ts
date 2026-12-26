/** Radians for a swipe across the whole width of the screen. */
const SWIPE_TURN = 2.7;
const FRICTION = 2.4;
const MAX_SPEED = 5;

const TAU = Math.PI * 2;

/** The way around the circle from one angle to another, at most half a turn. */
export function shortestTurn(from: number, to: number): number {
  const turn = (to - from) % TAU;
  if (turn > Math.PI) return turn - TAU;
  if (turn < -Math.PI) return turn + TAU;
  return turn;
}

/** Turns the planet under a swiping finger and lets it roll on a little. */
export class Spin {
  angle = 0;
  private speed = 0;
  private held = false;
  private destination: number | null = null;
  private moved = 0;

  /** The planet follows the finger; `share` is the part of the screen width it moved. */
  drag(share: number): void {
    this.destination = null;
    this.held = true;
    this.moved -= share * SWIPE_TURN;
  }

  release(): void {
    this.held = false;
  }

  /** Glides around to show something on another side. */
  turnTo(angle: number): void {
    this.destination = this.angle + shortestTurn(this.angle, angle);
  }

  stop(): void {
    this.destination = null;
    this.speed = 0;
  }

  reset(): void {
    this.stop();
    this.angle = 0;
    this.moved = 0;
    this.held = false;
  }

  update(seconds: number): void {
    if (this.destination !== null) {
      this.angle += (this.destination - this.angle) * (1 - Math.exp(-2.6 * seconds));
      if (Math.abs(this.destination - this.angle) < 0.004) this.destination = null;
      return;
    }
    // Also counts a swipe that began and ended between two frames.
    if (this.held || this.moved !== 0) {
      this.angle += this.moved;
      if (seconds > 0) {
        const now = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, this.moved / seconds));
        this.speed += (now - this.speed) * 0.35;
      }
      this.moved = 0;
      if (this.held) return;
    }
    this.angle += this.speed * seconds;
    this.speed *= Math.exp(-FRICTION * seconds);
  }
}
