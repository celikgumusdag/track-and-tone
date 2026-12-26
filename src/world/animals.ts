import type { CallOptions } from '../audio/dsp/synth';
import type { InstrumentId } from '../audio/instruments';
import type { Role } from '../music/types';

export type Ears = 'round' | 'long' | 'pointed' | 'floppy' | 'elephant' | 'side' | 'tufts' | 'none';
export type Face =
  'muzzle' | 'beak' | 'bigBeak' | 'curvedBeak' | 'wide' | 'trunk' | 'long' | 'dot' | 'snout';
export type Extra =
  | 'antlers'
  | 'arms8'
  | 'claws'
  | 'crest'
  | 'flippers'
  | 'horns'
  | 'mane'
  | 'mask'
  | 'mohawk'
  | 'panda'
  | 'patches'
  | 'fin'
  | 'shell'
  | 'spikes'
  | 'spout'
  | 'stripes'
  | 'tusks'
  | 'whiskers'
  | 'wings'
  | 'wool';
export type Tail = 'puff' | 'bushy' | 'thin' | 'fluke' | 'feathers' | 'none';

/** What the model builder needs to know to make an animal recognizable. */
export interface Looks {
  fur: string;
  belly: string;
  /** Snout, beak, ear lining and other details. */
  accent: string;
  ears: Ears;
  face: Face;
  tail: Tail;
  eyes?: 'front' | 'top';
  neck?: number;
  /** Width and height of the head compared with the usual animal. */
  head?: readonly [width: number, height: number];
  body?: readonly [width: number, height: number];
  extras?: readonly Extra[];
}

export interface Animal {
  id: string;
  role: Role;
  instrument: InstrumentId;
  looks: Looks;
  call: CallOptions;
}

const chirps = (from: number, to: number, seconds: number, count: number, gap = 0.05) =>
  Array.from({ length: count }, () => ({ from, to, seconds, gap }));

