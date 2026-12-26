/** How often the sequencer looks ahead, and how far. Both keep notes tight on a busy phone. */
const TICK_MS = 25;
const LOOKAHEAD_SECONDS = 0.16;

export interface Tempo {
  bpm: number;
  /** How late every second eighth note lands, as a fraction of an eighth. */
  swing: number;
}

/** Time of a sixteenth-note step relative to step 0. */
export function stepOffset(step: number, { bpm, swing }: Tempo): number {
  const sixteenth = 60 / bpm / 4;
  const inBeat = step % 4;
  // Swing stretches the first half of the beat and squeezes the second.
  const late = inBeat === 2 ? swing * 2 : inBeat === 1 || inBeat === 3 ? swing : 0;
  return (step + late) * sixteenth;
}

/** Calls back once per sixteenth note, slightly early, with the exact time to play it. */
export class Sequencer {
  private timer: ReturnType<typeof setInterval> | null = null;
  private origin = 0;
  private step = 0;

  constructor(
    private readonly clock: () => number,
    private tempo: Tempo,
    private readonly onStep: (step: number, time: number, sixteenth: number) => void,
  ) {}

  get currentStep(): number {
    return this.step;
  }

  /** Steps since the start as a smooth number, for animations that follow the beat. */
  get position(): number {
    if (this.timer === null) return 0;
    return Math.max(0, (this.clock() - this.origin) / (60 / this.tempo.bpm / 4));
  }

  start(tempo: Tempo, delay = 0.12): void {
    this.stop();
    this.tempo = tempo;
    this.step = 0;
    this.origin = this.clock() + delay;
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.tick();
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    const now = this.clock();
    for (;;) {
      const time = this.origin + stepOffset(this.step, this.tempo);
      if (time > now + LOOKAHEAD_SECONDS) return;
      // After a long stall, skip what is already in the past instead of playing it all at once.
      if (time > now - 0.05) this.onStep(this.step, time, 60 / this.tempo.bpm / 4);
      this.step++;
    }
  }
}
