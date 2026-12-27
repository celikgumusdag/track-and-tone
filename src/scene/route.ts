import * as THREE from 'three';
import { spotAt, TRACK_RADIUS } from './ground';

const UP = new THREE.Vector3(0, 1, 0);
const SAMPLES = 240;
/** Share of the crossing in which the track levels out from the slope of a planet. */
const LEVEL_OUT = 0.2;

export interface TrackPoint {
  position: THREE.Vector3;
  /** Straight out of the track. */
  normal: THREE.Vector3;
  forward: THREE.Vector3;
}

/** The round track of a planet at the origin. */
export function circleAt(angle: number): TrackPoint {
  return {
    ...spotAt(angle, TRACK_RADIUS),
    forward: new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)),
  };
}

export interface RoutePlan {
  /** Where the train leaves the round track. */
  leave: number;
  distance: number;
  climb: number;
}

/**
 * The way between two planets: off the round track, over a hill in the sky and
 * onto the same place of the next planet's track, without a kink on either side.
 */
export class Route {
  /** From the middle of this planet to the middle of the next one. */
  readonly offset: THREE.Vector3;
  readonly length: number;
  private readonly start: TrackPoint;
  private readonly side: THREE.Vector3;
  /** Way covered at each sample, to drive at an even speed. */
  private readonly covered: number[] = [0];

  constructor(private readonly plan: RoutePlan) {
    this.start = circleAt(plan.leave);
    this.side = this.start.forward.clone().cross(UP);
    this.offset = this.start.forward.clone().multiplyScalar(plan.distance).setY(plan.climb);
    let last = this.curve(0);
    let length = 0;
    for (let i = 1; i <= SAMPLES; i++) {
      const point = this.curve(i / SAMPLES);
      length += point.distanceTo(last);
      this.covered.push(length);
      last = point;
    }
    this.length = length;
  }

  /** How far a car at this angle is past the switch, in scene units. */
  past(angle: number): number {
    return (angle - this.plan.leave) * TRACK_RADIUS;
  }

  /** The same place on the next planet's own round track. */
  landed(angle: number): number {
    return angle - this.length / TRACK_RADIUS;
  }

  /** Works for the whole trip: the angle simply keeps growing. */
  at(angle: number): TrackPoint {
    const past = this.past(angle);
    if (past <= 0) return circleAt(angle);
    if (past < this.length) return this.crossing(past);
    const point = circleAt(this.landed(angle));
    point.position.add(this.offset);
    return point;
  }

  /** A point on the part between the planets, by the way covered. */
  crossing(way: number): TrackPoint {
    const share = this.shareAt(way);
    const step = 0.002;
    const forward = this.curve(Math.min(1, share + step))
      .sub(this.curve(Math.max(0, share - step)))
      .normalize();
    const tilt = 1 - THREE.MathUtils.smoothstep(Math.min(share, 1 - share), 0, LEVEL_OUT);
    const normal = UP.clone().lerp(this.start.normal, tilt);
    normal.addScaledVector(forward, -normal.dot(forward)).normalize();
    return { position: this.curve(share), normal, forward };
  }

  private curve(share: number): THREE.Vector3 {
    const hill = Math.sin(share * Math.PI) ** 2;
    const point = this.start.position
      .clone()
      .addScaledVector(this.start.forward, this.plan.distance * share)
      .addScaledVector(this.side, Math.sin(share * Math.PI * 2) * hill * 1.5);
    point.y += this.plan.climb * THREE.MathUtils.smootherstep(share, 0, 1) + hill * 2.6;
    return point;
  }

  private shareAt(way: number): number {
    const { covered } = this;
    let low = 0;
    let high = SAMPLES;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((covered[middle] ?? 0) <= way) low = middle;
      else high = middle;
    }
    const from = covered[low] ?? 0;
    const to = covered[high] ?? from;
    return (
      (low + (to > from ? THREE.MathUtils.clamp((way - from) / (to - from), 0, 1) : 0)) / SAMPLES
    );
  }
}
