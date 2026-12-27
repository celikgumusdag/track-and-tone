import * as THREE from 'three';
import { SEAT_COUNT } from '../world/worlds';
import { orient, stationAngle, uprightAt } from './ground';
import { circleAt, type Route } from './route';
import { ShapeBuilder, toyMesh } from './shapes';

/** How much larger than modelled the train is drawn. */
export const TRAIN_SIZE = 1.25;
/** Radians between two cars. */
const SPACING = 0.61;
const WAGON_COLORS = ['#ffc93c', '#13a08c', '#ff7fa8', '#2d9cdb', '#8b5bd1'] as const;
const WHEEL_SPIN = 9;

interface Car {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  /** 1 right after a tap, then falls to 0. */
  jolt: number;
  /** Follows the notes of the animal on board. */
  pulse: number;
}

export interface Seat {
  position: THREE.Vector3;
  up: THREE.Vector3;
}

/** Position of the locomotive that puts the wagon for this stop's animal right at the station. */
export function parkedAngle(stop: number): number {
  return stationAngle(stop) + (stop + 1) * SPACING;
}

/** A toy locomotive with one open wagon per seat. */
export class Train {
  readonly group = new THREE.Group();
  /** Position of the locomotive around the planet. */
  angle = -0.9;
  /** Set while the track leads on to another planet. */
  route: Route | null = null;
  private readonly engine: Car;
  private readonly wagons: Car[];
  private readonly lamp: THREE.Mesh;
  private readonly wheelGeometry = buildWheel();

  constructor() {
    this.engine = this.createCar(buildEngine(), [-0.42, 0.02, 0.44]);
    this.wagons = WAGON_COLORS.slice(0, SEAT_COUNT).map((color) =>
      this.createCar(buildWagon(color), [-0.44, 0.44]),
    );
    this.lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 9),
      new THREE.MeshBasicMaterial({ color: '#fff2b0' }),
    );
    this.lamp.position.set(0, 0.78, 0.86);
    this.engine.group.add(this.lamp);
  }

  /** Position of the last wagon. */
  get tail(): number {
    return this.angle - this.wagons.length * SPACING;
  }

  update(seconds: number, speed: number, beat: number): void {
    this.angle += seconds * speed;
    this.place(this.engine, this.angle, seconds, speed, beat);
    this.wagons.forEach((wagon, i) => {
      this.place(wagon, this.angle - (i + 1) * SPACING, seconds, speed, beat - (i + 1) * 0.12);
    });
  }

  /** The place on a wagon where an animal sits. */
  seat(index: number): Seat {
    const wagon = this.wagons[index];
    if (!wagon) throw new Error(`The train has no seat ${index}`);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(wagon.group.quaternion);
    return { position: wagon.group.position.clone().addScaledVector(up, 0.42 * TRAIN_SIZE), up };
  }

  /** Top of the chimney, where the steam comes out. */
  chimney(): Seat {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.engine.group.quaternion);
    return { position: this.engine.group.localToWorld(new THREE.Vector3(0, 1.5, 0.45)), up };
  }

  enginePosition(): THREE.Vector3 {
    return this.engine.group.localToWorld(new THREE.Vector3(0, 0.7, 0));
  }

  joltEngine(): void {
    this.engine.jolt = 1;
  }

  joltWagon(index: number): void {
    const wagon = this.wagons[index];
    if (wagon) wagon.jolt = 1;
  }

  pulseWagon(index: number, strength: number): void {
    const wagon = this.wagons[index];
    if (wagon) wagon.pulse = Math.max(wagon.pulse, strength);
  }

  private createCar(body: THREE.BufferGeometry, axles: readonly number[]): Car {
    const group = new THREE.Group();
    group.add(toyMesh(body));
    const wheels = axles.map((z) => {
      const wheel = toyMesh(this.wheelGeometry);
      wheel.position.set(0, 0.2, z);
      group.add(wheel);
      return wheel;
    });
    this.group.add(group);
    return { group, wheels, jolt: 0, pulse: 0 };
  }

  private place(car: Car, angle: number, seconds: number, speed: number, beat: number): void {
    const { position, normal, forward } = this.route?.at(angle) ?? circleAt(angle);
    car.jolt = Math.max(0, car.jolt - seconds * 2.6);
    car.pulse = THREE.MathUtils.damp(car.pulse, 0, 10, seconds);
    const bounce = Math.abs(Math.sin(beat * Math.PI)) * 0.045 + Math.sin(car.jolt * Math.PI) * 0.34;
    const up = uprightAt(normal, 0.4);
    car.group.position.copy(position).addScaledVector(normal, 0.17 + bounce);
    car.group.quaternion.copy(orient(up, forward));
    const squash = Math.sin(car.jolt * Math.PI * 3) * 0.1 * car.jolt + car.pulse * 0.055;
    car.group.scale.set(1 + squash, 1 - squash, 1 + squash).multiplyScalar(TRAIN_SIZE);
    for (const wheel of car.wheels) wheel.rotation.x += seconds * speed * WHEEL_SPIN * 2;
  }
}

