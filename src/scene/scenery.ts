import * as THREE from 'three';
import type { World } from '../world/worlds';
import { orient, spotAt, TRACK_RADIUS, uprightAt, WAITING_SPOTS } from './ground';
import { ShapeBuilder, type Vec3 } from './shapes';

type Draw = (shapes: ShapeBuilder) => void;

const roundTree =
  (leaf: string, light: string): Draw =>
  (s) => {
    s.tube('#8a5a3b', 0.1, 0.15, 0.6, { at: [0, 0.3, 0] })
      .ball(leaf, { at: [0, 0.98, 0], scale: [0.52, 0.5, 0.52] })
      .ball(light, { at: [0.18, 1.2, 0.14], scale: 0.32 })
      .ball(leaf, { at: [-0.28, 0.86, 0.12], scale: 0.3 });
  };

const pine: Draw = (s) => {
  s.tube('#7d5a4a', 0.1, 0.13, 0.4, { at: [0, 0.2, 0] });
  for (const [i, y] of [0.62, 1.02, 1.38].entries()) {
    s.cone('#3f8f86', 0.56 - i * 0.13, 0.66, { at: [0, y, 0] }, 12).cone(
      '#ffffff',
      0.36 - i * 0.09,
      0.38,
      { at: [0, y + 0.16, 0] },
      12,
    );
  }
};

const palm: Draw = (s) => {
  const top: Vec3 = [0.3, 1.5, 0];
  s.hose('#a9714b', [[0, 0, 0], [0.06, 0.6, 0], [0.18, 1.1, 0], top], 0.09);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const out = (reach: number, y: number): Vec3 => [
      top[0] + Math.cos(angle) * reach,
      top[1] + y,
      Math.sin(angle) * reach,
    ];
    s.hose(i % 2 ? '#2fa36b' : '#49bf7b', [out(0, 0), out(0.4, 0.14), out(0.78, -0.22)], 0.075);
  }
  s.ball('#7a4a2d', { at: [0.4, 1.4, 0.1], scale: 0.1 }, 8).ball(
    '#7a4a2d',
    { at: [0.22, 1.4, 0.12], scale: 0.1 },
    8,
  );
};

const acacia: Draw = (s) => {
  s.hose(
    '#8a5638',
    [
      [0, 0, 0],
      [0.05, 0.6, 0],
      [-0.05, 1.1, 0],
    ],
    0.09,
  )
    .ball('#5f9e4a', { at: [-0.05, 1.3, 0], scale: [0.8, 0.2, 0.7] })
    .ball('#7ab857', { at: [0.2, 1.44, 0.1], scale: [0.48, 0.15, 0.42] });
};

const cactus: Draw = (s) => {
  s.capsule('#3f9b6c', 0.17, 0.6, { at: [0, 0.44, 0] })
    .hose(
      '#3f9b6c',
      [
        [0.1, 0.42, 0],
        [0.36, 0.44, 0],
        [0.38, 0.72, 0],
      ],
      0.095,
    )
    .hose(
      '#3f9b6c',
      [
        [-0.1, 0.34, 0],
        [-0.32, 0.36, 0],
        [-0.33, 0.58, 0],
      ],
      0.085,
    )
    .ball('#ff7fa8', { at: [0, 0.94, 0], scale: 0.11 }, 9);
};

const bush =
  (color: string, dots: string): Draw =>
  (s) => {
    s.ball(color, { at: [0, 0.18, 0], scale: [0.36, 0.28, 0.32] })
      .ball(color, { at: [0.26, 0.14, 0.06], scale: 0.2 })
      .ball(dots, { at: [0.08, 0.36, 0.2], scale: 0.055 }, 7)
      .ball(dots, { at: [-0.16, 0.28, 0.24], scale: 0.055 }, 7);
  };

const mushroom: Draw = (s) => {
  s.tube('#fff3d9', 0.09, 0.12, 0.3, { at: [0, 0.15, 0] })
    .dome('#e5412d', { at: [0, 0.26, 0], scale: [0.3, 0.26, 0.3] })
    .ball('#ffffff', { at: [0.1, 0.44, 0.14], scale: 0.055 }, 7)
    .ball('#ffffff', { at: [-0.12, 0.42, 0.13], scale: 0.045 }, 7);
};

