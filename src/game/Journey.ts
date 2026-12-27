import * as THREE from 'three';
import type { WaitingSpot } from '../scene/ground';
import { Planet } from '../scene/Planet';
import { Route, type RoutePlan } from '../scene/route';
import { SHADOW_REACH } from '../scene/Sky';
import { SkyTrack } from '../scene/SkyTrack';
import type { Train } from '../scene/Train';
import type { World } from '../world/worlds';

const TAU = Math.PI * 2;
/** Seconds until the track has reached the next world. */
const LAYING_SECONDS = 3.4;
/** The next world shows first, so it is clear where the track is going. */
const LAYING_DELAY = 0.7;
/** The engine waits this far before the switch, in radians. */
const HALT = 0.3;

/** What the camera looks at, how far back it stands and how far shadows reach. */
interface Shot {
  center: THREE.Vector3;
  reach: number;
  light: THREE.Vector3;
  shadow: number;
}

const home = (): Shot => ({
  center: new THREE.Vector3(),
  reach: 1,
  light: new THREE.Vector3(),
  shadow: SHADOW_REACH,
});

type Phase = 'none' | 'laying' | 'crossing';

/**
 * Which way the next world lies: up and away on a tall screen, to the right on a
 * wide one. The train leaves at the first chance it has not nearly passed.
 */
export function planRoute(aspect: number, angle: number): RoutePlan {
  const wide = THREE.MathUtils.smoothstep(aspect, 0.8, 1.3);
  const turn = THREE.MathUtils.lerp(1.35, 0.45, wide);
  const laps = Math.ceil((angle + HALT + 0.15 - turn) / TAU);
  return { leave: turn + laps * TAU, distance: 21, climb: THREE.MathUtils.lerp(3.5, 1.5, wide) };
}

/** The trip from one world to the next: the track grows, the train crosses, the old world goes. */
export class Journey {
  readonly group = new THREE.Group();
  /** The world the train is heading for. After the landing, the one it came from. */
  planet = new Planet();
  private readonly track = new SkyTrack();
  private phase: Phase = 'none';
  private route: Route | null = null;
  private halt = 0;
  private overview = 1;
  private seconds = 0;
  private grown = 0;
  private gone = 0;
  private wanted = home();
  /** Follows `wanted`, and `now` follows it, so the camera starts and stops gently. */
  private follow = home();
  private now = home();

  constructor(private readonly train: Train) {
    this.planet.group.visible = false;
    this.group.add(this.track.group);
  }

  get shot(): Readonly<Shot> {
    return this.now;
  }

  get active(): boolean {
    return this.phase !== 'none';
  }

  /** Where the engine waits for the whistle. */
  get haltAngle(): number {
    return this.halt;
  }

  get laid(): boolean {
    return this.phase === 'laying' && this.grown >= this.track.size + 4;
  }

  /** Share of the way between the worlds that the engine has covered. */
  get progress(): number {
    if (!this.route) return 0;
    return THREE.MathUtils.clamp(this.route.past(this.train.angle) / this.route.length, 0, 1);
  }

  /** True once the whole train is on the next planet. */
  get landed(): boolean {
    return (
      this.phase === 'crossing' &&
      this.route !== null &&
      this.route.past(this.train.tail) > this.route.length + 0.4
    );
  }

  /** `viewFor` tells how far back the camera must stand to show both worlds. */
  begin(
    plan: RoutePlan,
    from: World,
    to: World,
    spots: readonly WaitingSpot[],
    viewFor: (offset: THREE.Vector3) => number,
  ): void {
    this.phase = 'laying';
    this.route = new Route(plan);
    this.halt = plan.leave - HALT;
    this.overview = viewFor(this.route.offset);
    this.seconds = 0;
    this.grown = 0;
    this.gone = 0;
    this.track.plan(this.route, from, to);
    this.planet.setWorld(to, spots);
    this.planet.group.position.copy(this.route.offset);
    this.planet.group.scale.setScalar(0.001);
    this.planet.group.visible = true;
    this.train.route = this.route;
  }

