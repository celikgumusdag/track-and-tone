import * as THREE from 'three';
import type { ShapeBuilder } from '../shapes';
import { type AnimalShape, INK, SIDES } from './shape';

export function drawHead(s: ShapeBuilder, shape: AnimalShape): void {
  const { looks, has, headWidth: w, headHeight: h } = shape;
  const { fur, belly, accent } = looks;
  const rx = 0.56 * w;
  const ry = 0.5 * h;
  const y = 0.46 * h;

  if (has('mane')) {
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2;
      const at = [Math.cos(angle) * 0.58, y + Math.sin(angle) * 0.54, -0.1] as const;
      s.ball('#c8662a', { at, scale: 0.24 }, 10);
    }
  }

  s.ball(fur, { at: [0, y, 0], scale: [rx, ry, rx * 0.94] }, 30);

  if (has('wool')) {
    for (const [x, up, z] of [
      [0, 0.98, 0.1],
      [-0.24, 0.9, 0.12],
      [0.24, 0.9, 0.12],
      [0, 0.92, -0.2],
      [-0.32, 0.7, -0.2],
      [0.32, 0.7, -0.2],
    ] as const) {
      s.ball(belly, { at: [x, up * h, z], scale: 0.22 }, 10);
    }
  }
  if (has('mask')) {
    for (const side of SIDES) {
      s.ball(
        belly,
        { at: [side * 0.18 * w, y - 0.01, rx * 0.42], scale: [0.25 * w, 0.3 * h, rx * 0.6] },
        14,
      );
    }
  }
  if (has('panda')) {
    for (const side of SIDES) {
      s.ball(
        accent,
        { at: [side * 0.22 * w, y + 0.02, rx * 0.66], scale: [0.16 * w, 0.2 * h, rx * 0.36] },
        14,
      );
    }
  }
  if (has('spout')) {
    s.tube(accent, 0.035, 0.06, 0.3, { at: [0, y + ry + 0.1, 0] });
    for (const [x, up] of [
      [-0.15, 0.3],
      [0, 0.36],
      [0.15, 0.3],
    ] as const) {
      s.ball(accent, { at: [x, y + ry + up, 0], scale: 0.09 }, 9);
    }
  }
  if (has('spikes')) drawSpikes(s, shape, rx, ry, y);
  if (has('stripes')) {
    for (const side of SIDES) {
      for (const up of [0.7, 0.5, 0.3]) {
        const turn = [0, side * 1.1, side * 0.35] as const;
        s.box(
          accent,
          [0.2, 0.055, 0.05],
          { at: [side * rx * 0.88, up * h, rx * 0.36], turn },
          0.02,
        );
      }
    }
  }
  if (has('patches')) {
    s.ball(accent, { at: [-0.3 * w, 0.72 * h, 0.12], scale: [0.13, 0.12, 0.1] }, 9);
    s.ball(accent, { at: [0.34 * w, 0.62 * h, -0.1], scale: [0.12, 0.13, 0.12] }, 9);
  }

  if (has('frill')) {
    s.ball(fur, { at: [0, y + 0.12, -0.24], scale: [0.82 * w, 0.72 * h, 0.14] });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 6) * Math.PI;
      const at = [Math.cos(angle) * 0.78 * w, y + 0.12 + Math.sin(angle) * 0.7 * h, -0.2] as const;
      s.ball(accent, { at, scale: 0.09 }, 9);
    }
    for (const side of SIDES) {
      const turn = [0.7, 0, side * -0.3] as const;
      s.cone('#fffdf2', 0.08, 0.42, { at: [side * 0.24, y + 0.34, rx * 0.86], turn }, 10);
    }
    s.cone('#fffdf2', 0.06, 0.2, { at: [0, 0.48 * h, rx + 0.14], turn: [1, 0, 0] }, 9);
  }
  if (has('plates')) {
    for (const [up, z] of [
      [0.98, 0.1],
      [0.96, -0.18],
      [0.8, -0.4],
    ] as const) {
      s.cone(accent, 0.1, 0.24, { at: [0, up * h + 0.06, z], turn: [z, 0, 0] }, 8);
    }
  }

  drawFace(s, shape);
  drawEars(s, shape, rx);
  drawTop(s, shape);
}