function buildWheel(): THREE.BufferGeometry {
  const s = new ShapeBuilder();
  for (const side of [-1, 1]) {
    const across = [0, 0, Math.PI / 2] as const;
    s.tube('#2f3e63', 0.22, 0.22, 0.1, { at: [side * 0.42, 0, 0], turn: across });
    s.tube('#ffd75e', 0.1, 0.1, 0.12, { at: [side * 0.43, 0, 0], turn: across }, 10);
    s.box('#ffffff', [0.02, 0.3, 0.05], { at: [side * 0.485, 0, 0] }, 0.008);
  }
  return s.build();
}

/** Front is +z. */
function buildEngine(): THREE.BufferGeometry {
  const red = '#e5412d';
  const teal = '#12677a';
  const gold = '#ffc53a';
  const along = [Math.PI / 2, 0, 0] as const;
  return new ShapeBuilder()
    .box('#2f3e63', [0.78, 0.18, 1.6], { at: [0, 0.3, 0] })
    .tube(red, 0.4, 0.4, 0.98, { at: [0, 0.76, 0.3], turn: along }, 24)
    .tube(gold, 0.42, 0.42, 0.08, { at: [0, 0.76, 0.12], turn: along }, 24)
    .tube(gold, 0.42, 0.42, 0.08, { at: [0, 0.76, 0.56], turn: along }, 24)
    .tube('#2f3e63', 0.36, 0.4, 0.07, { at: [0, 0.76, 0.81], turn: along }, 24)
    .box(teal, [0.86, 0.95, 0.62], { at: [0, 0.82, -0.44] }, 0.1)
    .box('#cdeef5', [0.88, 0.32, 0.3], { at: [0, 1, -0.44] }, 0.05)
    .box(gold, [1.02, 0.12, 0.84], { at: [0, 1.36, -0.44] }, 0.06)
    .tube('#2f3e63', 0.11, 0.11, 0.3, { at: [0, 1.2, 0.45] })
    .tube(gold, 0.21, 0.12, 0.2, { at: [0, 1.42, 0.45] })
    .dome(gold, { at: [0, 1.1, 0.06], scale: [0.17, 0.2, 0.17] })
    .cone(
      gold,
      0.36,
      0.34,
      { at: [0, 0.26, 0.92], turn: [0.5, Math.PI / 4, 0], scale: [1.1, 1, 0.8] },
      4,
    )
    .build();
}

function buildWagon(color: string): THREE.BufferGeometry {
  return new ShapeBuilder()
    .box('#2f3e63', [0.72, 0.14, 1.46], { at: [0, 0.3, 0] })
    .box(color, [1.04, 0.1, 1.3], { at: [0, 0.4, 0] })
    .box(color, [0.12, 0.46, 1.3], { at: [0.48, 0.62, 0] })
    .box(color, [0.12, 0.46, 1.3], { at: [-0.48, 0.62, 0] })
    .box(color, [1.04, 0.46, 0.12], { at: [0, 0.62, 0.6] })
    .box(color, [1.04, 0.46, 0.12], { at: [0, 0.62, -0.6] })
    .box('#ffffff', [1.12, 0.09, 1.4], { at: [0, 0.5, 0] }, 0.04)
    .tube('#2f3e63', 0.05, 0.05, 0.5, { at: [0, 0.3, 0.86], turn: [Math.PI / 2, 0, 0] }, 8)
    .build();
}