const MEADOW: Animal[] = [
  {
    id: 'bear',
    role: 'drums',
    instrument: 'toyKit',
    looks: {
      fur: '#9a5b34',
      belly: '#e3b27c',
      accent: '#f0cb9c',
      ears: 'round',
      face: 'muzzle',
      tail: 'puff',
      body: [1.12, 1.04],
    },
    call: {
      syllables: [{ from: 165, to: 120, seconds: 0.5 }],
      buzz: 0.9,
      mouth: 520,
      flutter: 24,
      flutterDepth: 0.5,
    },
  },
  {
    id: 'frog',
    role: 'bass',
    instrument: 'doubleBass',
    looks: {
      fur: '#58b947',
      belly: '#d9f0a0',
      accent: '#3f9137',
      ears: 'none',
      face: 'wide',
      tail: 'none',
      eyes: 'top',
      head: [1.2, 0.8],
      body: [1.1, 0.85],
    },
    call: {
      syllables: [
        { from: 190, to: 260, seconds: 0.13, gap: 0.03 },
        { from: 270, to: 360, seconds: 0.2 },
      ],
      buzz: 1,
      mouth: 900,
      flutter: 46,
      flutterDepth: 0.85,
    },
  },
  {
    id: 'robin',
    role: 'lead',
    instrument: 'flute',
    looks: {
      fur: '#6f7f96',
      belly: '#ef6a3a',
      accent: '#f7b733',
      ears: 'none',
      face: 'beak',
      tail: 'feathers',
      head: [0.94, 0.94],
      extras: ['wings'],
    },
    call: { syllables: chirps(2300, 3100, 0.08, 4), buzz: 0, mouth: 2600 },
  },
  {
    id: 'fox',
    role: 'lead',
    instrument: 'fiddle',
    looks: {
      fur: '#ee7a2d',
      belly: '#fff1dc',
      accent: '#fff1dc',
      ears: 'pointed',
      face: 'long',
      tail: 'bushy',
    },
    call: {
      syllables: [
        { from: 620, to: 880, seconds: 0.11, gap: 0.06 },
        { from: 700, to: 520, seconds: 0.18 },
      ],
      buzz: 0.6,
      mouth: 1400,
    },
  },
  {
    id: 'sheep',
    role: 'chords',
    instrument: 'accordion',
    looks: {
      fur: '#4a4152',
      belly: '#fff8ec',
      accent: '#f3b6b0',
      ears: 'side',
      face: 'long',
      tail: 'puff',
      extras: ['wool'],
    },
    call: {
      syllables: [{ from: 370, to: 330, seconds: 0.6 }],
      buzz: 1,
      mouth: 1050,
      flutter: 11,
      flutterDepth: 0.7,
    },
  },
  {
    id: 'rabbit',
    role: 'sparkle',
    instrument: 'xylophone',
    looks: {
      fur: '#d9c3e6',
      belly: '#fff6fb',
      accent: '#f59bb4',
      ears: 'long',
      face: 'dot',
      tail: 'puff',
      extras: ['whiskers'],
    },
    call: { syllables: chirps(1150, 1650, 0.07, 3, 0.07), buzz: 0.15, mouth: 1900 },
  },
  {
    id: 'cat',
    role: 'lead',
    instrument: 'harmonica',
    looks: {
      fur: '#8d93ab',
      belly: '#f4f1fa',
      accent: '#ff93ab',
      ears: 'pointed',
      face: 'dot',
      tail: 'thin',
      extras: ['whiskers', 'mask'],
    },
    call: {
      syllables: [
        { from: 520, to: 880, seconds: 0.18 },
        { from: 880, to: 470, seconds: 0.35 },
      ],
      buzz: 0.5,
      mouth: 1500,
    },
  },
  {
    id: 'pig',
    role: 'chords',
    instrument: 'ukulele',
    looks: {
      fur: '#ffa9bd',
      belly: '#ffd3dd',
      accent: '#ff7f9f',
      ears: 'pointed',
      face: 'snout',
      tail: 'thin',
      body: [1.14, 1],
    },
    call: {
      syllables: chirps(260, 190, 0.13, 3, 0.06),
      buzz: 1,
      mouth: 850,
      flutter: 34,
      flutterDepth: 0.6,
    },
  },
];