function drawSpikes(s: ShapeBuilder, shape: AnimalShape, rx: number, ry: number, y: number): void {
  const { accent, belly } = shape.looks;
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 26; i++) {
    const height = 1 - ((i + 0.5) / 26) * 1.8;
    const flat = Math.sqrt(1 - height * height);
    const angle = i * 2.4;
    const out = new THREE.Vector3(Math.cos(angle) * flat, height, Math.sin(angle) * flat);
    // Keep the face free.
    if (out.z > 0.55 && Math.abs(out.y) < 0.6) continue;
    const {
      x,
      y: turnY,
      z,
    } = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, out));
    const at = [out.x * rx * 1.08, y + out.y * ry * 1.08, out.z * rx * 1.02] as const;
    s.cone(accent, 0.05, 0.16, { at, turn: [x, turnY, z] }, 7);
  }
  s.ball(belly, { at: [0, y - 0.16, 0.08], scale: [rx * 0.86, ry * 0.74, rx * 0.9] });
}

function drawEars(s: ShapeBuilder, shape: AnimalShape, rx: number): void {
  const { looks, has, headWidth: w, headHeight: h } = shape;
  const { fur, belly, accent } = looks;
  for (const side of SIDES) {
    switch (looks.ears) {
      case 'round':
        s.ball(
          has('panda') ? accent : fur,
          { at: [side * 0.4 * w, 0.86 * h, 0], scale: [0.19, 0.19, 0.11] },
          12,
        ).ball(accent, { at: [side * 0.4 * w, 0.86 * h, 0.06], scale: [0.115, 0.115, 0.08] }, 10);
        break;
      case 'long':
        s.group({ at: [side * 0.2, 0.86, -0.02], turn: [-0.1, 0, side * -0.16] }, (g) => {
          g.ball(fur, { at: [0, 0.34, 0], scale: [0.13, 0.4, 0.09] }).ball(accent, {
            at: [0, 0.33, 0.05],
            scale: [0.075, 0.3, 0.06],
          });
        });
        break;
      case 'pointed':
        s.cone(fur, 0.2, 0.4, {
          at: [side * 0.33, 0.98 * h, -0.02],
          turn: [0, 0, side * -0.2],
        }).cone(accent, 0.12, 0.27, {
          at: [side * 0.33, 0.95 * h, 0.08],
          turn: [0.05, 0, side * -0.2],
        });
        break;
      case 'elephant': {
        const turn = [0, side * -0.3, side * 0.1] as const;
        s.ball(fur, { at: [side * 0.74, 0.5, -0.12], turn, scale: [0.4, 0.46, 0.08] }).ball(
          accent,
          {
            at: [side * 0.74, 0.48, -0.06],
            turn,
            scale: [0.29, 0.34, 0.07],
          },
        );
        break;
      }
      case 'side': {
        const turn = [0, 0, side * -0.35] as const;
        s.ball(
          fur,
          { at: [side * (rx + 0.08), 0.62 * h, -0.02], turn, scale: [0.2, 0.12, 0.09] },
          12,
        ).ball(
          belly,
          { at: [side * (rx + 0.09), 0.61 * h, 0.04], turn, scale: [0.13, 0.07, 0.06] },
          10,
        );
        break;
      }
      case 'tufts':
        s.cone(fur, 0.13, 0.32, { at: [side * 0.38, 0.92 * h, 0], turn: [0, 0, side * -0.5] });
        break;
      default:
    }
  }
}

