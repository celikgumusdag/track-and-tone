import * as THREE from 'three';

const FIELD_OF_VIEW = 28;
/** How steeply the camera looks down. */
const ELEVATION = 0.62;
const TARGET = new THREE.Vector3(0, 1.15, 0);
/** Half the width and height of what must stay visible, in scene units. */
const HALF_WIDTH = 5.05;
const HALF_HEIGHT = 5.7;
/** Pixel ratios to try, best first, until the phone keeps up. */
const QUALITY = [2, 1.5, 1.2, 1, 0.75] as const;
const SLOW_FRAME_MS = 27;

/** Shares of the screen hidden from below and from the right. */
export interface Cover {
  bottom: number;
  right: number;
}

export const NOTHING_COVERED: Cover = { bottom: 0, right: 0 };

/** Renderer, camera and the frame loop. */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 120);
  readonly facing = new THREE.Vector3();
  private readonly renderer: THREE.WebGLRenderer;
  private width = 1;
  private height = 1;
  private covered: Cover = NOTHING_COVERED;
  /** Follows `covered` smoothly, so the planet glides into place. */
  private coveredNow: Cover = NOTHING_COVERED;
  private quality = 0;
  private frameMs = 16;
  private last = 0;
  private running = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onFrame: (seconds: number, time: number) => void,
    private readonly onResize: (aspect: number, pixelsPerUnit: number) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  get distance(): number {
    return this.camera.position.distanceTo(TARGET);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  /** Stops on the current picture. */
  freeze(): void {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }

  cover(cover: Cover): void {
    this.covered = cover;
  }

  resize(): void {
    this.width = Math.max(1, this.canvas.clientWidth);
    this.height = Math.max(1, this.canvas.clientHeight);
    const ratio = Math.min(window.devicePixelRatio, QUALITY[this.quality] ?? 1);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.aim();
    const tan = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    this.onResize(this.width / this.height, (this.height * ratio) / (2 * tan));
    if (!this.running) this.renderer.render(this.scene, this.camera);
  }

  /** Screen position in CSS pixels. */
  toScreen(point: THREE.Vector3): THREE.Vector2 {
    const { x, y } = point.clone().project(this.camera);
    return new THREE.Vector2(((x + 1) / 2) * this.width, ((1 - y) / 2) * this.height);
  }

  /** Size in CSS pixels of one scene unit at a point. */
  unitAt(point: THREE.Vector3): number {
    const depth = point.distanceTo(this.camera.position);
    const tan = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    return this.height / (2 * tan * depth);
  }

  rayAt(x: number, y: number): THREE.Raycaster {
    const ray = new THREE.Raycaster();
    const point = new THREE.Vector2((x / this.width) * 2 - 1, 1 - (y / this.height) * 2);
    ray.setFromCamera(point, this.camera);
    return ray;
  }

  /** The point in the scene behind a screen position given as shares of width and height. */
  pointAt(x: number, y: number, distance: number): THREE.Vector3 {
    const { ray } = this.rayAt(x * this.width, y * this.height);
    return ray.at(distance, new THREE.Vector3());
  }

  get size(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  private frame(now: number): void {
    const elapsed = now - this.last;
    this.last = now;
    // A long gap means the page was away; carry on as if nothing happened.
    const seconds = Math.min(elapsed, 60) / 1000;
    this.watchSpeed(elapsed);
    this.followCover(seconds);
    this.onFrame(seconds, now / 1000);
    this.renderer.render(this.scene, this.camera);
  }

  private followCover(seconds: number): void {
    const { covered: to, coveredNow: from } = this;
    if (Math.abs(to.bottom - from.bottom) + Math.abs(to.right - from.right) < 0.0005) return;
    this.coveredNow = {
      bottom: THREE.MathUtils.damp(from.bottom, to.bottom, 5, seconds),
      right: THREE.MathUtils.damp(from.right, to.right, 5, seconds),
    };
    this.aim();
  }

  private aim(): void {
    const { camera, width, height, coveredNow } = this;
    const tan = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const aspect = width / height;
    const distance = Math.max(
      HALF_WIDTH / (tan * aspect * (1 - coveredNow.right)),
      HALF_HEIGHT / (tan * (1 - coveredNow.bottom)),
    );
    camera.position
      .set(0, Math.sin(ELEVATION), Math.cos(ELEVATION))
      .multiplyScalar(distance + 4)
      .add(TARGET);
    camera.lookAt(TARGET);
    camera.aspect = aspect;
    // On a tall screen the planet sits a little below the middle and leaves room for the sky.
    const spare = Math.max(0, 1 - (HALF_HEIGHT / HALF_WIDTH) * aspect);
    const down = spare * 0.09 * Math.max(0, 1 - coveredNow.bottom * 4);
    // Behind the ticket only the planet's empty underside may disappear.
    const tuck = Math.min(coveredNow.bottom, 0.5) * 0.17;
    const shiftY = (coveredNow.bottom / 2 - down - tuck) * height;
    const shiftX = (coveredNow.right / 2) * width;
    camera.setViewOffset(width, height, shiftX, shiftY, width, height);
    camera.updateMatrixWorld();
    this.facing.copy(camera.position).sub(TARGET).setY(0).normalize();
  }

  private watchSpeed(elapsed: number): void {
    // Longer gaps are a hidden page, not a slow phone.
    if (elapsed > 1000) return;
    this.frameMs += (elapsed - this.frameMs) * 0.02;
    const canDrop = this.quality < QUALITY.length - 1;
    if (this.frameMs > SLOW_FRAME_MS && canDrop) {
      this.quality++;
      this.frameMs = 16;
      this.resize();
    }
  }
}