const SAVANNA: Animal[] = [
  {
    id: 'lion',
    role: 'drums',
    instrument: 'djembe',
    looks: {
      fur: '#f2b440',
      belly: '#ffe2a1',
      accent: '#fff0cc',
      ears: 'round',
      face: 'muzzle',
      tail: 'thin',
      extras: ['mane', 'whiskers'],
    },
    call: {
      syllables: [
        { from: 130, to: 190, seconds: 0.25 },
        { from: 190, to: 105, seconds: 0.5 },
      ],
      buzz: 1,
      mouth: 640,
      flutter: 30,
      flutterDepth: 0.6,
      breath: 0.2,
    },
  },
  {
    id: 'elephant',
    role: 'bass',
    instrument: 'tuba',
    looks: {
      fur: '#8fa3c4',
      belly: '#c3d0e6',
      accent: '#f2b3bd',
      ears: 'elephant',
      face: 'trunk',
      tail: 'thin',
      body: [1.15, 1],
      extras: ['tusks'],
    },
    call: {
      syllables: [
        { from: 300, to: 620, seconds: 0.22 },
        { from: 640, to: 480, seconds: 0.4 },
      ],
      buzz: 1,
      mouth: 1300,
      flutter: 38,
      flutterDepth: 0.35,
    },
  },
  {
    id: 'giraffe',
    role: 'lead',
    instrument: 'saxophone',
    looks: {
      fur: '#f6c755',
      belly: '#fff0c2',
      accent: '#b9693a',
      ears: 'side',
      face: 'long',
      tail: 'thin',
      neck: 0.62,
      head: [0.8, 0.84],
      extras: ['horns', 'patches'],
    },
    call: {
      syllables: [{ from: 420, to: 300, seconds: 0.35 }],
      buzz: 0.35,
      mouth: 700,
      breath: 0.1,
    },
  },
  {
    id: 'parrot',
    role: 'lead',
    instrument: 'panpipes',
    looks: {
      fur: '#e8433f',
      belly: '#ffd23f',
      accent: '#3b3a4a',
      ears: 'none',
      face: 'curvedBeak',
      tail: 'feathers',
      extras: ['wings', 'crest', 'mask'],
    },
    call: {
      syllables: [
        { from: 1300, to: 1900, seconds: 0.12, gap: 0.04 },
        { from: 1900, to: 1100, seconds: 0.22 },
      ],
      buzz: 0.7,
      mouth: 2300,
      flutter: 60,
      flutterDepth: 0.4,
    },
  },
  {
    id: 'zebra',
    role: 'chords',
    instrument: 'guitar',
    looks: {
      fur: '#fbfaf6',
      belly: '#ffffff',
      accent: '#38323f',
      ears: 'side',
      face: 'long',
      tail: 'thin',
      extras: ['stripes', 'mohawk'],
    },
    call: {
      syllables: chirps(760, 520, 0.12, 3, 0.03),
      buzz: 0.7,
      mouth: 1200,
      flutter: 26,
      flutterDepth: 0.4,
    },
  },
  {
    id: 'monkey',
    role: 'sparkle',
    instrument: 'kalimba',
    looks: {
      fur: '#7c4a35',
      belly: '#f0c398',
      accent: '#f0c398',
      ears: 'side',
      face: 'wide',
      tail: 'thin',
      extras: ['mask'],
    },
    call: { syllables: chirps(520, 900, 0.1, 4, 0.03), buzz: 0.4, mouth: 1100 },
  },
  {
    id: 'tiger',
    role: 'drums',
    instrument: 'bongos',
    looks: {
      fur: '#ff9326',
      belly: '#fff3df',
      accent: '#3a2a22',
      ears: 'round',
      face: 'dot',
      tail: 'thin',
      extras: ['stripes', 'mask', 'whiskers'],
    },
    call: {
      syllables: [{ from: 210, to: 140, seconds: 0.45 }],
      buzz: 1,
      mouth: 760,
      flutter: 36,
      flutterDepth: 0.5,
      breath: 0.15,
    },
  },
  {
    id: 'hippo',
    role: 'bass',
    instrument: 'bassMarimba',
    looks: {
      fur: '#a594c4',
      belly: '#d3c5e8',
      accent: '#e6b6cc',
      ears: 'round',
      face: 'snout',
      tail: 'thin',
      head: [1.14, 0.94],
      body: [1.22, 1],
    },
    call: {
      syllables: chirps(140, 100, 0.2, 2, 0.08),
      buzz: 1,
      mouth: 480,
      flutter: 20,
      flutterDepth: 0.5,
    },
  },
];