function drawTop(s: ShapeBuilder, { looks, has }: AnimalShape): void {
  const { fur, accent } = looks;
  if (has('antlers')) {
    for (const side of SIDES) {
      s.hose(
        '#e8c79a',
        [
          [side * 0.18, 0.86, -0.05],
          [side * 0.36, 1.14, -0.08],
          [side * 0.34, 1.46, -0.05],
        ],
        0.05,
      ).hose(
        '#e8c79a',
        [
          [side * 0.34, 1.12, -0.08],
          [side * 0.56, 1.24, -0.05],
          [side * 0.62, 1.42, -0.02],
        ],
        0.045,
      );
    }
  }
  if (has('horns')) {
    for (const side of SIDES) {
      s.tube(fur, 0.035, 0.045, 0.26, { at: [side * 0.15, 0.94, 0] }).ball(
        accent,
        { at: [side * 0.15, 1.08, 0], scale: 0.075 },
        9,
      );
    }
  }
  if (has('mohawk')) {
    for (const [up, z] of [
      [0.98, 0.2],
      [1.04, 0.04],
      [1, -0.14],
      [0.86, -0.32],
      [0.66, -0.46],
    ] as const) {
      s.ball(accent, { at: [0, up, z], scale: [0.07, 0.15, 0.13] }, 9);
    }
  }
  if (has('crest')) {
    for (const [i, color] of ['#ffd23f', '#2d9cdb', '#4cb963'].entries()) {
      const at = [0, 1.02 + i * 0.02, 0.06 - i * 0.14] as const;
      s.ball(color, { at, turn: [-0.35 - i * 0.35, 0, 0], scale: [0.06, 0.24, 0.07] }, 9);
    }
  }
}

