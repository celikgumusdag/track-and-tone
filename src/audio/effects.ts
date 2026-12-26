import { blown, call, createNoise, finish, modal, rattle, SAMPLE_RATE } from './dsp/synth';

/** Short sounds that answer a touch or mark a moment. */
export const EFFECTS = {
  /** A finger on the grass. Tuned to C5 so it can be moved to the song's key. */
  drop: () =>
    modal(523.25, {
      partials: [
        [1, 1, 0.5],
        [2.01, 0.3, 0.3],
        [4.1, 0.1, 0.1],
      ],
      knock: 0.1,
      seconds: 0.55,
    }),
  hop: () => call({ syllables: [{ from: 280, to: 760, seconds: 0.2 }], buzz: 0.05, mouth: 700 }),
  land: () =>
    modal(130, {
      partials: [
        [1, 1, 0.12],
        [2.4, 0.3, 0.05],
      ],
      knock: 1.2,
      seconds: 0.16,
    }),
  /** Two-tone steam whistle. */
  whistle: () => {
    const low = blown(587.3, {
      harmonics: [1, 0.3, 0.12],
      attack: 0.06,
      breath: 0.5,
      seconds: 0.7,
    });
    const high = blown(740, { harmonics: [1, 0.3, 0.12], attack: 0.06, breath: 0.5, seconds: 0.7 });
    return finish(low.map((value, i) => value + (high[i] ?? 0)));
  },
  chuff: () => rattle({ tone: 1500, q: 0.5, decay: 0.11, attack: 0.012 }),
  clack: () =>
    modal(1040, {
      partials: [
        [1, 1, 0.03],
        [2.3, 0.4, 0.02],
      ],
      knock: 0.8,
      seconds: 0.05,
    }),
  twinkle: () => {
    const out = new Float32Array(Math.floor(SAMPLE_RATE * 1.1));
    [1046.5, 1318.5, 1568, 2093].forEach((frequency, index) => {
      const bell = modal(frequency, {
        partials: [
          [1, 1, 0.7],
          [2.76, 0.2, 0.3],
        ],
        seconds: 0.7,
      });
      const start = Math.floor(index * 0.075 * SAMPLE_RATE);
      for (let i = 0; i < bell.length && start + i < out.length; i++) {
        out[start + i] = (out[start + i] ?? 0) + (bell[i] ?? 0) * 0.6;
      }
    });
    return finish(out);
  },
  /** The balloon carries everyone to the next world. */
  whoosh: () => {
    const out = new Float32Array(Math.floor(SAMPLE_RATE * 1.5));
    const noise = createNoise(71);
    let low = 0;
    let band = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length;
      const cutoff = 0.02 + 0.3 * Math.sin(Math.PI * t) ** 2;
      band += cutoff * (noise() - low - band * 0.7);
      low += cutoff * band;
      out[i] = band * Math.sin(Math.PI * t);
    }
    return finish(out);
  },
  firework: () => {
    const out = rattle({ tone: 3400, q: 0.6, decay: 0.8, attack: 0.004, grains: 420 });
    const thump = modal(74, { partials: [[1, 1, 0.3]], knock: 1, seconds: 0.35 });
    for (let i = 0; i < thump.length && i < out.length; i++)
      out[i] = (out[i] ?? 0) * 0.5 + (thump[i] ?? 0);
    return finish(out);
  },
} as const;

export type EffectId = keyof typeof EFFECTS;
