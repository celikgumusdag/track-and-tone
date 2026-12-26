export type Operation = '+' | '−' | '×';

export interface Question {
  /** As shown, such as `34 + 28`. */
  text: string;
  answer: number;
}

const OPERATIONS: readonly Operation[] = ['+', '−', '×'];
const MAX_MISTAKES = 3;
const PAUSE_MS = 20_000;

const between = (low: number, high: number, random: () => number): number =>
  low + Math.min(high - low, Math.floor(random() * (high - low + 1)));

/**
 * A basic plus, minus or times question: quick for a grown-up, too hard for the
 * ages this game is made for. Plus and minus always cross a ten, so counting on
 * fingers does not help. Wrong answers bring a new question, and three in a row
 * bring a pause, so random tapping does not get through.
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
    if (operation === '×') {
      const left = between(6, 9, random);
      const right = between(6, 9, random);
      return { text: `${left} × ${right}`, answer: left * right };
    }
    // Two numbers whose last digits add up to more than ten.
    const ones = between(5, 9, random);
    const moreOnes = between(11 - ones, 9, random);
    const left = between(1, 5, random) * 10 + ones;
    const right = between(1, 3, random) * 10 + moreOnes;
    const sum = left + right;
    return operation === '+'
      ? { text: `${left} + ${right}`, answer: sum }
      : { text: `${sum} − ${right}`, answer: left };
  }
}
