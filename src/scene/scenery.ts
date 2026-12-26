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

const pyramid: Draw = (s) => {
  const turn = [0, Math.PI / 4, 0] as const;
  s.cone('#e8b463', 0.95, 1.2, { at: [0, 0.6, 0], turn }, 4)
    .cone('#f7d58c', 0.34, 0.43, { at: [0, 1, 0], turn }, 4)
    .box('#6b4028', [0.2, 0.3, 0.1], { at: [0, 0.15, 0.6] });
};

const temple: Draw = (s) => {
  for (let i = 0; i < 3; i++) {
    const size = 1.3 - i * 0.34;
    s.box(i % 2 ? '#a9a48c' : '#8f8a74', [size, 0.4, size], { at: [0, 0.2 + i * 0.4, 0] }, 0.06);
  }
  s.box('#4a3b2c', [0.3, 0.34, 0.08], { at: [0, 0.17, 0.66] })
    .ball('#ffc53a', { at: [0, 1.36, 0], scale: 0.18 })
    .ball('#2e8b57', { at: [0.5, 0.82, 0.3], scale: [0.3, 0.16, 0.3] })
    .ball('#3fa864', { at: [-0.46, 0.44, 0.5], scale: [0.26, 0.14, 0.26] });
};

const barn: Draw = (s) => {
  s.box('#c9342f', [1.2, 0.8, 0.9], { at: [0, 0.4, 0] }, 0.05)
    .cone('#7a2a2a', 0.95, 0.6, { at: [0, 1.08, 0], turn: [0, Math.PI / 4, 0] }, 4)
    .box('#ffffff', [0.42, 0.52, 0.06], { at: [0, 0.26, 0.47] })
    .box('#c9342f', [0.04, 0.6, 0.08], { at: [0, 0.26, 0.48], turn: [0, 0, 0.68] })
    .box('#c9342f', [0.04, 0.6, 0.08], { at: [0, 0.26, 0.48], turn: [0, 0, -0.68] })
    .ball('#ffd75e', { at: [0, 0.68, 0.46], scale: [0.11, 0.11, 0.05] });
};

const rocket: Draw = (s) => {
  s.tube('#f4f6fb', 0.3, 0.36, 1.1, { at: [0, 0.85, 0] })
    .cone('#e5412d', 0.3, 0.55, { at: [0, 1.67, 0] })
    .ball('#8fd8ff', { at: [0, 1.06, 0.3], scale: [0.14, 0.14, 0.06] })
    .ring('#ffc53a', 0.15, 0.03, { at: [0, 1.06, 0.32] });
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.5;
    s.box('#e5412d', [0.1, 0.55, 0.34], {
      at: [Math.sin(angle) * 0.38, 0.36, Math.cos(angle) * 0.38],
      turn: [0, angle, 0],
    });
  }
};

const coralCastle: Draw = (s) => {
  for (const [x, height, color] of [
    [0, 1.3, '#ff8f86'],
    [-0.46, 0.85, '#ffb36b'],
    [0.46, 0.95, '#d98ce0'],
  ] as const) {
    s.tube(color, 0.2, 0.28, height, { at: [x, height / 2, 0] }).cone('#ffe0a8', 0.28, 0.34, {
      at: [x, height + 0.17, 0],
    });
  }
  s.box('#37508c', [0.2, 0.3, 0.1], { at: [0, 0.15, 0.26] });
};

const volcano: Draw = (s) => {
  s.tube('#8a5a4a', 0.34, 0.95, 1.2, { at: [0, 0.6, 0] })
    .ball('#ff6a2a', { at: [0, 1.2, 0], scale: [0.34, 0.14, 0.34] })
    .ball('#ffb02e', { at: [0.05, 1.34, 0], scale: 0.17 })
    .hose(
      '#ff6a2a',
      [
        [0.2, 1.22, 0.26],
        [0.34, 0.86, 0.46],
        [0.42, 0.46, 0.62],
      ],
      0.07,
    );
};

const dune: Draw = (s) => {
  s.ball('#f4cf7f', { at: [0, 0.02, 0], scale: [0.85, 0.34, 0.55] });
};

const leafPlant: Draw = (s) => {
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    s.hose(
      i % 2 ? '#2e8b57' : '#54bd66',
      [
        [0, 0, 0],
        [x * 0.3, 0.62, z * 0.3],
        [x * 0.66, 0.48, z * 0.66],
      ],
      0.085,
    );
  }
};

