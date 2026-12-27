/** What the child does next. There is never more than one thing. */
export type GuideStep = 'board' | 'whistle' | 'ride' | 'concert' | 'balloon';

/** Leads through a world: an animal gets on, the whistle sends the train on, and so on. */
export class Guide {
  private now: GuideStep = 'board';
  private at = 0;

  constructor(private readonly stops: number) {}

  get step(): GuideStep {
    return this.now;
  }

  /** The station where the train stands, or that it has just left. */
  get stop(): number {
    return this.at;
  }

  /** The last animal starts the concert, any other one waits for the whistle. */
  boarded(): void {
    if (this.now === 'board') this.now = this.at === this.stops - 1 ? 'concert' : 'whistle';
  }

  /** Returns whether the train leaves. */
  whistle(): boolean {
    if (this.now !== 'whistle') return false;
    this.now = 'ride';
    return true;
  }

  arrived(): void {
    if (this.now !== 'ride') return;
    this.at++;
    this.now = 'board';
  }

  concertOver(): void {
    if (this.now === 'concert') this.now = 'balloon';
  }
}
