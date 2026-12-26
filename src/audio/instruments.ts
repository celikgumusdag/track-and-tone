import type { DrumLane } from '../music/types';
import { blown, modal, pluck, rattle, type Samples, skin } from './dsp/synth';

export interface PitchedInstrument {
  kind: 'pitched';
  /** Octaves above or below the written note, so each instrument sits in its natural range. */
  octave: number;
  gain: number;
  /** True when the note stops with the finger, false when it rings out by itself. */
  sustained: boolean;
  render(frequency: number): Samples;
}

export interface DrumKit {
  kind: 'drums';
  gain: number;
  lanes: Record<DrumLane, () => Samples>;
}

export type Instrument = PitchedInstrument | DrumKit;

const struck = (
  octave: number,
  gain: number,
  render: PitchedInstrument['render'],
): PitchedInstrument => ({ kind: 'pitched', octave, gain, sustained: false, render });

const held = (
  octave: number,
  gain: number,
  render: PitchedInstrument['render'],
): PitchedInstrument => ({ kind: 'pitched', octave, gain, sustained: true, render });

/** Harmonics that fall off by a power of their number. */
const slope = (count: number, power: number): number[] =>
  Array.from({ length: count }, (_, i) => 1 / (i + 1) ** power);

const oddHarmonics = (count: number, power: number, even = 0.08): number[] =>
  slope(count, power).map((level, i) => (i % 2 === 0 ? level : level * even));