  depart(): void {
    if (this.phase === 'laying') this.phase = 'crossing';
  }

  /**
   * Moves the origin to the new planet, so everything else can go on as if the
   * train had always been there. Returns how far things moved.
   */
  land(from: Planet): THREE.Vector3 {
    const shift = this.route?.offset.clone().negate() ?? new THREE.Vector3();
    if (this.route) this.train.angle = this.route.landed(this.train.angle);
    this.train.route = null;
    this.route = null;
    this.phase = 'none';
    this.planet = from;
    from.group.visible = false;
    this.track.group.position.add(shift);
    for (const shot of [this.follow, this.now]) {
      shot.center.add(shift);
      shot.light.add(shift);
    }
    this.wanted = home();
    return shift;
  }

  /** Back to one planet at once, wherever the train was. */
  reset(): void {
    this.phase = 'none';
    this.route = null;
    this.train.route = null;
    this.planet.group.visible = false;
    this.track.hide();
    this.wanted = home();
    this.follow = home();
    this.now = home();
  }

  update(seconds: number, from: Planet): void {
    this.seconds += seconds;
    if (this.route) this.travel(this.route, seconds, from);
    else if (this.track.group.visible) {
      // The last pieces fall away behind the train.
      this.gone += seconds * 16;
      this.track.show(this.grown, this.gone);
      if (this.gone > this.track.size + 12) this.track.hide();
    }
    glide(this.follow, this.wanted, 3.2, seconds);
    glide(this.now, this.follow, 3.2, seconds);
  }

  /** The piece that has just been laid, while the track grows. */
  get head(): { index: number; position: THREE.Vector3; share: number } | null {
    if (this.phase !== 'laying' || this.grown <= 0 || this.grown > this.track.size) return null;
    const index = Math.floor(this.grown);
    return { index, position: this.track.head(index), share: index / this.track.size };
  }

  private travel(route: Route, seconds: number, from: Planet): void {
    const { offset } = route;
    const { planet, wanted } = this;
    const come = Math.min(1, this.seconds / 1.1);
    planet.group.scale.setScalar(Math.max(0.001, 1 - (1 - come) ** 3 * (1 + 2.2 * come)));
    const middle = offset.clone().multiplyScalar(0.5);
    // Both worlds stay in the light until the train has landed.
    wanted.light.copy(middle);
    wanted.shadow = offset.length() / 2 + SHADOW_REACH;

    if (this.phase === 'laying') {
      const share = Math.max(0, this.seconds - LAYING_DELAY) / LAYING_SECONDS;
      this.grown = Math.min(1, share) * (this.track.size + 4);
      wanted.center.copy(middle);
      wanted.reach = this.overview;
    } else {
      const { progress } = this;
      const near = THREE.MathUtils.smoothstep(progress, 0.62, 1);
      // The planet's middle is lower than the track on it.
      const engine = this.train.enginePosition().add(new THREE.Vector3(0, -3, 0));
      wanted.center.copy(engine).lerp(offset, near);
      wanted.reach = THREE.MathUtils.lerp(1 + (this.overview - 1) * 0.45, 1, near);
      const behind = route.past(this.train.tail);
      this.gone = Math.max(this.gone, (behind - 2) / (route.length / this.track.size));
      if (behind > 4) {
        const size = THREE.MathUtils.damp(from.group.scale.x, 0, 1.6, seconds);
        from.group.scale.setScalar(Math.max(0.001, size));
      }
    }
    this.track.show(this.grown, this.gone);
  }
}

function glide(shot: Shot, to: Shot, rate: number, seconds: number): void {
  const share = 1 - Math.exp(-rate * seconds);
  shot.center.lerp(to.center, share);
  shot.light.lerp(to.light, share);
  shot.reach += (to.reach - shot.reach) * share;
  shot.shadow += (to.shadow - shot.shadow) * share;
}