const rock =
  (color: string): Draw =>
  (s) => {
    s.ball(color, { at: [0, 0.12, 0], scale: [0.34, 0.24, 0.27] }, 8).ball(
      color,
      { at: [0.26, 0.08, 0.1], scale: [0.18, 0.13, 0.16] },
      7,
    );
  };

const windmill: Draw = (s) => {
  s.tube('#f7ead2', 0.36, 0.56, 1.25, { at: [0, 0.62, 0] })
    .tube('#c9803f', 0.62, 0.62, 0.08, { at: [0, 0.5, 0] })
    .dome('#e5412d', { at: [0, 1.22, 0], scale: [0.42, 0.44, 0.42] })
    .box('#1f6f8b', [0.24, 0.36, 0.06], { at: [0, 0.2, 0.52] })
    .ball('#ffd75e', { at: [0, 0.86, 0.41], scale: [0.1, 0.12, 0.05] });
};

/** Drawn around its own hub, because it turns. */
export const windmillSails: Draw = (s) => {
  for (let i = 0; i < 4; i++) {
    s.group({ turn: [0, 0, (i * Math.PI) / 2 + 0.4] }, (sail) => {
      sail
        .box('#7a4a2d', [0.05, 0.86, 0.04], { at: [0, 0.45, 0] }, 0.01)
        .box('#ffffff', [0.21, 0.62, 0.025], { at: [0.12, 0.54, 0] }, 0.01);
    });
  }
  s.ball('#ffc53a', { at: [0, 0, 0.03], scale: 0.085 }, 9);
};

const baobab: Draw = (s) => {
  s.tube('#a86f4c', 0.36, 0.52, 1.1, { at: [0, 0.55, 0] });
  for (const [x, z] of [
    [0.5, 0.1],
    [-0.5, 0],
    [0.1, -0.4],
    [-0.05, 0.36],
  ] as const) {
    s.hose(
      '#a86f4c',
      [
        [0, 0.95, 0],
        [x * 0.7, 1.24, z * 0.7],
        [x, 1.5, z],
      ],
      0.11,
    );
    s.ball('#6bab4b', { at: [x * 1.15, 1.62, z * 1.15], scale: [0.38, 0.22, 0.36] });
  }
};

const igloo: Draw = (s) => {
  s.dome('#ffffff', { scale: [0.86, 0.8, 0.86] })
    .ring('#c4dcf5', 0.8, 0.03, { at: [0, 0.26, 0], turn: [Math.PI / 2, 0, 0] })
    .ring('#c4dcf5', 0.64, 0.03, { at: [0, 0.52, 0], turn: [Math.PI / 2, 0, 0] })
    .tube('#ffffff', 0.38, 0.38, 0.5, { at: [0, 0.12, 0.8], turn: [Math.PI / 2, 0, 0] })
    .tube('#37508c', 0.27, 0.27, 0.02, { at: [0, 0.13, 1.055], turn: [Math.PI / 2, 0, 0] });
};

const lighthouse: Draw = (s) => {
  for (let i = 0; i < 4; i++) {
    const color = i % 2 ? '#ffffff' : '#e5412d';
    s.tube(color, 0.36 - i * 0.045, 0.405 - i * 0.045, 0.36, { at: [0, 0.18 + i * 0.36, 0] });
  }
  s.tube('#37508c', 0.34, 0.34, 0.06, { at: [0, 1.47, 0] })
    .tube('#ffe68a', 0.17, 0.17, 0.26, { at: [0, 1.62, 0] })
    .cone('#e5412d', 0.28, 0.26, { at: [0, 1.87, 0] });
};

const parasol: Draw = (s) => {
  s.tube('#ffffff', 0.03, 0.03, 1, { at: [0, 0.5, 0] });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    s.ball(
      i % 2 ? '#ffffff' : '#ff7fa8',
      { at: [Math.cos(angle) * 0.26, 0.96, Math.sin(angle) * 0.26], scale: [0.27, 0.13, 0.27] },
      9,
    );
  }
  s.ball('#ffc53a', { at: [0, 1.12, 0], scale: 0.06 }, 8);
};

