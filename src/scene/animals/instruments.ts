import type { InstrumentId } from '../../audio/instruments';
import type { ShapeBuilder } from '../shapes';

type Draw = (shapes: ShapeBuilder) => void;

const WOOD = '#c9803f';
const DARK = '#4a3040';
const GOLD = '#ffc53a';
const SKIN = '#fff3d9';
const FLAT = [Math.PI / 2, 0, 0] as const;

const drum =
  (shell: string, rim: string, radius: number, height: number, waist = 1): Draw =>
  (s) => {
    s.tube(shell, radius, radius * waist, height)
      .tube(SKIN, radius * 0.95, radius * 0.95, 0.04, { at: [0, height / 2 + 0.015, 0] })
      .ring(rim, radius, 0.035, { at: [0, height / 2, 0], turn: FLAT });
  };

const strings =
  (body: string, size: number, neck: number): Draw =>
  (s) => {
    s.group({ turn: [0, 0, 0.75] }, (g) => {
      g.ball(body, { at: [0, -0.12 * size, 0], scale: [0.3 * size, 0.28 * size, 0.1] })
        .ball(body, { at: [0, 0.14 * size, 0], scale: [0.22 * size, 0.21 * size, 0.1] })
        .ball(DARK, { at: [0, 0.03, 0.08], scale: [0.08 * size, 0.08 * size, 0.03] })
        .box(DARK, [0.07, neck, 0.06], { at: [0, 0.24 * size + neck / 2, 0.04] })
        .box(GOLD, [0.12, 0.12, 0.07], { at: [0, 0.24 * size + neck, 0.04] });
    });
  };

const flute: Draw = (s) => {
  s.group({ at: [0.12, 0.2, 0], turn: [0, 0, 1.25] }, (g) => {
    g.tube('#cfd8e6', 0.05, 0.05, 0.72)
      .ball(GOLD, { at: [0, 0.36, 0], scale: 0.065 }, 10)
      .ball(GOLD, { at: [0, -0.36, 0], scale: 0.065 }, 10);
    for (const y of [-0.18, -0.04, 0.1]) g.ball(DARK, { at: [0, y, 0.045], scale: 0.022 }, 6);
  });
};

const horn =
  (color: string, size: number): Draw =>
  (s) => {
    s.group({ scale: size }, (g) => {
      g.ring(color, 0.17, 0.05)
        .tube(color, 0.05, 0.05, 0.5, { at: [0.17, 0.16, 0] })
        .tube(color, 0.25, 0.05, 0.26, { at: [0.17, 0.5, 0.04], turn: [0.35, 0, 0] })
        .tube('#b77b16', 0.21, 0.21, 0.01, { at: [0.17, 0.625, 0.09], turn: [0.35, 0, 0] });
    });
  };

const bars =
  (colors: readonly string[], width: number): Draw =>
  (s) => {
    s.box(WOOD, [width, 0.07, 0.34], { at: [0, -0.05, 0] });
    colors.forEach((color, i) => {
      const x = (i / (colors.length - 1) - 0.5) * (width - 0.12);
      s.box(color, [0.09, 0.05, 0.42 - i * 0.03], { at: [x, 0.02, 0] }, 0.02);
    });
  };

