/** What happens now. The child acts in `board` and `whistle`; there is never more than one thing. */
export type GuideStep =
  | 'board'
  | 'whistle'
  | 'ride'
  | 'concert'
  /** The track grows to the next world. */
  | 'track'
  /** The train crosses to the next world. */
  | 'travel'
  /** The train rolls to the first station of a new world. */
  | 'arrive';

/** Leads through a world: an animal gets on, the whistle sends the train on, and so on. */
export class Guide {
  private at = 0;

  constructor(
    private readonly stops: number,
    private now: GuideStep = 'board',
  ) {}

  get step(): GuideStep {
    return this.now;
  }

  /** The station where the train stands, or that it has just left. */
  get stop(): number {
    return this.at;
  }

  private get atLastStop(): boolean {
    return this.at === this.stops - 1;
  }

  /** The last animal starts the concert, any other one waits for the whistle. */
  boarded(): void {
    if (this.now === 'board') this.now = this.atLastStop ? 'concert' : 'whistle';
  }

  /** Returns whether the train leaves: for the next station, or for the next world. */
  whistle(): boolean {
    if (this.now !== 'whistle') return false;
    this.now = this.atLastStop ? 'travel' : 'ride';
    return true;
  }

  arrived(): void {
    if (this.now === 'ride') this.at++;
    else if (this.now !== 'arrive') return;
    this.now = 'board';
  }

  concertOver(): void {
    if (this.now === 'concert') this.now = 'track';
  }

  trackLaid(): void {
    if (this.now === 'track') this.now = 'whistle';
  }
}