const hay: Draw = (s) => {
  s.tube('#f0c14b', 0.34, 0.34, 0.56, { at: [0, 0.34, 0], turn: [0, 0, Math.PI / 2] })
    .ring('#c98f2e', 0.34, 0.025, { at: [0.14, 0.34, 0], turn: [0, Math.PI / 2, 0] })
    .ring('#c98f2e', 0.34, 0.025, { at: [-0.14, 0.34, 0], turn: [0, Math.PI / 2, 0] });
};

const fence: Draw = (s) => {
  for (const x of [-0.4, 0, 0.4]) s.box('#f7ead2', [0.1, 0.55, 0.1], { at: [x, 0.27, 0] }, 0.03);
  for (const y of [0.22, 0.42]) s.box('#f7ead2', [1, 0.08, 0.06], { at: [0, y, 0] });
};

const ringPlanet: Draw = (s) => {
  s.tube('#c9c3e6', 0.025, 0.025, 0.9, { at: [0, 0.45, 0] })
    .ball('#ff9f6b', { at: [0, 1.15, 0], scale: 0.36 })
    .ring('#ffe08a', 0.55, 0.045, { at: [0, 1.15, 0], turn: [1.25, 0.3, 0] });
};

const crater: Draw = (s) => {
  s.ring('#b4aed8', 0.34, 0.1, { at: [0, 0.03, 0], turn: [Math.PI / 2, 0, 0] });
};

const coral =
  (color: string): Draw =>
  (s) => {
    s.capsule(color, 0.09, 0.8, { at: [0, 0.45, 0] })
      .hose(
        color,
        [
          [0, 0.34, 0],
          [0.28, 0.5, 0],
          [0.32, 0.86, 0],
        ],
        0.07,
      )
      .hose(
        color,
        [
          [0, 0.24, 0],
          [-0.26, 0.38, 0],
          [-0.3, 0.68, 0],
        ],
        0.065,
      );
  };

const bones: Draw = (s) => {
  for (let i = 0; i < 4; i++) {
    s.ring('#fff4de', 0.3 - i * 0.04, 0.045, { at: [0, 0.02, i * 0.2 - 0.3] }, 0.5);
  }
};

const snowman: Draw = (s) => {
  s.ball('#ffffff', { at: [0, 0.3, 0], scale: 0.36 })
    .ball('#ffffff', { at: [0, 0.76, 0], scale: 0.25 })
    .cone('#ff8a1f', 0.05, 0.22, { at: [0, 0.77, 0.3], turn: [Math.PI / 2, 0, 0] })
    .ball('#2a2136', { at: [-0.09, 0.85, 0.22], scale: 0.035 }, 7)
    .ball('#2a2136', { at: [0.09, 0.85, 0.22], scale: 0.035 }, 7)
    .tube('#e5412d', 0.17, 0.17, 0.2, { at: [0, 1.06, 0] });
};

/** A pair of skis stuck in the snow, and their poles. */
const skis: Draw = (s) => {
  for (const [side, color] of [
    [-1, '#e5412d'],
    [1, '#2d9cdb'],
  ] as const) {
    s.box(color, [0.13, 1.3, 0.05], { at: [side * 0.12, 0.66, 0], turn: [0, 0, side * -0.16] })
      .tube('#37508c', 0.02, 0.02, 0.9, { at: [side * 0.42, 0.45, 0.1] })
      .ball('#ffd23f', { at: [side * 0.42, 0.9, 0.1], scale: 0.055 }, 7);
  }
};

const slalomFlag: Draw = (s) => {
  s.tube('#37508c', 0.025, 0.025, 0.9, { at: [0, 0.45, 0] }).box('#e5412d', [0.4, 0.24, 0.03], {
    at: [0.21, 0.76, 0],
  });
};

const sandcastle: Draw = (s) => {
  s.box('#e8b463', [0.6, 0.3, 0.45], { at: [0, 0.15, 0] });
  for (const x of [-0.34, 0.34]) {
    s.tube('#e8b463', 0.14, 0.17, 0.6, { at: [x, 0.3, 0] }).cone('#d99a55', 0.19, 0.24, {
      at: [x, 0.72, 0],
    });
  }
  s.box('#e5412d', [0.16, 0.1, 0.02], { at: [0.42, 0.95, 0] }).tube('#7a4a2d', 0.012, 0.012, 0.2, {
    at: [0.34, 0.92, 0],
  });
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
  desert: (s) => s.group({ scale: 0.7 }, cactus),
  jungle: (s) => s.group({ scale: 0.7 }, leafPlant),
  farm: (s) => {
    s.cone('#ff8a1f', 0.11, 0.36, { at: [0, 0.14, 0], turn: [Math.PI, 0, 0] });
    for (const lean of [-0.4, 0, 0.4]) {
      s.cone('#4c9f42', 0.04, 0.24, { at: [-lean * 0.16, 0.42, 0], turn: [0, 0, lean] }, 6);
    }
  },
  space: (s) => {
    s.ball('#ffe76a', { at: [0, 0.34, 0], scale: 0.1 });
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const at = [Math.sin(angle) * 0.15, 0.34 + Math.cos(angle) * 0.15, 0] as const;
      s.cone('#ffe76a', 0.06, 0.16, { at, turn: [0, 0, -angle] }, 6);
    }
  },
  ocean: (s) => s.group({ scale: 0.6 }, coral('#ff8f86')),
  dino: (s) => {
    s.ball('#fff4de', { at: [0, 0.18, 0], scale: [0.17, 0.22, 0.17] })
      .ball('#8fbf5a', { at: [0.08, 0.26, 0.13], scale: 0.05 }, 7)
      .ball('#8fbf5a', { at: [-0.07, 0.14, 0.15], scale: 0.04 }, 7);
  },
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
  lift?: number;
}