/** Small things that pop up where a child touches the ground. */
export const SPROUTS: Record<World['scenery'], Draw> = {
  meadow: (s) => {
    s.tube('#3f9137', 0.025, 0.03, 0.34, { at: [0, 0.17, 0] }, 6);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const at = [Math.cos(angle) * 0.13, 0.36, Math.sin(angle) * 0.13] as const;
      s.ball('#ffffff', { at, scale: [0.1, 0.05, 0.1] }, 8);
    }
    s.ball('#ffd23f', { at: [0, 0.39, 0], scale: 0.085 }, 8);
  },
  savanna: cactus,
  snow: (s) => {
    for (const [x, height, turn] of [
      [0, 0.7, 0],
      [0.18, 0.44, -0.35],
      [-0.17, 0.5, 0.3],
    ] as const) {
      s.cone('#ffffff', 0.11, height, { at: [x, height / 2, 0], turn: [0, 0, turn] }, 5);
    }
  },
  beach: (s) => {
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      s.capsule('#ffffff', 0.075, 0.2, {
        at: [Math.sin(angle) * 0.17, 0.08, Math.cos(angle) * 0.17],
        turn: [Math.PI / 2, 0, -angle],
      });
    }
    s.ball('#ffffff', { at: [0, 0.1, 0], scale: [0.14, 0.1, 0.14] }, 9);
  },
};

interface Place {
  draw: Draw;
  /** Degrees around the planet; 0 is the front, 180 the back. */
  angle: number;
  distance: number;
  size?: number;
}

/** The building in the middle. It turns with the camera, so its door is always in sight. */
export const LANDMARKS: Record<World['scenery'], Draw> = {
  meadow: windmill,
  savanna: baobab,
  snow: igloo,
  beach: lighthouse,
};

/** Tall things stand at the sides, where they never hide a waiting animal. */
const LAYOUTS: Record<World['scenery'], Place[]> = {
  meadow: [
    { draw: roundTree('#3f9b4f', '#6cc65d'), angle: 72, distance: 5.35 },
    { draw: roundTree('#f29b38', '#ffc14d'), angle: 94, distance: 5.3, size: 1.1 },
    { draw: roundTree('#4fae55', '#83d066'), angle: 114, distance: 5.4, size: 1.2 },
    { draw: roundTree('#4fae55', '#83d066'), angle: 246, distance: 5.35, size: 1.15 },
    { draw: roundTree('#3f9b4f', '#6cc65d'), angle: 266, distance: 5.4, size: 0.95 },
    { draw: mushroom, angle: 284, distance: 5.2 },
    { draw: mushroom, angle: 289, distance: 5.45, size: 0.7 },
    { draw: bush('#4fae55', '#ff7fa8'), angle: 20, distance: 5.7, size: 0.7 },
    { draw: bush('#3f9b4f', '#ffd23f'), angle: 160, distance: 5.6, size: 0.8 },
    { draw: mushroom, angle: 200, distance: 5.6, size: 0.8 },
  ],
  savanna: [
    { draw: acacia, angle: 80, distance: 5.35, size: 1.15 },
    { draw: cactus, angle: 104, distance: 5.3 },
    { draw: rock('#c97f56'), angle: 116, distance: 5.4, size: 1.3 },
    { draw: acacia, angle: 252, distance: 5.35, size: 1.25 },
    { draw: cactus, angle: 274, distance: 5.3, size: 0.85 },
    { draw: rock('#b86f4a'), angle: 290, distance: 5.4, size: 1 },
    { draw: rock('#c97f56'), angle: 160, distance: 5.6, size: 0.8 },
  ],
  snow: [
    { draw: pine, angle: 74, distance: 5.35, size: 0.95 },
    { draw: pine, angle: 95, distance: 5.35, size: 1.25 },
    { draw: pine, angle: 114, distance: 5.4 },
    { draw: pine, angle: 246, distance: 5.35, size: 1.2 },
    { draw: pine, angle: 267, distance: 5.4, size: 0.95 },
    { draw: rock('#cfe2f7'), angle: 288, distance: 5.4, size: 1.1 },
    { draw: rock('#ffffff'), angle: 200, distance: 5.6 },
  ],
  beach: [
    { draw: palm, angle: 78, distance: 5.3, size: 1.1 },
    { draw: palm, angle: 108, distance: 5.35, size: 1.3 },
    { draw: parasol, angle: 94, distance: 5.4 },
    { draw: palm, angle: 256, distance: 5.35, size: 1.2 },
    { draw: parasol, angle: 278, distance: 5.35, size: 1.05 },
    { draw: rock('#e79a6f'), angle: 160, distance: 5.6, size: 0.8 },
  ],
};

