import * as THREE from 'three';
import type { World } from '../world/worlds';
import { ShapeBuilder, toyMesh } from './shapes';

const COUNT = 6;

interface Style {
  colors: readonly string[];
  /** Butterflies flutter low and fast, birds glide high and slow. */
  kind: 'butterfly' | 'bird' | 'fish';
}

const STYLES: Record<World['scenery'], Style> = {
  meadow: { kind: 'butterfly', colors: ['#ff7fa8', '#ffd23f', '#8b5bd1'] },
  savanna: { kind: 'bird', colors: ['#e5412d', '#13a08c', '#ff9f2e'] },
  snow: { kind: 'bird', colors: ['#ffffff', '#7fb4f0', '#c4dcf5'] },
  beach: { kind: 'bird', colors: ['#ffffff', '#ffffff', '#ffd23f'] },
  desert: { kind: 'bird', colors: ['#8a5638', '#c9774a', '#fff0c2'] },
  jungle: { kind: 'butterfly', colors: ['#2d9cdb', '#ffd23f', '#ff5d7a'] },
  farm: { kind: 'bird', colors: ['#ffffff', '#ffd23f', '#e5412d'] },
  space: { kind: 'butterfly', colors: ['#8fd8ff', '#ff9ee0', '#ffe76a'] },
  ocean: { kind: 'fish', colors: ['#ffd23f', '#ff7f6a', '#9ff0ff'] },
  dino: { kind: 'bird', colors: ['#8f7ad6', '#4fae63', '#f29b38'] },
};

/** Butterflies and birds that circle the planet. */
export class Flyers {
  readonly group = new THREE.Group();
  private kind: Style['kind'] = 'butterfly';

  setWorld(world: World): void {
    const { kind, colors } = STYLES[world.scenery];
    this.kind = kind;
    this.group.traverse((item) => {
      if (item instanceof THREE.Mesh) item.geometry.dispose();
    });
    this.group.clear();
    for (let i = 0; i < COUNT; i++) {
      const color = colors[i % colors.length] ?? '#ffffff';
      const flyer = new THREE.Group();
      flyer.add(toyMesh(buildBody(kind, color), false));
      for (const side of [-1, 1]) {
        const wing = toyMesh(buildWing(kind, color, side), false);
        flyer.add(wing);
      }
      this.group.add(flyer);
    }
  }

  update(time: number, scale: number): void {
    const butterfly = this.kind === 'butterfly';
    this.group.scale.setScalar(scale);
    this.group.children.forEach((flyer, i) => {
      const pace = butterfly ? 0.32 : 0.24;
      const angle = time * pace * (i % 2 ? 1 : -1) + i * 1.05;
      const reach = (butterfly ? 4.4 : 6) + Math.sin(time * 0.6 + i * 2) * 0.9;
      const height =
        (butterfly ? 4.6 : 6.1) + Math.sin(time * 1.1 + i * 1.7) * 0.45 + (i % 3) * 0.3;
      flyer.position.set(Math.sin(angle) * reach, height, Math.cos(angle) * reach * 0.7 - 1);
      flyer.rotation.set(0, angle + (i % 2 ? Math.PI / 2 : -Math.PI / 2), 0);
      flyer.scale.setScalar(butterfly ? 0.62 : 0.8);
      const beat = butterfly
        ? Math.sin(time * 15 + i) * 0.95
        : Math.sin(time * 6 + i * 2) * 0.5 + 0.1;
      const [, left, right] = flyer.children;
      if (left) left.rotation.z = -beat;
      if (right) right.rotation.z = beat;
    });
  }
}

function buildBody(kind: Style['kind'], color: string): THREE.BufferGeometry {
  const s = new ShapeBuilder();
  if (kind === 'butterfly') s.capsule('#4a3040', 0.05, 0.3, { turn: [Math.PI / 2, 0, 0] });
  else if (kind === 'fish') {
    s.ball(color, { scale: [0.11, 0.2, 0.3] }, 14)
      .cone(color, 0.17, 0.24, { at: [0, 0, -0.36], turn: [Math.PI / 2, 0, 0], scale: [0.3, 1, 1] })
      .ball('#2a2136', { at: [0.1, 0.05, 0.16], scale: 0.035 }, 7)
      .ball('#2a2136', { at: [-0.1, 0.05, 0.16], scale: 0.035 }, 7);
  } else {
    s.ball(color, { scale: [0.13, 0.12, 0.28] }, 14)
      .ball(color, { at: [0, 0.06, 0.26], scale: 0.115 }, 12)
      .cone('#ffb02e', 0.05, 0.14, { at: [0, 0.05, 0.42], turn: [Math.PI / 2, 0, 0] }, 8);
  }
  return s.build();
}

function buildWing(kind: Style['kind'], color: string, side: number): THREE.BufferGeometry {
  const s = new ShapeBuilder();
  if (kind === 'butterfly') {
    s.ball(color, { at: [side * 0.24, 0, 0.12], scale: [0.24, 0.018, 0.2] }, 14)
      .ball(color, { at: [side * 0.18, 0, -0.16], scale: [0.17, 0.018, 0.15] }, 12)
      .ball('#ffffff', { at: [side * 0.29, 0.012, 0.14], scale: [0.08, 0.016, 0.07] }, 10);
  } else if (kind === 'fish') {
    s.ball(color, { at: [side * 0.14, -0.06, 0], scale: [0.1, 0.02, 0.08] }, 10);
  } else {
    s.ball(color, { at: [side * 0.34, 0, 0], scale: [0.34, 0.03, 0.13] }, 14);
  }
  return s.build();
}
