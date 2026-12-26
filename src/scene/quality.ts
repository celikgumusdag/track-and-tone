/** Pixel ratios to try until the device keeps up. The best one matches the sharpest screens. */
const RATIOS = [3, 2.4, 2, 1.7, 1.5] as const;
/** As many pixels as a 4K screen has; more than that cannot be seen. */
const MOST_PIXELS = 3840 * 2160;
/** Screens with fewer pixels than this per point are drawn finer and scaled down. */
const SUPERSAMPLED = 2.4;
/** Above 30 frames a second is fine; phones saving power run at exactly that. */
const SLOW_FRAME_MS = 40;
const FAST_FRAME_MS = 18;
/** The first frames are slow while sounds are made and shaders compile. */
const WARM_UP_FRAMES = 180;
/** One stall, such as while sounds are made, counts no more than this. */
const LONGEST_COUNTED_MS = 100;
/** This many fast frames in a row earn a sharper picture again. */
const FAST_FRAMES = 600;

/** Watches the frame times and picks how sharp the picture is. */
export class Quality {
  private step = 0;
  /** The sharpest step that has not proved too slow. */
  private best = 0;
  private frameMs = 16;
  private fast = 0;
  private warmUp = WARM_UP_FRAMES;
  private screen = { width: 1, height: 1, density: 1 };

  get ratio(): number {
    return this.ratioAt(this.step);
  }

  fit(width: number, height: number, density: number): void {
    this.screen = { width, height, density };
  }

  /** Takes the time between two frames; true when the picture has to be resized. */
  watch(elapsed: number): boolean {
    // Longer gaps are a hidden page, not a slow device.
    if (elapsed > 1000) return false;
    if (this.warmUp > 0) {
      this.warmUp--;
      return false;
    }
    this.frameMs += (Math.min(elapsed, LONGEST_COUNTED_MS) - this.frameMs) * 0.02;
    this.fast = this.frameMs < FAST_FRAME_MS ? this.fast + 1 : 0;
    if (this.frameMs > SLOW_FRAME_MS) return this.coarser();
    if (this.fast >= FAST_FRAMES) return this.sharper();
    return false;
  }

  private ratioAt(step: number): number {
    const { width, height, density } = this.screen;
    return Math.min(
      RATIOS[step] ?? 1,
      Math.max(density, SUPERSAMPLED),
      Math.sqrt(MOST_PIXELS / (width * height)),
    );
  }

  private coarser(): boolean {
    const now = this.ratio;
    let step = this.step;
    while (step < RATIOS.length - 1 && this.ratioAt(step) >= now) step++;
    if (this.ratioAt(step) >= now) return false;
    this.step = step;
    this.best = step;
    this.restart();
    return true;
  }

  private sharper(): boolean {
    this.restart();
    if (this.step <= this.best) return false;
    this.step--;
    return true;
  }

  private restart(): void {
    this.frameMs = 16;
    this.fast = 0;
  }
}
