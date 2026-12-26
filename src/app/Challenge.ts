export type Operation = '+' | '−' | '×';

export interface Question {
  /** As shown, such as `7 + 5`. */
  text: string;
  answer: number;
}

const OPERATIONS: readonly Operation[] = ['+', '−', '×'];
const MAX_MISTAKES = 3;
const PAUSE_MS = 20_000;

const between = (low: number, high: number, random: () => number): number =>
  low + Math.min(high - low, Math.floor(random() * (high - low + 1)));

/**
 * A plus, minus or times question with single digits: quick for a parent, and
 * still hard for most of the ages this game is made for. Wrong answers bring a
 * new question, and three in a row bring a pause, so random tapping does not get
 * through.
 */
export class Challenge {
  question: Question;
  private operation = 0;
  private mistakes = 0;
  private pausedUntil = 0;

  constructor(
    private readonly random: () => number = Math.random,
    private readonly now: () => number = Date.now,
  ) {
    this.operation = between(0, OPERATIONS.length - 1, random);
    this.question = this.create();
  }

  get pauseLeftMs(): number {
    return Math.max(0, this.pausedUntil - this.now());
  }

  /** The next question always uses another kind of sum. */
  renew(): void {
    this.operation = (this.operation + between(1, 2, this.random)) % OPERATIONS.length;
    this.question = this.create();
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

  private create(): Question {
    const { random } = this;
    const operation = OPERATIONS[this.operation] ?? '+';
    if (operation === '−') {
      // The answer is always at least one.
      const left = between(3, 9, random);
      const right = between(2, left - 1, random);
      return { text: `${left} − ${right}`, answer: left - right };
    }
    const left = between(2, 9, random);
    const right = between(2, 9, random);
    return operation === '+'
      ? { text: `${left} + ${right}`, answer: left + right }
      : { text: `${left} × ${right}`, answer: left * right };
  }
}