/** The small instrument each animal holds in front of its belly. */
export const INSTRUMENT_MODELS: Record<InstrumentId, Draw> = {
  toyKit: drum('#e5412d', GOLD, 0.3, 0.3),
  djembe: drum('#a65a2e', '#2e9e8f', 0.27, 0.46, 0.55),
  timpani: (s) => {
    s.dome('#d98035', { at: [0, 0.12, 0], turn: [Math.PI, 0, 0], scale: [0.34, 0.3, 0.34] })
      .tube(SKIN, 0.32, 0.32, 0.04, { at: [0, 0.13, 0] })
      .ring(GOLD, 0.34, 0.03, { at: [0, 0.12, 0], turn: FLAT });
  },
  bongos: (s) => {
    s.group({ at: [-0.19, 0, 0] }, drum('#13a08c', GOLD, 0.17, 0.26));
    s.group({ at: [0.18, 0, 0] }, drum('#ff9f2e', GOLD, 0.2, 0.26));
  },

  doubleBass: strings('#a4532a', 1.15, 0.42),
  tuba: horn(GOLD, 1.12),
  euphonium: horn('#f3a63a', 1),
  bassMarimba: bars(['#7a4a2d', '#8f5a35', '#a56a3e', '#b97b49'], 0.74),

  accordion: (s) => {
    s.box('#e5412d', [0.16, 0.38, 0.22], { at: [-0.25, 0, 0] })
      .box('#e5412d', [0.16, 0.38, 0.22], { at: [0.25, 0, 0] })
      .box(SKIN, [0.06, 0.3, 0.05], { at: [0.27, 0, 0.11] }, 0.02);
    for (let i = 0; i < 5; i++) {
      const color = i % 2 ? '#2f3e63' : '#ffd75e';
      s.box(color, [0.07, 0.31, 0.17], { at: [-0.14 + i * 0.07, 0, 0] }, 0.02);
    }
  },
  guitar: strings('#e98a2e', 1.05, 0.4),
  harp: (s) => {
    s.group({ at: [0, 0.1, 0] }, (g) => {
      g.hose(
        GOLD,
        [
          [-0.22, -0.34, 0],
          [-0.26, 0.28, 0],
          [0, 0.36, 0],
          [0.26, 0.24, 0],
        ],
        0.045,
      ).hose(
        '#e59a22',
        [
          [0.26, 0.24, 0],
          [0.08, -0.12, 0],
          [-0.22, -0.34, 0],
        ],
        0.05,
      );
      for (let i = 0; i < 4; i++) {
        const at = [-0.17 + i * 0.09, 0.05 + i * 0.045, 0] as const;
        g.tube('#ffffff', 0.009, 0.009, 0.5 - i * 0.1, { at }, 6);
      }
    });
  },
  ukulele: strings('#ff7fa8', 0.85, 0.28),

  flute,
  fiddle: (s) => {
    strings('#b1521f', 0.82, 0.26)(s);
    s.tube(SKIN, 0.015, 0.015, 0.7, { at: [0.05, 0.02, 0.16], turn: [0, 0, -0.6] }, 6);
  },
  panpipes: (s) => {
    for (let i = 0; i < 5; i++) {
      const length = 0.5 - i * 0.07;
      s.tube(WOOD, 0.045, 0.045, length, { at: [(i - 2) * 0.095, 0.3 - length / 2, 0] }, 10);
    }
    s.box('#e5412d', [0.5, 0.06, 0.11], { at: [0, 0.16, 0] }, 0.02);
  },
  saxophone: (s) => {
    s.hose(
      GOLD,
      [
        [-0.1, 0.42, 0],
        [0, 0.34, 0],
        [0.02, -0.14, 0],
        [0.16, -0.22, 0.02],
        [0.25, -0.02, 0.05],
      ],
      0.055,
    )
      .tube(GOLD, 0.15, 0.06, 0.2, { at: [0.28, 0.09, 0.06], turn: [0.2, 0, -0.15] })
      .ball(SKIN, { at: [0.03, 0.12, 0.06], scale: 0.03 }, 6)
      .ball(SKIN, { at: [0.03, 0, 0.06], scale: 0.03 }, 6);
  },
  ocarina: (s) => {
    s.ball('#2e9e8f', { at: [0, 0.18, 0], scale: [0.26, 0.17, 0.14] }).tube(
      '#2e9e8f',
      0.05,
      0.07,
      0.14,
      { at: [-0.08, 0.34, 0] },
    );
    for (const x of [-0.1, 0.02, 0.14]) s.ball(SKIN, { at: [x, 0.19, 0.125], scale: 0.03 }, 6);
  },
  harmonica: (s) => {
    s.box('#cfd8e6', [0.52, 0.15, 0.13], { at: [0, 0.24, 0] }).box('#e5412d', [0.46, 0.05, 0.15], {
      at: [0, 0.24, 0],
    });
  },
  trumpet: (s) => {
    s.group({ at: [0, 0.2, 0.05], turn: [0, 0, -1.15] }, (g) => {
      g.tube(GOLD, 0.03, 0.03, 0.62)
        .tube(GOLD, 0.16, 0.03, 0.2, { at: [0, 0.38, 0] })
        .ring(GOLD, 0.1, 0.025, { at: [0.08, 0, 0], scale: [0.8, 1.5, 1] });
    });
  },
  seaWhistle: (s) => {
    s.cone('#ffe0cf', 0.19, 0.44, { at: [0.08, 0.16, 0], turn: [0, 0, 1.2] })
      .ball('#ff9e80', { at: [-0.09, 0.09, 0.02], scale: [0.17, 0.19, 0.15] })
      .ball('#ffe0cf', { at: [-0.05, 0.12, 0.06], scale: [0.14, 0.15, 0.13] });
  },

  xylophone: bars(['#e5412d', '#ff9f2e', '#ffd23f', '#4cb963', '#2d9cdb', '#8b5bd1'], 0.78),
  kalimba: (s) => {
    s.box('#9b5f35', [0.42, 0.4, 0.1], {}, 0.05).ball(DARK, {
      at: [0, -0.07, 0.05],
      scale: [0.07, 0.07, 0.02],
    });
    for (let i = 0; i < 5; i++) {
      const length = 0.2 + (2 - Math.abs(i - 2)) * 0.05;
      s.box('#e6ebf2', [0.035, length, 0.02], { at: [(i - 2) * 0.07, 0.12, 0.07] }, 0.008);
    }
  },
  glockenspiel: bars(['#8fd3e8', '#a9def0', '#c4e9f7', '#def4fc', '#f3fbff'], 0.72),
  steelPan: (s) => {
    s.tube('#c7d2e0', 0.36, 0.33, 0.18).tube('#94a5bb', 0.3, 0.3, 0.02, { at: [0, 0.09, 0] });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const at = [Math.cos(angle) * 0.2, 0.1, Math.sin(angle) * 0.2] as const;
      s.ball('#dfe8f3', { at, scale: [0.08, 0.02, 0.08] }, 8);
    }
  },
};
