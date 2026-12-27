import * as THREE from 'three';
import { type View, WHOLE } from '../game/PinchView';
import { Quality } from './quality';
import { createReflections } from './shapes';

const FIELD_OF_VIEW = 28;
/** How steeply the camera looks down. */
const ELEVATION = 0.62;
/** Middle of the picture, seen from the middle of a planet. */
const TARGET = new THREE.Vector3(0, 1.15, 0);
/** Half the width and height of what must stay visible, in scene units. */
const HALF_WIDTH = 4.75;
const HALF_HEIGHT = 5.4;
/** Shares of the screen hidden from below and from the right. */
export interface Cover {
  bottom: number;
  right: number;
}

export const NOTHING_COVERED: Cover = { bottom: 0, right: 0 };

/** Renderer, camera and the frame loop. */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 180);
  readonly facing = new THREE.Vector3();
  private readonly renderer: THREE.WebGLRenderer;
  private width = 1;
  private height = 1;
  private covered: Cover = NOTHING_COVERED;
  /** Follows `covered` smoothly, so the planet glides into place. */
  private coveredNow: Cover = NOTHING_COVERED;
  private view: View = WHOLE;
  /** How far the camera has walked around the planet, in radians. */
  private orbit = 0;
  /** What the camera looks at, and how much further back than usual it stands. */
  private readonly target = TARGET.clone();
  private reach = 1;
  private readonly quality = new Quality();
  private last = 0;
  private running = false;
  private evenFrame = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onFrame: (seconds: number, time: number) => void,
    /** Reports the shape of the screen and the pixels per scene unit at distance 1. */
    private readonly onAim: (aspect: number, pixelsPerUnit: number) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene.environment = createReflections(this.renderer);
    this.scene.environmentIntensity = 0.42;
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  get distance(): number {
    return this.camera.position.distanceTo(this.target);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.draw(now));
  }

  /** Stops on the current picture. */
  freeze(): void {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }

  cover(cover: Cover): void {
    this.covered = cover;
  }

  /** Walks the camera around the planet. */
  turnTo(orbit: number): void {
    if (Math.abs(orbit - this.orbit) < 0.0002) return;
    this.orbit = orbit;
    this.aim();
  }

  /** Follows a trip: `center` takes the place of the middle of the planet. */
  frame(center: THREE.Vector3, reach: number): void {
    const target = center.clone().add(TARGET);
    if (Math.abs(reach - this.reach) < 0.0002 && target.distanceTo(this.target) < 0.001) return;
    this.target.copy(target);
    this.reach = reach;
    this.aim();
  }

  /** How far back the camera must stand to show two planets this far apart. */
  viewFor(offset: THREE.Vector3): number {
    const aspect = this.width / this.height;
    const across = Math.abs(offset.x) / 2 + HALF_WIDTH;
    const up = offset.y * Math.cos(ELEVATION) - offset.z * Math.sin(ELEVATION);
    const usual = Math.max(HALF_WIDTH / aspect, HALF_HEIGHT);
    return Math.max(1, across / aspect / usual, (Math.abs(up) / 2 + HALF_HEIGHT) / usual);
  }

  get aspect(): number {
    return this.width / this.height;
  }

  /** Shows a part of the picture in full sharpness. */
  look(view: View): void {
    if (view === this.view) return;
    this.view = view;
    this.aim();
  }

  resize(): void {
    this.width = Math.max(1, this.canvas.clientWidth);
    this.height = Math.max(1, this.canvas.clientHeight);
    this.quality.fit(this.width, this.height, window.devicePixelRatio);
    this.renderer.setPixelRatio(this.quality.ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.aim();
    this.renderer.shadowMap.needsUpdate = true;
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
    return (this.height * this.view.zoom) / (2 * tan * depth);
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

  private draw(now: number): void {
    const elapsed = now - this.last;
    this.last = now;
    // A long gap means the page was away; carry on as if nothing happened.
    const seconds = Math.min(elapsed, 60) / 1000;
    if (this.quality.watch(elapsed)) this.resize();
    this.followCover(seconds);
    this.onFrame(seconds, now / 1000);
    // Shadows at half the speed look the same and leave time for more pixels.
    this.evenFrame = !this.evenFrame;
    this.renderer.shadowMap.needsUpdate = this.evenFrame;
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
      .set(
        Math.sin(this.orbit) * Math.cos(ELEVATION),
        Math.sin(ELEVATION),
        Math.cos(this.orbit) * Math.cos(ELEVATION),
      )
      .multiplyScalar(distance * this.reach + 4)
      .add(this.target);
    camera.lookAt(this.target);
    camera.aspect = aspect;
    // On a tall screen the planet sits a little below the middle and leaves room for the sky.
    const spare = Math.max(0, 1 - (HALF_HEIGHT / HALF_WIDTH) * aspect);
    const down = spare * 0.09 * Math.max(0, 1 - coveredNow.bottom * 4);
    // Behind the ticket only the planet's empty underside may disappear.
    const tuck = Math.min(coveredNow.bottom, 0.5) * 0.17;
    const shiftY = (coveredNow.bottom / 2 - down - tuck) * height;
    const shiftX = (coveredNow.right / 2) * width;
    const { zoom, x, y } = this.view;
    camera.setViewOffset(width, height, shiftX + x, shiftY + y, width / zoom, height / zoom);
    camera.updateMatrixWorld();
    const pixels = (height * this.renderer.getPixelRatio() * zoom) / (2 * tan);
    this.onAim(aspect, pixels);
    this.facing.copy(camera.position).sub(this.target).setY(0).normalize();
  }
}