/** The building in the middle. It turns with the camera, so its door is always in sight. */
export const LANDMARKS: Record<World['scenery'], Draw> = {
  meadow: windmill,
  savanna: baobab,
  snow: igloo,
  beach: lighthouse,
  desert: pyramid,
  jungle: temple,
  farm: barn,
  space: rocket,
  ocean: coralCastle,
  dino: volcano,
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
    { draw: snowman, angle: 160, distance: 5.6 },

    { draw: skis, angle: 22, distance: 5.55, size: 1.23, lift: 0.4 },
    { draw: snowman, angle: 338, distance: 5.55, size: 1.3, lift: 0.4 },
    { draw: slalomFlag, angle: 58, distance: 5.6, size: 0.8 },
    { draw: slalomFlag, angle: 302, distance: 5.6, size: 0.8 },
  ],
  beach: [
    { draw: palm, angle: 78, distance: 5.3, size: 1.1 },
    { draw: palm, angle: 108, distance: 5.35, size: 1.3 },
    { draw: parasol, angle: 94, distance: 5.4 },
    { draw: palm, angle: 256, distance: 5.35, size: 1.2 },
    { draw: parasol, angle: 278, distance: 5.35, size: 1.05 },
    { draw: rock('#e79a6f'), angle: 160, distance: 5.6, size: 0.8 },
    { draw: sandcastle, angle: 22, distance: 5.55, size: 1.09, lift: 0.4 },
    { draw: parasol, angle: 338, distance: 5.55, size: 1.09, lift: 0.4 },
  ],
  desert: [
    { draw: cactus, angle: 76, distance: 5.35, size: 1.3 },
    { draw: dune, angle: 96, distance: 5.3, size: 1.2 },
    { draw: pyramid, angle: 114, distance: 5.3, size: 0.8 },
    { draw: pyramid, angle: 250, distance: 5.3, size: 1 },
    { draw: cactus, angle: 272, distance: 5.35, size: 1 },
    { draw: dune, angle: 290, distance: 5.35, size: 1 },
    { draw: dune, angle: 160, distance: 5.6, size: 0.8 },
    { draw: cactus, angle: 22, distance: 5.55, size: 1.09, lift: 0.4 },
    { draw: pyramid, angle: 338, distance: 5.55, size: 0.87, lift: 0.4 },
  ],
  jungle: [
    { draw: palm, angle: 72, distance: 5.35, size: 1.3 },
    { draw: leafPlant, angle: 92, distance: 5.3, size: 1.2 },
    { draw: roundTree('#1f7a45', '#3fa864'), angle: 114, distance: 5.35, size: 1.3 },
    { draw: roundTree('#2e8b57', '#54bd66'), angle: 248, distance: 5.35, size: 1.35 },
    { draw: palm, angle: 270, distance: 5.35, size: 1.2 },
    { draw: leafPlant, angle: 290, distance: 5.35, size: 1.1 },
    { draw: leafPlant, angle: 160, distance: 5.6, size: 0.8 },
    { draw: leafPlant, angle: 22, distance: 5.55, size: 1.09, lift: 0.4 },
    { draw: temple, angle: 338, distance: 5.55, size: 0.72, lift: 0.4 },
  ],
  farm: [
    { draw: hay, angle: 76, distance: 5.35, size: 1 },
    { draw: roundTree('#4fae55', '#83d066'), angle: 96, distance: 5.35, size: 1.1 },
    { draw: fence, angle: 116, distance: 5.4, size: 1 },
    { draw: fence, angle: 244, distance: 5.4, size: 1 },
    { draw: roundTree('#3f9b4f', '#6cc65d'), angle: 266, distance: 5.35, size: 1.2 },
    { draw: hay, angle: 288, distance: 5.35, size: 0.85 },
    { draw: hay, angle: 160, distance: 5.6, size: 0.7 },
    { draw: hay, angle: 22, distance: 5.55, size: 1.09, lift: 0.4 },
    { draw: barn, angle: 338, distance: 5.55, size: 0.8, lift: 0.4 },
  ],
  space: [
    { draw: ringPlanet, angle: 78, distance: 5.35, size: 1.1 },
    { draw: crater, angle: 98, distance: 5.3, size: 1.2 },
    { draw: ringPlanet, angle: 254, distance: 5.35, size: 0.85 },
    { draw: rock('#b4aed8'), angle: 274, distance: 5.35, size: 1.3 },
    { draw: crater, angle: 292, distance: 5.35, size: 1 },
    { draw: rock('#a39cd0'), angle: 112, distance: 5.4, size: 1 },
    { draw: crater, angle: 160, distance: 5.6, size: 0.9 },
    { draw: rocket, angle: 22, distance: 5.55, size: 0.87, lift: 0.4 },
    { draw: ringPlanet, angle: 338, distance: 5.55, size: 0.87, lift: 0.4 },
  ],
  ocean: [
    { draw: coral('#ff8f86'), angle: 74, distance: 5.35, size: 1.3 },
    { draw: coral('#d98ce0'), angle: 94, distance: 5.3, size: 1 },
    { draw: coral('#ffb36b'), angle: 114, distance: 5.35, size: 1.2 },
    { draw: coral('#d98ce0'), angle: 248, distance: 5.35, size: 1.3 },
    { draw: coral('#7ad6a0'), angle: 268, distance: 5.35, size: 1 },
    { draw: coral('#ff8f86'), angle: 290, distance: 5.35, size: 1.1 },
    { draw: rock('#e59a8f'), angle: 160, distance: 5.6, size: 0.8 },
    { draw: coral('#ff8f86'), angle: 22, distance: 5.55, size: 1.09, lift: 0.4 },
    { draw: coral('#d98ce0'), angle: 338, distance: 5.55, size: 1.09, lift: 0.4 },
  ],
  dino: [
    { draw: palm, angle: 76, distance: 5.35, size: 1.25 },
    { draw: bones, angle: 96, distance: 5.35, size: 1.3 },
    { draw: leafPlant, angle: 114, distance: 5.35, size: 1.2 },
    { draw: leafPlant, angle: 248, distance: 5.35, size: 1.3 },
    { draw: palm, angle: 270, distance: 5.35, size: 1.3 },
    { draw: volcano, angle: 290, distance: 5.35, size: 0.6 },
    { draw: rock('#a86a44'), angle: 160, distance: 5.6, size: 0.9 },
    { draw: volcano, angle: 22, distance: 5.55, size: 0.8, lift: 0.4 },
    { draw: bones, angle: 338, distance: 5.55, size: 1.45, lift: 0.4 },
  ],
};

