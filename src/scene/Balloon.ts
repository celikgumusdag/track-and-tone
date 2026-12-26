import * as THREE from 'three';
import type { World } from '../world/worlds';
import { ShapeBuilder, toyMesh } from './shapes';

/** A hot-air balloon in the colors of the next world. Touching it takes everyone there. */
export class Balloon {
  readonly group = new THREE.Group();
  private readonly mesh = toyMesh(new THREE.BufferGeometry(), false);
  private wiggle = 0;
  private lift = 0;

  constructor() {
    this.group.add(this.mesh);
  }

  setNextWorld(world: World): void {
    const [main, stripe] = world.balloon;
    const s = new ShapeBuilder();
    s.ball(main, { at: [0, 0.35, 0], scale: [0.98, 1.08, 0.98] }, 24);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.26;
      const at = [Math.cos(angle) * 0.42, 0.35, Math.sin(angle) * 0.42] as const;
      s.ball(stripe, { at, turn: [0, -angle, 0], scale: [0.6, 1.03, 0.2] }, 16);
    }
    s.cone(main, 0.42, 0.5, { at: [0, -0.72, 0], turn: [Math.PI, 0, 0] }, 18);
    for (const [x, z] of [
      [-0.2, 0.2],
      [0.2, 0.2],
      [-0.2, -0.2],
      [0.2, -0.2],
    ] as const) {
      s.tube('#7a4a2d', 0.014, 0.014, 0.42, { at: [x, -1.06, z] }, 5);
    }
    s.box('#c9803f', [0.56, 0.4, 0.56], { at: [0, -1.42, 0] }, 0.09).box(
      '#ffd75e',
      [0.62, 0.1, 0.62],
      { at: [0, -1.22, 0] },
      0.04,
    );
    this.mesh.geometry.dispose();
    this.mesh.geometry = s.build();
  }

  center(): THREE.Vector3 {
    return this.group.getWorldPosition(new THREE.Vector3());
  }

  callAttention(): void {
    this.wiggle = 1;
  }

  flyAway(): void {
    this.lift = 1;
  }

  update(seconds: number, time: number, anchor: THREE.Vector3, size: number): void {
    this.wiggle = Math.max(0, this.wiggle - seconds * 0.7);
    this.lift = Math.max(0, this.lift - seconds * 0.7);
    this.group.position.copy(anchor);
    this.group.position.y +=
      (Math.sin(time * 0.9) * 0.14 + Math.sin(this.lift * Math.PI) * 3) * size;
    this.group.rotation.z =
      Math.sin(time * 0.7) * 0.06 + Math.sin(this.wiggle * 26) * this.wiggle * 0.3;
    this.group.rotation.y = time * 0.25;
    this.group.scale.setScalar(size * (1 + Math.sin(this.wiggle * Math.PI) * 0.18));
  }
}