function drawFace(s: ShapeBuilder, shape: AnimalShape): void {
  const { looks, has, headWidth: w, headHeight: h, front } = shape;
  const { fur, belly, accent, face } = looks;
  const cheeks = (y: number, x = 0.34): void => {
    for (const side of SIDES) {
      const at = [side * x * w, y * h, front * 0.8] as const;
      s.ball('#ff8f86', { at, turn: [0, side * 0.6, 0], scale: [0.1, 0.07, 0.03] }, 10);
    }
  };
  const smile = (y: number, z: number, size: number): void => {
    s.ring(INK, size, 0.02, { at: [0, y * h, z], turn: [0.1, 0, Math.PI] }, 0.5);
  };

  switch (face) {
    case 'snout':
      s.ball(accent, { at: [0, 0.29 * h, front * 0.86], scale: [0.27 * w, 0.18, 0.19] });
      for (const side of SIDES) {
        const at = [side * 0.1, 0.3 * h, front * 0.86 + 0.18] as const;
        s.ball(INK, { at, scale: [0.038, 0.06, 0.03] }, 9);
      }
      cheeks(0.33, 0.42);
      break;
    case 'muzzle':
      s.ball(has('panda') ? belly : accent, {
        at: [0, 0.27 * h, front * 0.8],
        scale: [0.25, 0.18, 0.2],
      }).ball(INK, { at: [0, 0.35 * h, front * 0.8 + 0.18], scale: [0.09, 0.065, 0.05] }, 10);
      smile(0.24, front * 0.8 + 0.195, 0.07);
      cheeks(0.3, 0.38);
      break;
    case 'long': {
      const red = has('antlers');
      s.ball(accent === INK ? fur : accent, {
        at: [0, 0.25 * h, front * 0.85],
        turn: [0.25, 0, 0],
        scale: [0.21, 0.17, 0.28],
      }).ball(
        red ? '#e8443c' : INK,
        { at: [0, 0.31 * h, front * 0.85 + 0.25], scale: red ? 0.1 : [0.085, 0.065, 0.055] },
        12,
      );
      cheeks(0.3, 0.37);
      break;
    }
    case 'wide':
      smile(0.36, front * 0.93, 0.2);
      cheeks(0.32, 0.42);
      break;
    case 'dot':
      s.ball(accent, { at: [0, 0.38 * h, front * 0.97], scale: [0.06, 0.045, 0.04] }, 9);
      smile(0.32, front * 0.95, 0.07);
      cheeks(0.3);
      break;
    case 'beak':
      s.cone(accent, 0.12, 0.26, {
        at: [0, 0.34 * h, front + 0.06],
        turn: [1.7, 0, 0],
        scale: [1.15, 1, 0.8],
      });
      cheeks(0.28);
      break;
    case 'bigBeak':
      s.hose(
        '#ffe3c9',
        [
          [0, 0.34, front * 0.7],
          [0, 0.34, front + 0.16],
          [0, 0.2, front + 0.28],
        ],
        0.12,
      ).ball(accent, { at: [0, 0.16, front + 0.29], scale: [0.115, 0.13, 0.1] }, 10);
      cheeks(0.34, 0.36);
      break;
    case 'toucanBeak':
      s.hose(
        '#ffb02e',
        [
          [0, 0.34, front * 0.7],
          [0, 0.38, front + 0.24],
          [0, 0.24, front + 0.46],
        ],
        0.14,
      ).ball(accent, { at: [0, 0.23, front + 0.47], scale: 0.13 }, 10);
      cheeks(0.34, 0.38);
      break;
    case 'curvedBeak':
      s.ball(accent, { at: [0, 0.36, front * 0.94], scale: [0.14, 0.17, 0.17] }).cone(
        accent,
        0.11,
        0.24,
        { at: [0, 0.2, front + 0.1], turn: [2.75, 0, 0] },
      );
      break;
    case 'trunk':
      s.hose(
        fur,
        [
          [0, 0.38, front * 0.7],
          [0, 0.28, front + 0.14],
          [0.04, 0.02, front + 0.22],
          [0.2, -0.04, front + 0.32],
          [0.3, 0.1, front + 0.36],
        ],
        0.115,
      );
      cheeks(0.32, 0.4);
      break;
  }

  if (has('tusks')) {
    const besideTrunk = face === 'trunk';
    for (const side of SIDES) {
      s.cone(
        '#fffdf2',
        0.055,
        besideTrunk ? 0.24 : 0.34,
        {
          at: [side * (besideTrunk ? 0.24 : 0.13), besideTrunk ? 0.14 : 0.04, front * 0.8 + 0.14],
          turn: [besideTrunk ? 2.2 : Math.PI, 0, 0],
        },
        9,
      );
    }
  }
  if (has('whiskers')) {
    for (const side of SIDES) {
      for (const tilt of [-0.12, 0.12]) {
        const at = [side * 0.33, 0.28 * h + tilt * 0.3, front * 0.92] as const;
        const turn = [0, side * -0.4, Math.PI / 2 + side * tilt * 2] as const;
        s.tube('#ffffff', 0.009, 0.009, 0.3, { at, turn }, 5);
      }
    }
  }
}

/** Drawn around the origin, so blinking can squash the eyes in place. */
export function drawEyes(s: ShapeBuilder, shape: AnimalShape): void {
  const { looks, headWidth: w } = shape;
  const front = shape.front + (shape.has('mask') || shape.has('panda') ? 0.075 : 0);
  for (const side of SIDES) {
    if (looks.eyes === 'top') {
      const x = side * 0.29 * w;
      s.ball(looks.fur, { at: [x, 0, 0.1], scale: 0.2 }, 12)
        .ball('#ffffff', { at: [x, 0.02, 0.17], scale: 0.155 }, 12)
        .ball(INK, { at: [x, 0.02, 0.27], scale: [0.09, 0.105, 0.06] }, 12)
        .ball('#ffffff', { at: [x + 0.03, 0.07, 0.32], scale: 0.032 }, 7);
    } else {
      const x = side * 0.215 * w;
      const z = front * 0.88;
      const turn = [0, side * 0.35, 0] as const;
      s.ball(INK, { at: [x, 0, z], turn, scale: [0.095, 0.125, 0.055] }, 12)
        .ball('#ffffff', { at: [x + 0.028, 0.048, z + 0.05], scale: 0.036 }, 7)
        .ball('#ffffff', { at: [x - 0.03, -0.048, z + 0.046], scale: 0.017 }, 6);
    }
  }
}