const SNOW: Animal[] = [
  {
    id: 'walrus',
    role: 'drums',
    instrument: 'timpani',
    looks: {
      fur: '#a8705a',
      belly: '#d9a489',
      accent: '#f0cdb6',
      ears: 'none',
      face: 'muzzle',
      tail: 'fluke',
      body: [1.2, 1],
      head: [1.08, 0.96],
      extras: ['tusks', 'whiskers', 'flippers'],
    },
    call: {
      syllables: [{ from: 150, to: 95, seconds: 0.45 }],
      buzz: 1,
      mouth: 420,
      flutter: 17,
      flutterDepth: 0.7,
    },
  },
  {
    id: 'seal',
    role: 'bass',
    instrument: 'euphonium',
    looks: {
      fur: '#7e93a8',
      belly: '#dbe7ef',
      accent: '#dbe7ef',
      ears: 'none',
      face: 'muzzle',
      tail: 'fluke',
      extras: ['flippers', 'whiskers'],
    },
    call: { syllables: chirps(420, 340, 0.13, 3, 0.07), buzz: 0.95, mouth: 950 },
  },
  {
    id: 'owl',
    role: 'lead',
    instrument: 'ocarina',
    looks: {
      fur: '#c9a27c',
      belly: '#fff4df',
      accent: '#f5a623',
      ears: 'tufts',
      face: 'beak',
      tail: 'none',
      head: [1.12, 0.96],
      extras: ['wings', 'mask'],
    },
    call: {
      syllables: [
        { from: 430, to: 420, seconds: 0.16, gap: 0.08 },
        { from: 440, to: 390, seconds: 0.4 },
      ],
      buzz: 0,
      mouth: 460,
      breath: 0.04,
    },
  },
  {
    id: 'husky',
    role: 'lead',
    instrument: 'harmonica',
    looks: {
      fur: '#5d6b80',
      belly: '#ffffff',
      accent: '#ffffff',
      ears: 'pointed',
      face: 'long',
      tail: 'bushy',
      extras: ['mask'],
    },
    call: {
      syllables: [
        { from: 330, to: 660, seconds: 0.3 },
        { from: 660, to: 500, seconds: 0.45 },
      ],
      buzz: 0.35,
      mouth: 800,
    },
  },
  {
    id: 'reindeer',
    role: 'chords',
    instrument: 'harp',
    looks: {
      fur: '#b07a50',
      belly: '#f1dcc0',
      accent: '#e8443c',
      ears: 'side',
      face: 'long',
      tail: 'puff',
      extras: ['antlers'],
    },
    call: { syllables: [{ from: 260, to: 210, seconds: 0.4 }], buzz: 0.8, mouth: 620 },
  },
  {
    id: 'penguin',
    role: 'sparkle',
    instrument: 'glockenspiel',
    looks: {
      fur: '#2f3e63',
      belly: '#ffffff',
      accent: '#ffb02e',
      ears: 'none',
      face: 'beak',
      tail: 'none',
      extras: ['flippers', 'mask'],
    },
    call: {
      syllables: chirps(560, 760, 0.11, 3, 0.04),
      buzz: 0.8,
      mouth: 1500,
      flutter: 42,
      flutterDepth: 0.5,
    },
  },
  {
    id: 'polarbear',
    role: 'bass',
    instrument: 'doubleBass',
    looks: {
      fur: '#f6f2e8',
      belly: '#ffffff',
      accent: '#d6e3f0',
      ears: 'round',
      face: 'muzzle',
      tail: 'puff',
      body: [1.16, 1.06],
    },
    call: {
      syllables: [{ from: 190, to: 130, seconds: 0.55 }],
      buzz: 0.8,
      mouth: 480,
      flutter: 20,
      flutterDepth: 0.4,
    },
  },
  {
    id: 'panda',
    role: 'sparkle',
    instrument: 'xylophone',
    looks: {
      fur: '#fbfaf6',
      belly: '#ffffff',
      accent: '#38323f',
      ears: 'round',
      face: 'muzzle',
      tail: 'puff',
      extras: ['panda'],
    },
    call: { syllables: chirps(700, 980, 0.09, 3, 0.06), buzz: 0.3, mouth: 1300 },
  },
];

