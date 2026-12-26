import * as THREE from 'three';
import type { World } from '../world/worlds';
import { orient, uprightAt } from './ground';
import { SPROUTS } from './scenery';
import { ShapeBuilder, toyMaterial } from './shapes';

const CAPACITY = 60;
const COLORS = ['#ffffff', '#ffd9e4', '#fff0b8', '#d8ecff', '#e9dcff'] as const;

/** Flowers, cacti, ice and starfish that grow where a child touches the ground. */
export class Sprouts {
  readonly mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), toyMaterial, CAPACITY);
  private readonly items = Array.from({ length: CAPACITY }, () => ({
    age: Number.POSITIVE_INFINITY,
    position: new THREE.Vector3(),
    turn: new THREE.Quaternion(),
    size: 1,
  }));
  private next = 0;

  constructor() {
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.clear();
  }

  setWorld(world: World): void {
    const s = new ShapeBuilder();
    SPROUTS[world.scenery](s);
    this.mesh.geometry.dispose();
    this.mesh.geometry = s.build();
    this.clear();
  }

  grow(position: THREE.Vector3, normal: THREE.Vector3): void {
    const item = this.items[this.next];
    if (!item) return;
    item.age = 0;
    item.position.copy(position);
    const angle = (Math.random() - 0.5) * 1.6;
    item.turn.copy(
      orient(uprightAt(normal, 0.3), new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))),
    );
    item.size = 0.7 + Math.random() * 0.35;
    const color = COLORS[Math.floor(Math.random() * COLORS.length)] ?? COLORS[0];
    this.mesh.setColorAt(this.next, new THREE.Color(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.next = (this.next + 1) % CAPACITY;
  }

  update(seconds: number): void {
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    this.items.forEach((item, i) => {
      if (item.age > 2) return;
      item.age += seconds;
      const t = Math.min(1, item.age * 2);
      // Overshoots a little, like a jack-in-the-box.
      const size = item.size * (1 - Math.exp(-6 * t) * Math.cos(t * 11));
      matrix.compose(item.position, item.turn, scale.setScalar(size));
      this.mesh.setMatrixAt(i, matrix);
      this.mesh.instanceMatrix.needsUpdate = true;
    });
  }

  private clear(): void {
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    this.items.forEach((item, i) => {
      item.age = Number.POSITIVE_INFINITY;
      this.mesh.setMatrixAt(i, hidden);
      this.mesh.setColorAt(i, new THREE.Color('#ffffff'));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
