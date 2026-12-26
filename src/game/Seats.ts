/** Who sits where on the train. */
export class Seats {
  private readonly places: (string | null)[];
  /** Everyone on board, longest ride first. */
  private readonly order: string[] = [];

  constructor(count: number) {
    this.places = Array.from({ length: count }, () => null);
  }

  get riders(): readonly string[] {
    return this.order;
  }

  get full(): boolean {
    return this.places.every((id) => id !== null);
  }

  indexOf(id: string): number {
    return this.places.indexOf(id);
  }

  /** Takes the first free seat. On a full train the longest rider gives up theirs. */
  board(id: string): { seat: number; evicted: string | null } {
    const current = this.indexOf(id);
    if (current >= 0) return { seat: current, evicted: null };
    const evicted = this.full ? (this.order[0] ?? null) : null;
    if (evicted) this.leave(evicted);
    const seat = this.places.indexOf(null);
    this.places[seat] = id;
    this.order.push(id);
    return { seat, evicted };
  }

  leave(id: string): void {
    const seat = this.indexOf(id);
    if (seat < 0) return;
    this.places[seat] = null;
    this.order.splice(this.order.indexOf(id), 1);
  }

  clear(): void {
    this.places.fill(null);
    this.order.length = 0;
  }
}
