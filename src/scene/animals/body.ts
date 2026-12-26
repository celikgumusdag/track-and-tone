import type { ShapeBuilder } from '../shapes';
import { type AnimalShape, SIDES } from './shape';

const FLAT = [Math.PI / 2, 0, 0] as const;

export function drawBody(s: ShapeBuilder, shape: AnimalShape): void {
  const { looks, has, bodyWidth, bodyHeight, bodyTop, neck } = shape;
  const { fur, belly, accent } = looks;
  const w = 0.5 * bodyWidth;
  const h = 0.56 * bodyHeight;
  /** How far the body reaches sideways at a given height. */
  const reachAt = (y: number): number => Math.sqrt(Math.max(0, 1 - ((y - h) / h) ** 2)) * w;

  if (has('wool')) {
    s.ball(belly, { at: [0, h, 0], scale: [w * 1.05, h, w * 1.02] });
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4;
      const y = 0.18 + (i / 16) * 0.8;
      const reach = reachAt(y);
      s.ball(belly, { at: [Math.cos(angle) * reach, y, Math.sin(angle) * reach], scale: 0.2 }, 10);
    }
  } else {
    s.ball(fur, { at: [0, h, 0], scale: [w, h, w * 0.94] });
    s.ball(belly, { at: [0, h * 0.92, w * 0.2], scale: [w * 0.76, h * 0.8, w * 0.8] });
  }

  if (neck > 0) {
    s.tube(fur, 0.17, 0.27, neck + 0.4, { at: [0, bodyTop + neck / 2 - 0.12, 0] });
    if (has('patches')) {
      for (const [x, y, z] of [
        [0.1, 0.1, 0.18],
        [-0.12, 0.32, 0.13],
        [0.09, 0.48, 0.13],
      ] as const) {
        s.ball(accent, { at: [x, bodyTop + y, z], scale: [0.09, 0.1, 0.06] }, 9);
      }
    }
  }

  if (has('humps')) {
    // One on each side, so both show from the front.
    for (const side of SIDES) {
      s.ball(fur, { at: [side * 0.48, 0.82, -0.22], scale: [0.27, 0.46, 0.29] }).ball('#a86f3c', {
        at: [side * 0.52, 1.23, -0.22],
        scale: [0.13, 0.1, 0.14],
      });
    }
  }
  if (has('plates')) {
    for (const [y, z] of [
      [0.9, -0.36],
      [0.66, -0.5],
      [0.4, -0.54],
    ] as const) {
      s.cone(accent, 0.12, 0.28, { at: [0, y, z], turn: [-1.2, 0, 0] }, 8);
    }
  }
  if (has('panel')) {
    s.box('#37508c', [0.46, 0.3, 0.08], { at: [0, 0.34, w * 0.92] }, 0.03);
    for (const [x, color] of [
      [-0.13, '#ff5d5d'],
      [0, '#ffd23f'],
      [0.13, '#4cd96b'],
    ] as const) {
      s.ball(color, { at: [x, 0.34, w * 0.92 + 0.05], scale: 0.045 }, 8);
    }
  }
  drawFeet(s, shape);
  drawTail(s, shape, w);

  if (has('stripes')) {
    for (const y of [0.26, 0.5, 0.74]) {
      s.ring(accent, reachAt(y) * 0.985, 0.035, { at: [0, y, 0], turn: FLAT });
    }
  }
  if (has('patches')) {
    for (const [angle, y] of [
      [0.7, 0.3],
      [2.2, 0.62],
      [-0.4, 0.72],
      [3.6, 0.36],
      [1.2, 0.82],
    ] as const) {
      const at = [Math.cos(angle) * w * 0.86, y, Math.sin(angle) * w * 0.8] as const;
      s.ball(accent, { at, scale: 0.12 }, 9);
    }
  }
  if (has('shell')) {
    s.ball(accent, { at: [0, 0.62, -0.2], scale: [0.62, 0.64, 0.44] });
    s.ring('#f6d977', 0.58, 0.07, { at: [0, 0.62, -0.1] });
  }
  if (has('wings')) {
    for (const side of SIDES) {
      s.ball(fur, {
        at: [side * w * 0.98, 0.52, -0.06],
        turn: [0.2, 0, side * 0.35],
        scale: [0.12, 0.36, 0.26],
      });
    }
  }
  if (has('fin')) {
    s.cone(fur, 0.17, 0.42, { at: [0, 0.86, -0.42], turn: [-0.9, 0, 0], scale: [0.5, 1, 1] });
  }
}

function drawFeet(s: ShapeBuilder, { looks, has, bodyWidth }: AnimalShape): void {
  const { fur, accent, face } = looks;
  if (has('arms8')) {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const out = (reach: number, y: number) =>
        [Math.cos(angle) * reach, y, Math.sin(angle) * reach] as const;
      s.hose(fur, [out(0.2, 0.34), out(0.46, 0.14), out(0.66, 0.08), out(0.78, 0.2)], 0.095);
      s.ball(accent, { at: out(0.78, 0.2), scale: 0.1 }, 8);
    }
    return;
  }
  const isBird = face.endsWith('eak');
  for (const side of SIDES) {
    const at = [side * 0.24 * bodyWidth, 0.09, 0.3] as const;
    s.ball(isBird ? accent : fur, { at, scale: [0.17, 0.11, 0.24] }, 12);
  }
  if (has('claws')) {
    for (const [z, y] of [
      [0.1, 0.36],
      [-0.12, 0.31],
    ] as const) {
      for (const side of SIDES) {
        s.hose(
          accent,
          [
            [side * 0.4, 0.3, z],
            [side * 0.72, y, z],
            [side * 0.86, 0.04, z],
          ],
          0.05,
        );
      }
    }
  }
}

function drawTail(s: ShapeBuilder, { looks }: AnimalShape, w: number): void {
  const { fur, belly, accent, tail } = looks;
  switch (tail) {
    case 'puff':
      s.ball(belly, { at: [0, 0.3, -w * 0.98], scale: 0.17 }, 10);
      break;
    case 'bushy':
      s.group({ at: [0.3, 0.2, -w * 0.7], turn: [-0.3, 0, -0.6] }, (g) => {
        g.ball(fur, { at: [0, 0.36, 0], scale: [0.2, 0.42, 0.2] }).ball(belly, {
          at: [0, 0.7, 0],
          scale: [0.14, 0.18, 0.14],
        });
      });
      break;
    case 'thin':
      s.hose(
        fur,
        [
          [0, 0.24, -w * 0.8],
          [0.42, 0.2, -w * 1.1],
          [0.66, 0.56, -w * 0.9],
        ],
        0.05,
      ).ball(accent, { at: [0.66, 0.62, -w * 0.9], scale: 0.1 }, 9);
      break;
    case 'fluke':
      for (const side of SIDES) {
        const turn = [0, side * -0.6, 0] as const;
        s.ball(fur, { at: [side * 0.2, 0.16, -w * 1.2], turn, scale: [0.26, 0.07, 0.16] }, 10);
      }
      break;
    case 'feathers':
      for (const side of [-1, 0, 1]) {
        const turn = [-0.85, 0, side * -0.3] as const;
        s.ball(fur, { at: [side * 0.12, 0.36, -w * 1.12], turn, scale: [0.08, 0.32, 0.05] }, 9);
      }
      break;
    case 'none':
      break;
  }
}
