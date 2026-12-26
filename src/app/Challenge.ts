export interface Question {
  left: number;
  right: number;
  answer: number;
}

const MAX_MISTAKES = 3;
const PAUSE_MS = 20_000;

const between = (low: number, high: number, random: () => number): number =>
  low + Math.min(high - low, Math.floor(random() * (high - low + 1)));

/**
 * A multiplication question: quick for a grown-up, too hard for the ages this
 * game is made for. Wrong answers bring a new question, and three in a row
 * bring a pause, so random tapping does not get through.
 */
export class Challenge {
  question: Question;
  private mistakes = 0;
  private pausedUntil = 0;

  constructor(
    private readonly random: () => number = Math.random,
    private readonly now: () => number = Date.now,
  ) {
    this.question = this.create();
  }

  get pauseLeftMs(): number {
    return Math.max(0, this.pausedUntil - this.now());
  }

  renew(): void {
    this.question = this.create(this.question);
  }

  check(answer: number): 'solved' | 'wrong' | 'paused' {
    if (this.pauseLeftMs > 0) return 'paused';
    if (answer === this.question.answer) {
      this.mistakes = 0;
      return 'solved';
    }
    this.mistakes++;
    this.renew();
    if (this.mistakes < MAX_MISTAKES) return 'wrong';
    this.mistakes = 0;
    this.pausedUntil = this.now() + PAUSE_MS;
    return 'paused';
  }

  private create(previous?: Question): Question {
    const left = between(6, 9, this.random);
    const right = between(6, 9, this.random);
    // Never ask the same thing twice in a row.
    const other = left * right === previous?.answer ? (right === 9 ? 6 : right + 1) : right;
    return { left, right: other, answer: left * other };
  }
}