export const INSTRUMENTS = {
  // Drums
  toyKit: {
    kind: 'drums',
    gain: 0.8,
    lanes: {
      low: () => skin({ from: 170, to: 62, decay: 0.32, slap: 0.12, slapTone: 900 }),
      mid: () => skin({ from: 260, to: 185, decay: 0.16, slap: 0.75, slapTone: 2600 }),
      high: () => rattle({ tone: 7200, q: 0.9, decay: 0.07 }),
    },
  },
  djembe: {
    kind: 'drums',
    gain: 0.85,
    lanes: {
      low: () => skin({ from: 150, to: 84, decay: 0.42, slap: 0.1, slapTone: 600 }),
      mid: () => skin({ from: 420, to: 290, decay: 0.18, slap: 0.4, slapTone: 1700 }),
      high: () => skin({ from: 620, to: 470, decay: 0.09, slap: 0.8, slapTone: 3200 }),
    },
  },
  timpani: {
    kind: 'drums',
    gain: 0.8,
    lanes: {
      low: () => skin({ from: 112, to: 98, decay: 1.1, slap: 0.1, slapTone: 400, overtone: 0.5 }),
      mid: () => skin({ from: 162, to: 147, decay: 0.7, slap: 0.12, slapTone: 500, overtone: 0.5 }),
      high: () => rattle({ tone: 6400, q: 9, decay: 0.32, grains: 900 }),
    },
  },
  bongos: {
    kind: 'drums',
    gain: 0.75,
    lanes: {
      low: () => skin({ from: 260, to: 200, decay: 0.24, slap: 0.2, slapTone: 1100 }),
      mid: () => skin({ from: 430, to: 370, decay: 0.15, slap: 0.4, slapTone: 2100 }),
      high: () =>
        modal(2350, {
          partials: [
            [1, 1, 0.06],
            [1.51, 0.5, 0.04],
          ],
          knock: 0.3,
          seconds: 0.09,
        }),
    },
  },

  // Bass
  doubleBass: struck(-2, 0.95, (f) => pluck(f, { brightness: 0.22, decay: 1.3, body: 0.55 })),
  tuba: held(-2, 0.42, (f) =>
    blown(f, { harmonics: slope(9, 1.15), attack: 0.07, bloom: 0.012, scoop: 0.6, breath: 0.03 }),
  ),
  euphonium: held(-1, 0.3, (f) =>
    blown(f, { harmonics: slope(8, 1.5), attack: 0.09, bloom: 0.02, vibrato: 0.12, scoop: 0.4 }),
  ),
  bassMarimba: struck(-2, 0.9, (f) =>
    modal(f, {
      partials: [
        [1, 1, 1.1],
        [2, 0.42, 0.8],
        [3.93, 0.4, 0.22],
        [9.2, 0.12, 0.08],
      ],
      knock: 0.35,
      seconds: 1.2,
    }),
  ),

  // Chords
  accordion: held(0, 0.38, (f) =>
    blown(f, { harmonics: slope(12, 0.95), attack: 0.05, ensemble: 0.09 }),
  ),
  guitar: struck(-1, 0.95, (f) => pluck(f, { brightness: 0.6, decay: 1.4, body: 0.12 })),
  harp: struck(0, 0.8, (f) => pluck(f, { brightness: 0.35, decay: 2.2, body: 0.3, seconds: 2 })),
  ukulele: struck(0, 1.0, (f) => pluck(f, { brightness: 0.5, decay: 0.6, seconds: 0.8 })),

  // Leads
  flute: held(1, 0.36, (f) =>
    blown(f, { harmonics: [1, 0.32, 0.12, 0.04], attack: 0.06, breath: 0.16, vibrato: 0.22 }),
  ),
  fiddle: held(0, 0.42, (f) =>
    blown(f, {
      harmonics: [1, 0.72, 0.6, 0.34, 0.36, 0.2, 0.16, 0.12, 0.08, 0.06],
      attack: 0.08,
      vibrato: 0.28,
      vibratoRate: 5.8,
      breath: 0.03,
    }),
  ),
  panpipes: held(1, 0.36, (f) =>
    blown(f, { harmonics: [1, 0.06, 0.2, 0.02, 0.05], attack: 0.035, breath: 0.42, scoop: 0.3 }),
  ),
  saxophone: held(0, 0.42, (f) =>
    blown(f, {
      harmonics: [1, 0.85, 0.55, 0.5, 0.3, 0.26, 0.14, 0.1, 0.06],
      attack: 0.05,
      bloom: 0.008,
      vibrato: 0.24,
      scoop: 0.9,
      breath: 0.06,
    }),
  ),
  ocarina: held(1, 0.34, (f) =>
    blown(f, { harmonics: [1, 0.05, 0.06], attack: 0.05, breath: 0.1, vibrato: 0.18, scoop: 0.4 }),
  ),
  harmonica: held(0, 0.4, (f) =>
    blown(f, {
      harmonics: oddHarmonics(12, 0.75, 0.55),
      attack: 0.06,
      ensemble: 0.05,
      vibrato: 0.2,
      scoop: 0.5,
    }),
  ),
  trumpet: held(0, 0.42, (f) =>
    blown(f, {
      harmonics: [0.8, 1, 0.9, 0.62, 0.42, 0.28, 0.18, 0.1],
      attack: 0.03,
      bloom: 0.012,
      vibrato: 0.16,
      scoop: 0.3,
    }),
  ),
  seaWhistle: held(1, 0.34, (f) =>
    blown(f, { harmonics: [1, 0.12], attack: 0.09, vibrato: 0.4, vibratoRate: 5, scoop: 2.4 }),
  ),

  // Sparkle
  xylophone: struck(1, 0.7, (f) =>
    modal(f, {
      partials: [
        [1, 1, 0.5],
        [3, 0.4, 0.2],
        [6.1, 0.16, 0.08],
      ],
      knock: 0.4,
      seconds: 0.6,
    }),
  ),
  kalimba: struck(0, 0.75, (f) =>
    modal(f, {
      partials: [
        [1, 1, 1.4],
        [2.01, 0.12, 0.7],
        [5.4, 0.22, 0.12],
        [8.9, 0.08, 0.06],
      ],
      knock: 0.25,
    }),
  ),
  glockenspiel: struck(1, 0.55, (f) =>
    modal(f, {
      partials: [
        [1, 1, 1.8],
        [2.76, 0.35, 0.7],
        [5.4, 0.12, 0.25],
      ],
      knock: 0.1,
      seconds: 1.8,
    }),
  ),
  steelPan: struck(0, 0.8, (f) =>
    modal(f, {
      partials: [
        [1, 1, 1.1],
        [2, 0.62, 0.8],
        [3.01, 0.3, 0.5],
        [4.02, 0.16, 0.3],
      ],
      knock: 0.18,
      tremolo: 0.18,
    }),
  ),
} as const satisfies Record<string, Instrument>;

export type InstrumentId = keyof typeof INSTRUMENTS;