/** All fixed decoration of a world as one geometry. */
export function buildScenery(world: World): THREE.BufferGeometry {
  const shapes = new ShapeBuilder();
  const front = new THREE.Vector3(0, 0, 1);
  for (const { draw, angle, distance, size = 1 } of LAYOUTS[world.scenery]) {
    const { position, normal } = spotAt((angle * Math.PI) / 180, distance);
    const turn = new THREE.Euler().setFromQuaternion(orient(uprightAt(normal, 0.35), front));
    shapes.group(
      { at: [position.x, position.y, position.z], turn: [turn.x, turn.y, turn.z], scale: size },
      draw,
    );
  }
  return shapes.build();
}

const COVER: Record<World['scenery'], Draw[]> = {
  meadow: [
    tuft('#5db04a', '#8fdc68'),
    tuft('#6cc653', '#a5e67f'),
    (s) => blossom(s, '#ffffff'),
    (s) => blossom(s, '#ffd23f'),
    (s) => blossom(s, '#ff9ec4'),
  ],
  savanna: [tuft('#c98a34', '#f6d27a'), tuft('#b8792c', '#e9bd5c'), rock('#c97f56')],
  snow: [
    (s) => s.ball('#ffffff', { scale: [0.3, 0.13, 0.24] }, 14),
    (s) => s.ball('#dcebfb', { scale: [0.2, 0.1, 0.17] }, 12),
    tuft('#a8cdf0', '#ffffff'),
  ],
  beach: [
    (s) => s.ball('#fff1e0', { at: [0, 0.03, 0], scale: [0.13, 0.07, 0.1] }, 12),
    (s) => s.ball('#ffb3a0', { at: [0, 0.03, 0], scale: [0.1, 0.06, 0.09] }, 12),
    tuft('#7fae5a', '#b7d98a'),
  ],
};

function tuft(dark: string, light: string): Draw {
  return (s) => {
    for (const [x, height, lean] of [
      [0, 0.34, 0.05],
      [0.09, 0.26, -0.4],
      [-0.09, 0.28, 0.42],
      [0.03, 0.2, -0.75],
    ] as const) {
      const color = height > 0.27 ? light : dark;
      s.cone(color, 0.038, height, { at: [x, height / 2, 0], turn: [0.1, 0, lean] }, 6);
    }
  };
}

function blossom(s: ShapeBuilder, color: string): void {
  s.tube('#4c9f42', 0.012, 0.016, 0.18, { at: [0, 0.09, 0] }, 5);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const at = [Math.cos(angle) * 0.055, 0.19, Math.sin(angle) * 0.055] as const;
    s.ball(color, { at, scale: [0.042, 0.02, 0.042] }, 8);
  }
  s.ball(color === '#ffd23f' ? '#ff9f2e' : '#ffd23f', { at: [0, 0.2, 0], scale: 0.034 }, 8);
}

/** Grass, flowers, snow heaps and shells between the larger things. */
export function buildGroundCover(world: World): THREE.BufferGeometry {
  const shapes = new ShapeBuilder();
  const kinds = COVER[world.scenery];
  const front = new THREE.Vector3(0, 0, 1);
  // The golden angle spreads the pieces evenly without a visible pattern.
  for (let i = 0; i < 190; i++) {
    const angle = i * 2.39996;
    const distance = Math.sqrt((i + 0.5) / 190) * 5.75;
    if (distance < 1.2) continue;
    if (Math.abs(distance - TRACK_RADIUS) < 0.78) continue;
    const { position, normal } = spotAt(angle, distance);
    if (
      WAITING_SPOTS.some(
        (spot) => spotAt(spot.angle, spot.distance).position.distanceTo(position) < 0.95,
      )
    ) {
      continue;
    }
    const draw = kinds[(i * 7) % kinds.length];
    if (!draw) continue;
    const turn = new THREE.Euler().setFromQuaternion(orient(uprightAt(normal, 0.3), front));
    shapes.group(
      {
        at: [position.x, position.y, position.z],
        turn: [turn.x, turn.y, turn.z],
        scale: 0.8 + ((i * 13) % 7) * 0.08,
      },
      draw,
    );
  }
  return shapes.build();
}
