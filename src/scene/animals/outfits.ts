import type { Skin } from '../../world/skins';
import type { ShapeBuilder } from '../shapes';
import { type AnimalShape, INK, SIDES } from './shape';

const GOLD = '#ffc53a';
const FLAT = [Math.PI / 2, 0, 0] as const;

/** Things worn around the neck. */
export function drawOutfit(s: ShapeBuilder, skin: Skin, shape: AnimalShape): void {
  const { neck, bodyWidth, bodyTop } = shape;
  const { color, trim } = skin;
  const y = bodyTop + neck * 0.2 - 0.09;
  const reach = neck > 0 ? 0.25 : 0.36 * bodyWidth;
  if (skin.outfit === 'scarf') {
    s.ring(color, reach, 0.1, { at: [0, y, 0.02], turn: FLAT, scale: [1, 1, 0.9] })
      .box(color, [0.17, 0.4, 0.09], { at: [0.24, y - 0.2, reach + 0.05], turn: [-0.18, 0, 0.12] })
      .box(
        trim,
        [0.18, 0.07, 0.1],
        { at: [0.262, y - 0.35, reach + 0.08], turn: [-0.18, 0, 0.12] },
        0.02,
      );
  } else if (skin.outfit === 'bowTie') {
    for (const side of SIDES) {
      s.cone(color, 0.12, 0.2, {
        at: [side * 0.1, y, reach + 0.1],
        turn: [0, 0, side * (Math.PI / 2)],
        scale: [1, 1, 0.6],
      });
    }
    s.ball(trim, { at: [0, y, reach + 0.12], scale: 0.06 }, 9);
  }
}

export function drawGlasses(s: ShapeBuilder, skin: Skin, shape: AnimalShape): void {
  if (skin.outfit !== 'glasses' && skin.outfit !== 'sunglasses') return;
  const { looks, headWidth, eyeHeight: y, front } = shape;
  const top = looks.eyes === 'top';
  const z = top ? 0.33 : front * 0.88 + 0.09;
  const x = (top ? 0.29 : 0.225) * headWidth;
  for (const side of SIDES) {
    s.ring(skin.color, 0.165, 0.028, { at: [side * x, y, z] });
    if (skin.outfit === 'sunglasses') {
      s.ball(INK, { at: [side * x, y, z], scale: [0.155, 0.15, 0.02] }, 14).ball(
        '#6f7ea8',
        { at: [side * x - 0.05, y + 0.05, z + 0.016], scale: [0.045, 0.03, 0.01] },
        8,
      );
    }
  }
  s.box(skin.color, [Math.max(0.05, 2 * x - 0.32), 0.035, 0.03], { at: [0, y + 0.03, z] }, 0.01);
}

export function drawHat(s: ShapeBuilder, skin: Skin, shape: AnimalShape): void {
  if (!skin.hat) return;
  const { looks, has, headHeight } = shape;
  const topEyes = looks.eyes === 'top';
  // Hats that cover the whole head do not fit over ears and antlers, so they perch on top.
  const crowded = looks.ears === 'long' || has('antlers') || has('horns') || topEyes;
  const y = (topEyes ? 0.9 : 0.93) * headHeight + (has('wool') ? 0.16 : 0);
  const turn = [-0.08, 0, crowded ? 0 : 0.14] as const;

  s.group({ at: [0, y, 0.02], turn, scale: crowded ? 0.72 : 1 }, (g) =>
    HATS[skin.hat ?? 'cap'](g, skin),
  );
}

const HATS: Record<NonNullable<Skin['hat']>, (s: ShapeBuilder, skin: Skin) => void> = {
  party: (s, { color, trim }) => {
    s.cone(color, 0.24, 0.52, { at: [0, 0.24, 0] }, 20)
      .ball(trim, { at: [0, 0.52, 0], scale: 0.085 }, 10)
      .ring(trim, 0.235, 0.035, { turn: FLAT })
      .ring(trim, 0.15, 0.022, { at: [0, 0.18, 0], turn: FLAT });
  },
  crown: (s, { color }) => {
    s.tube(GOLD, 0.29, 0.26, 0.17, { at: [0, 0.07, 0] });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * 0.26;
      const z = Math.sin(angle) * 0.26;
      s.cone(GOLD, 0.09, 0.2, { at: [x, 0.22, z] }, 6).ball(
        color,
        { at: [x, 0.33, z], scale: 0.045 },
        7,
      );
    }
  },
  beanie: (s, { color, trim }) => {
    s.dome(color, { at: [0, -0.12, 0], scale: [0.46, 0.4, 0.44] })
      .ring(trim, 0.43, 0.075, { at: [0, -0.08, 0], turn: FLAT })
      .ball('#ffffff', { at: [0, 0.32, 0], scale: 0.12 }, 10);
  },
  flower: (s, { color, trim }) => {
    s.group({ at: [0.24, 0.02, 0.24], turn: [0.7, 0.2, -0.3] }, (petals) => {
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const at = [Math.cos(angle) * 0.13, 0, Math.sin(angle) * 0.13] as const;
        petals.ball(color, { at, scale: [0.095, 0.05, 0.095] }, 9);
      }
      petals.ball(trim, { at: [0, 0.03, 0], scale: 0.075 }, 9);
    });
  },
  bow: (s, { color, trim }) => {
    s.group({ at: [0, 0.06, 0.12] }, (bow) => {
      for (const side of SIDES) {
        bow.cone(color, 0.18, 0.28, {
          at: [side * 0.15, 0, 0],
          turn: [0, 0, side * (Math.PI / 2)],
          scale: [1, 1, 0.55],
        });
      }
      bow.ball(trim, { scale: 0.085 }, 10);
    });
  },
  topHat: (s, { color, trim }) => {
    s.tube(color, 0.4, 0.4, 0.045)
      .tube(color, 0.27, 0.24, 0.38, { at: [0, 0.2, 0] })
      .tube(trim, 0.255, 0.255, 0.09, { at: [0, 0.075, 0] });
  },
  cap: (s, { color, trim }) => {
    s.dome(color, { at: [0, -0.12, 0], scale: [0.44, 0.34, 0.42] })
      .ball(trim, { at: [0, -0.1, 0.4], scale: [0.29, 0.035, 0.24] })
      .ball(trim, { at: [0, 0.22, 0], scale: 0.05 }, 8);
  },
};