const BEACH: Animal[] = [
  {
    id: 'crab',
    role: 'drums',
    instrument: 'bongos',
    looks: {
      fur: '#f2553f',
      belly: '#ffb08a',
      accent: '#d63a2b',
      ears: 'none',
      face: 'wide',
      tail: 'none',
      eyes: 'top',
      head: [1.25, 0.72],
      body: [1.2, 0.62],
      extras: ['claws'],
    },
    call: { syllables: chirps(900, 1250, 0.05, 5, 0.04), buzz: 0.9, mouth: 2100 },
  },
  {
    id: 'turtle',
    role: 'bass',
    instrument: 'bassMarimba',
    looks: {
      fur: '#8fca6b',
      belly: '#f6e3a4',
      accent: '#2f8f6b',
      ears: 'none',
      face: 'wide',
      tail: 'none',
      head: [0.92, 0.9],
      extras: ['shell'],
    },
    call: { syllables: [{ from: 240, to: 300, seconds: 0.4 }], buzz: 0.3, mouth: 560 },
  },
  {
    id: 'flamingo',
    role: 'lead',
    instrument: 'trumpet',
    looks: {
      fur: '#ff8fb1',
      belly: '#ffc4d6',
      accent: '#3b3a4a',
      ears: 'none',
      face: 'bigBeak',
      tail: 'feathers',
      neck: 0.6,
      head: [0.74, 0.76],
      body: [0.95, 0.9],
      extras: ['wings'],
    },
    call: { syllables: chirps(480, 420, 0.14, 2, 0.05), buzz: 1, mouth: 1150 },
  },
  {
    id: 'dolphin',
    role: 'lead',
    instrument: 'seaWhistle',
    looks: {
      fur: '#4fa9dc',
      belly: '#eaf7ff',
      accent: '#eaf7ff',
      ears: 'none',
      face: 'long',
      tail: 'fluke',
      extras: ['fin', 'flippers'],
    },
    call: {
      syllables: [
        { from: 1500, to: 3200, seconds: 0.2, gap: 0.04 },
        { from: 3000, to: 1700, seconds: 0.22 },
      ],
      buzz: 0,
      mouth: 2600,
    },
  },
  {
    id: 'octopus',
    role: 'chords',
    instrument: 'ukulele',
    looks: {
      fur: '#9a6fd6',
      belly: '#d7b8f5',
      accent: '#ff9ec4',
      ears: 'none',
      face: 'dot',
      tail: 'none',
      head: [1.12, 1.16],
      body: [0.8, 0.55],
      extras: ['arms8'],
    },
    call: { syllables: chirps(330, 520, 0.1, 4, 0.02), buzz: 0.1, mouth: 700 },
  },
  {
    id: 'pufferfish',
    role: 'sparkle',
    instrument: 'steelPan',
    looks: {
      fur: '#ffcf3f',
      belly: '#fffbe6',
      accent: '#f08a24',
      ears: 'none',
      face: 'dot',
      tail: 'fluke',
      head: [1.24, 1.1],
      body: [0.7, 0.4],
      extras: ['spikes', 'flippers'],
    },
    call: { syllables: [{ from: 620, to: 240, seconds: 0.3 }], buzz: 0.2, mouth: 800, breath: 0.3 },
  },
  {
    id: 'duck',
    role: 'lead',
    instrument: 'harmonica',
    looks: {
      fur: '#ffd93b',
      belly: '#fff3a8',
      accent: '#ff8a1f',
      ears: 'none',
      face: 'beak',
      tail: 'feathers',
      extras: ['wings'],
    },
    call: { syllables: chirps(620, 430, 0.14, 3, 0.05), buzz: 1, mouth: 1700 },
  },
  {
    id: 'whale',
    role: 'bass',
    instrument: 'tuba',
    looks: {
      fur: '#5b7fd1',
      belly: '#e8f1ff',
      accent: '#8fd8ff',
      ears: 'none',
      face: 'wide',
      tail: 'fluke',
      head: [1.2, 0.96],
      body: [1.2, 0.94],
      extras: ['flippers', 'spout'],
    },
    call: {
      syllables: [
        { from: 180, to: 420, seconds: 0.5 },
        { from: 420, to: 230, seconds: 0.45 },
      ],
      buzz: 0.2,
      mouth: 640,
    },
  },
];

export const ROSTERS = {
  meadow: MEADOW,
  savanna: SAVANNA,
  snow: SNOW,
  beach: BEACH,
} as const;

export const ALL_ANIMALS: readonly Animal[] = Object.values(ROSTERS).flat();
