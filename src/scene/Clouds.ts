import * as THREE from 'three';
import { ShapeBuilder } from './shapes';

/** Distance from the axis, height, starting angle and size. Some drift below the planet. */
const LAYOUT = [
  { reach: 8.6, height: 5.6, angle: 2.6, size: 1 },
  { reach: 9.5, height: 7.8, angle: 3.6, size: 0.75 },
  { reach: 9, height: 3.4, angle: 4.5, size: 0.9 },
  { reach: 7.6, height: -4.4, angle: 0.25, size: 1.25 },
  { reach: 8, height: -6.1, angle: -0.7, size: 1.05 },
  { reach: 7.4, height: -6.6, angle: 1.3, size: 0.9 },
] as const;

export function buildCloud(): THREE.BufferGeometry {
  return new ShapeBuilder()
    .ball('#ffffff', { at: [0, 0, 0], scale: [1, 0.62, 0.6] })
    .ball('#ffffff', { at: [0.85, -0.12, 0.05], scale: [0.72, 0.45, 0.5] })
    .ball('#ffffff', { at: [-0.85, -0.1, 0], scale: [0.7, 0.42, 0.5] })
    .ball('#ffffff', { at: [0.3, 0.34, -0.05], scale: [0.62, 0.52, 0.5] })
    .build();
}

/** Soft clouds that drift around the planet and give the sky some depth. */
export class Clouds {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    emissive: '#ffffff',
    emissiveIntensity: 0.22,
  });

  constructor() {
    const geometry = buildCloud();
    for (const { size } of LAYOUT) {
      const cloud = new THREE.Mesh(geometry, this.material);
      cloud.scale.setScalar(size);
      this.group.add(cloud);
    }
  }

  /** Clouds stay behind and below the planet, whichever side is in front. */
  update(time: number, night: number, orbit: number): void {
    this.group.rotation.y = orbit;
    this.material.emissiveIntensity = 0.22 * (1 - night);
    LAYOUT.forEach(({ reach, height, angle, size }, i) => {
      const cloud = this.group.children[i];
      if (!cloud) return;
      // Swings to and fro, so no cloud ever hides the animals.
      const swing = angle + Math.sin(time * 0.05 + i * 1.7) * 0.28;
      cloud.position.set(
        Math.sin(swing) * reach,
        height + Math.sin(time * 0.4 + i) * 0.12 * size,
        Math.cos(swing) * reach * (height < 0 ? 0.35 : 1),
      );
    });
  }
}
