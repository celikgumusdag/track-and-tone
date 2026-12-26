export interface Point {
  x: number;
  y: number;
}

/** The part of the picture that is shown: magnification and top left corner in pixels. */
export interface View {
  zoom: number;
  x: number;
  y: number;
}

/** Only a little closer, so a small child cannot get lost. */
export const MAX_ZOOM = 1.9;
export const WHOLE: View = { zoom: 1, x: 0, y: 0 };

/** Fingers must move apart by this much before it counts as a pinch and not two taps. */
const START_DISTANCE = 14;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Follows two fingers: the spot between them stays between them. */
export class PinchView {
  view: View = WHOLE;
  private grip: { spread: number; zoom: number; spot: Point } | null = null;
  /** True from the moment two fingers really pinch until they are lifted. */
  pinching = false;

  begin(a: Point, b: Point): void {
    const center = middle(a, b);
    const { zoom, x, y } = this.view;
    this.pinching = false;
    this.grip = {
      spread: Math.max(20, distance(a, b)),
      zoom,
      spot: { x: x + center.x / zoom, y: y + center.y / zoom },
    };
  }

  move(a: Point, b: Point, width: number, height: number): void {
    const { grip } = this;
    if (!grip) return;
    const spread = distance(a, b);
    if (Math.abs(spread - grip.spread) > START_DISTANCE) this.pinching = true;
    if (!this.pinching) return;
    const zoom = Math.min(MAX_ZOOM, Math.max(1, grip.zoom * (spread / grip.spread)));
    const center = middle(a, b);
    this.view = clampView(
      { zoom, x: grip.spot.x - center.x / zoom, y: grip.spot.y - center.y / zoom },
      width,
      height,
    );
  }

  end(): void {
    this.grip = null;
    this.pinching = false;
  }

  /** Glides back to the whole planet. `share` is how much of the way to go in this step. */
  relax(share: number): void {
    const { zoom, x, y } = this.view;
    if (zoom === 1) return;
    const rest = 1 - share;
    const next = 1 + (zoom - 1) * rest;
    this.view = next < 1.002 ? WHOLE : { zoom: next, x: x * rest, y: y * rest };
  }

  reset(): void {
    this.end();
    this.view = WHOLE;
  }
}

/** Keeps the visible part inside the picture. */
function clampView({ zoom, x, y }: View, width: number, height: number): View {
  return {
    zoom,
    x: Math.min(width - width / zoom, Math.max(0, x)),
    y: Math.min(height - height / zoom, Math.max(0, y)),
  };
}