/** All fixed decoration of a world as one geometry. */
export function buildScenery(world: World): THREE.BufferGeometry {
  const shapes = new ShapeBuilder();
  const front = new THREE.Vector3(0, 0, 1);
  for (const { draw, angle, distance, size = 1, lift = 0 } of LAYOUTS[world.scenery]) {
    const { position, normal } = spotAt((angle * Math.PI) / 180, distance);
    const turn = new THREE.Euler().setFromQuaternion(
      orient(uprightAt(normal, lift ? 1 : 0.35), front),
    );
    // Near the edge the slope is steep, so big things there are raised out of it.
    position.addScaledVector(normal, lift);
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
  desert: [
    rock('#d99a55'),
    tuft('#b8892c', '#e9c06c'),
    (s) => s.ball('#f9dc9a', { scale: [0.3, 0.1, 0.2] }),
  ],
  jungle: [tuft('#1f7a45', '#54bd66'), tuft('#2e8b57', '#7ad66a'), (s) => blossom(s, '#ff7fa8')],
  farm: [tuft('#7fae3a', '#c5e26a'), (s) => blossom(s, '#ffffff'), tuft('#c9a23a', '#f0d46a')],
  space: [rock('#a39cd0'), (s) => s.group({ scale: 0.45 }, crater), rock('#6f68a8')],
  ocean: [
    (s) => s.ball('#fff1e0', { at: [0, 0.03, 0], scale: [0.13, 0.07, 0.1] }, 12),
    tuft('#1f9b7a', '#5fd6a8'),
    (s) => s.ball('#ffb3a0', { at: [0, 0.03, 0], scale: [0.1, 0.06, 0.09] }, 12),
  ],
  dino: [tuft('#5f8f3a', '#a5cf66'), rock('#a86a44'), tuft('#3f7a3a', '#83c05a')],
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
