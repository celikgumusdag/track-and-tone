import type { CallOptions } from '../audio/dsp/synth';
import type { InstrumentId } from '../audio/instruments';
import type { Role } from '../music/types';

export type Ears = 'round' | 'long' | 'pointed' | 'floppy' | 'elephant' | 'side' | 'tufts' | 'none';
export type Face =
  | 'muzzle'
  | 'beak'
  | 'bigBeak'
  | 'curvedBeak'
  | 'wide'
  | 'trunk'
  | 'long'
  | 'dot'
  | 'snout'
  | 'toucanBeak';
export type Extra =
  | 'antlers'
  | 'arms8'
  | 'claws'
  | 'crest'
  | 'flippers'
  | 'frill'
  | 'humps'
  | 'panel'
  | 'plates'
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
      syllables: [{ from: 95, to: 70, via: 135, seconds: 0.75, vowel: ['o', 'u'] }],
      mouth: 0.7,
      rough: 0.6,
      flutter: 22,
      flutterDepth: 0.35,
      breath: 0.1,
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
        { from: 150, to: 190, seconds: 0.13, gap: 0.05, vowel: ['u', 'o'] },
        { from: 170, to: 260, seconds: 0.24, vowel: ['u', 'a'] },
      ],
      flutter: 42,
      flutterDepth: 0.95,
      mouth: 1.1,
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
    call: {
      syllables: [
        { kind: 'whistle', from: 2600, to: 3900, seconds: 0.07, gap: 0.03 },
        { kind: 'whistle', from: 3600, to: 2500, seconds: 0.09, gap: 0.03 },
        { kind: 'whistle', from: 2900, to: 4200, seconds: 0.07, gap: 0.05 },
        { kind: 'whistle', from: 3300, to: 3300, seconds: 0.22 },
      ],
      flutter: 18,
      flutterDepth: 0.3,
    },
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
        { from: 520, to: 620, via: 1150, seconds: 0.14, gap: 0.09, vowel: ['i', 'a'] },
        { from: 560, to: 500, via: 1050, seconds: 0.2, vowel: ['a', 'o'] },
      ],
      mouth: 1.15,
      breath: 0.25,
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
      syllables: [{ from: 330, to: 290, seconds: 0.8, vowel: ['e', 'a'] }],
      flutter: 9,
      flutterDepth: 0.8,
      vibrato: 0.9,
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
    call: {
      syllables: [
        { kind: 'whistle', from: 1500, to: 2100, seconds: 0.05, gap: 0.07 },
        { kind: 'whistle', from: 1700, to: 2300, seconds: 0.05, gap: 0.07 },
        { kind: 'air', from: 5200, to: 4200, seconds: 0.05, gap: 0.04 },
        { kind: 'air', from: 5200, to: 4200, seconds: 0.05 },
      ],
    },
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
      syllables: [{ from: 520, to: 480, via: 880, seconds: 0.75, vowel: ['i', 'u'] }],
      mouth: 1.25,
      vibrato: 0.3,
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
      syllables: [
        { from: 150, to: 230, seconds: 0.14, gap: 0.06, vowel: ['o', 'm'] },
        { from: 170, to: 240, seconds: 0.14, gap: 0.08, vowel: ['o', 'm'] },
        { from: 900, to: 1600, via: 1900, seconds: 0.28, vowel: ['i', 'e'], level: 0.7 },
      ],
      rough: 0.7,
      breath: 0.35,
      flutter: 38,
      flutterDepth: 0.4,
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
      syllables: [{ from: 110, to: 75, via: 185, seconds: 1.15, vowel: ['a', 'o'] }],
      mouth: 0.65,
      rough: 0.9,
      breath: 0.45,
      flutter: 28,
      flutterDepth: 0.55,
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
      syllables: [{ from: 320, to: 520, via: 760, seconds: 1, vowel: ['e', 'a'] }],
      mouth: 1.2,
      rough: 0.35,
      breath: 0.15,
      flutter: 34,
      flutterDepth: 0.45,
      vibrato: 0.5,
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
      syllables: [
        { from: 120, to: 135, seconds: 0.35, gap: 0.1, vowel: ['m', 'm'] },
        { from: 135, to: 95, seconds: 0.55, vowel: ['m', 'u'] },
      ],
      mouth: 0.85,
      vibrato: 0.4,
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
        { from: 900, to: 1500, via: 1700, seconds: 0.16, gap: 0.05, vowel: ['e', 'i'] },
        { from: 1300, to: 700, via: 1500, seconds: 0.26, vowel: ['a', 'o'] },
      ],
      mouth: 1.5,
      flutter: 65,
      flutterDepth: 0.45,
      breath: 0.2,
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
      syllables: [
        { from: 700, to: 900, seconds: 0.13, gap: 0.03, vowel: ['i', 'e'] },
        { from: 620, to: 800, seconds: 0.13, gap: 0.03, vowel: ['i', 'e'] },
        { from: 520, to: 680, seconds: 0.13, gap: 0.03, vowel: ['i', 'e'] },
        { from: 380, to: 240, seconds: 0.3, vowel: ['o', 'a'] },
      ],
      flutter: 24,
      flutterDepth: 0.3,
      breath: 0.2,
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
    call: {
      syllables: [
        { from: 320, to: 520, seconds: 0.11, gap: 0.07, vowel: ['u', 'u'] },
        { from: 360, to: 600, seconds: 0.11, gap: 0.07, vowel: ['u', 'u'] },
        { from: 700, to: 1100, seconds: 0.1, gap: 0.02, vowel: ['a', 'a'] },
        { from: 760, to: 1200, seconds: 0.1, gap: 0.02, vowel: ['a', 'a'] },
        { from: 820, to: 1250, seconds: 0.12, vowel: ['a', 'a'] },
      ],
      mouth: 1.3,
    },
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
      syllables: [
        { from: 160, to: 90, via: 240, seconds: 0.28, gap: 0.1, vowel: ['a', 'o'] },
        { kind: 'air', from: 2200, to: 900, seconds: 0.45, level: 0.8 },
      ],
      mouth: 0.8,
      rough: 0.8,
      breath: 0.4,
      flutter: 34,
      flutterDepth: 0.6,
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
      syllables: [
        { from: 105, to: 80, seconds: 0.2, gap: 0.08, vowel: ['o', 'o'] },
        { from: 115, to: 85, seconds: 0.2, gap: 0.08, vowel: ['o', 'o'] },
        { from: 125, to: 75, seconds: 0.4, vowel: ['o', 'u'] },
      ],
      mouth: 0.6,
      rough: 1,
      flutter: 18,
      flutterDepth: 0.4,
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
      syllables: [
        { from: 130, to: 90, seconds: 0.22, gap: 0.06, vowel: ['o', 'u'] },
        { from: 140, to: 85, seconds: 0.22, gap: 0.06, vowel: ['o', 'u'] },
        { kind: 'air', from: 700, to: 400, seconds: 0.25, level: 0.5 },
      ],
      mouth: 0.55,
      rough: 0.5,
      flutter: 14,
      flutterDepth: 0.8,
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
    call: {
      syllables: [
        { from: 420, to: 330, seconds: 0.14, gap: 0.09, vowel: ['a', 'u'] },
        { from: 440, to: 330, seconds: 0.14, gap: 0.09, vowel: ['a', 'u'] },
        { from: 470, to: 310, seconds: 0.2, vowel: ['a', 'u'] },
      ],
      mouth: 0.9,
      rough: 0.4,
    },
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
        { kind: 'whistle', from: 400, to: 390, seconds: 0.22, gap: 0.14 },
        { kind: 'whistle', from: 420, to: 330, seconds: 0.55 },
      ],
      breath: 0.08,
      vibrato: 0.25,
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
      syllables: [{ from: 340, to: 520, via: 700, seconds: 1.2, vowel: ['u', 'u'] }],
      vibrato: 0.7,
      mouth: 1.05,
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
    call: {
      syllables: [
        { from: 230, to: 200, seconds: 0.12, gap: 0.04, vowel: ['m', 'e'] },
        { from: 250, to: 180, seconds: 0.45, vowel: ['e', 'a'] },
      ],
      mouth: 0.9,
      flutter: 48,
      flutterDepth: 0.6,
      breath: 0.2,
    },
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
      syllables: [
        { from: 500, to: 620, seconds: 0.12, gap: 0.04, vowel: ['e', 'a'] },
        { from: 520, to: 660, seconds: 0.12, gap: 0.04, vowel: ['e', 'a'] },
        { from: 480, to: 420, seconds: 0.34, vowel: ['a', 'i'] },
      ],
      mouth: 1.35,
      flutter: 40,
      flutterDepth: 0.8,
      rough: 0.3,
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
      syllables: [
        { from: 150, to: 210, seconds: 0.25, gap: 0.12, vowel: ['m', 'o'] },
        { from: 170, to: 105, seconds: 0.6, vowel: ['a', 'u'] },
      ],
      mouth: 0.75,
      rough: 0.3,
      breath: 0.5,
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
    call: {
      syllables: [
        { from: 620, to: 760, via: 900, seconds: 0.1, gap: 0.06, vowel: ['i', 'e'] },
        { from: 700, to: 820, via: 960, seconds: 0.1, gap: 0.06, vowel: ['i', 'e'] },
        { from: 560, to: 430, seconds: 0.3, vowel: ['e', 'u'] },
      ],
      mouth: 1.4,
      vibrato: 0.6,
    },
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
    call: {
      syllables: [
        { kind: 'click', from: 2400, to: 2400, seconds: 0.04, gap: 0.05 },
        { kind: 'click', from: 2600, to: 2600, seconds: 0.04, gap: 0.12 },
        { kind: 'click', from: 2400, to: 2400, seconds: 0.04, gap: 0.05 },
        { kind: 'click', from: 3200, to: 3200, seconds: 0.04, gap: 0.05 },
        { kind: 'click', from: 2800, to: 2800, seconds: 0.05 },
      ],
    },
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
    call: {
      syllables: [
        { from: 260, to: 310, seconds: 0.3, gap: 0.1, vowel: ['m', 'u'] },
        { from: 300, to: 230, seconds: 0.45, vowel: ['u', 'm'] },
      ],
      mouth: 0.8,
      vibrato: 1.2,
    },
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
    call: {
      syllables: [
        { from: 360, to: 420, seconds: 0.16, gap: 0.06, vowel: ['o', 'm'] },
        { from: 350, to: 300, seconds: 0.3, vowel: ['a', 'm'] },
      ],
      mouth: 1.1,
      flutter: 30,
      flutterDepth: 0.7,
      rough: 0.25,
    },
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
        { kind: 'whistle', from: 1800, to: 4200, seconds: 0.16, gap: 0.03 },
        { kind: 'click', from: 5200, to: 5200, seconds: 0.02, gap: 0.02 },
        { kind: 'click', from: 5200, to: 5200, seconds: 0.02, gap: 0.02 },
        { kind: 'click', from: 5200, to: 5200, seconds: 0.02, gap: 0.04 },
        { kind: 'whistle', from: 2400, to: 2000, via: 5000, seconds: 0.32 },
      ],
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
    call: {
      syllables: [
        { kind: 'bubble', from: 260, to: 620, seconds: 0.12, gap: 0.05 },
        { kind: 'bubble', from: 340, to: 820, seconds: 0.1, gap: 0.04 },
        { kind: 'bubble', from: 220, to: 540, seconds: 0.13, gap: 0.07 },
        { kind: 'bubble', from: 420, to: 1000, seconds: 0.16 },
      ],
    },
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
    call: {
      syllables: [
        { kind: 'air', from: 500, to: 2600, seconds: 0.5, gap: 0.04 },
        { kind: 'bubble', from: 900, to: 180, seconds: 0.3 },
      ],
      flutter: 26,
      flutterDepth: 0.5,
    },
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
    call: {
      syllables: [
        { from: 330, to: 280, seconds: 0.16, gap: 0.07, vowel: ['e', 'a'] },
        { from: 330, to: 270, seconds: 0.16, gap: 0.07, vowel: ['e', 'a'] },
        { from: 310, to: 230, seconds: 0.24, vowel: ['e', 'o'] },
      ],
      mouth: 1.4,
      rough: 0.55,
      breath: 0.2,
    },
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
      syllables: [{ kind: 'whistle', from: 170, to: 240, via: 520, seconds: 1.3 }],
      vibrato: 0.5,
      breath: 0.05,
    },
  },
];

/** Animals who only live in the newer worlds. */
const TRAVELERS: Animal[] = [
  {
    id: 'camel',
    role: 'bass',
    instrument: 'tuba',
    looks: {
      fur: '#d9a35f',
      belly: '#f4d9a8',
      accent: '#a86f3c',
      ears: 'side',
      face: 'long',
      tail: 'thin',
      neck: 0.34,
      head: [0.9, 0.88],
      extras: ['humps'],
    },
    call: {
      syllables: [
        { from: 180, to: 110, via: 230, seconds: 0.45, gap: 0.1, vowel: ['a', 'o'] },
        { from: 150, to: 95, seconds: 0.6, vowel: ['o', 'u'] },
      ],
      rough: 0.8,
      flutter: 16,
      flutterDepth: 0.6,
      mouth: 0.8,
    },
  },
  {
    id: 'meerkat',
    role: 'sparkle',
    instrument: 'kalimba',
    looks: {
      fur: '#c9975f',
      belly: '#f7e2bd',
      accent: '#5a3d2b',
      ears: 'round',
      face: 'dot',
      tail: 'thin',
      head: [0.86, 0.9],
      body: [0.82, 1.12],
      extras: ['mask', 'whiskers'],
    },
    call: {
      syllables: [
        { from: 900, to: 1400, seconds: 0.08, gap: 0.04, vowel: ['i', 'e'] },
        { from: 950, to: 1500, seconds: 0.08, gap: 0.04, vowel: ['i', 'e'] },
        { from: 1300, to: 800, seconds: 0.2, vowel: ['e', 'i'] },
      ],
      mouth: 1.5,
    },
  },
  {
    id: 'gorilla',
    role: 'drums',
    instrument: 'toyKit',
    looks: {
      fur: '#4b4658',
      belly: '#9d93ab',
      accent: '#b8aec4',
      ears: 'side',
      face: 'muzzle',
      tail: 'none',
      head: [1.14, 1.02],
      body: [1.24, 1.02],
    },
    call: {
      syllables: [
        { from: 130, to: 110, seconds: 0.11, gap: 0.05, vowel: ['u', 'o'] },
        { from: 140, to: 115, seconds: 0.11, gap: 0.05, vowel: ['u', 'o'] },
        { from: 190, to: 90, seconds: 0.5, vowel: ['a', 'u'] },
      ],
      mouth: 0.6,
      rough: 0.8,
      breath: 0.2,
    },
  },
  {
    id: 'toucan',
    role: 'lead',
    instrument: 'flute',
    looks: {
      fur: '#2b2b3d',
      belly: '#fff3c4',
      accent: '#e8433f',
      ears: 'none',
      face: 'toucanBeak',
      tail: 'feathers',
      extras: ['wings', 'mask'],
    },
    call: {
      syllables: [
        { from: 620, to: 560, seconds: 0.1, gap: 0.12, vowel: ['o', 'a'] },
        { from: 640, to: 560, seconds: 0.1, gap: 0.12, vowel: ['o', 'a'] },
        { from: 660, to: 540, seconds: 0.14, vowel: ['o', 'a'] },
      ],
      mouth: 1.2,
      rough: 0.6,
      flutter: 55,
      flutterDepth: 0.8,
    },
  },
  {
    id: 'cow',
    role: 'bass',
    instrument: 'euphonium',
    looks: {
      fur: '#fbfaf6',
      belly: '#ffffff',
      accent: '#4a3a44',
      ears: 'side',
      face: 'snout',
      tail: 'thin',
      body: [1.18, 1.02],
      head: [1.06, 0.96],
      extras: ['patches', 'horns'],
    },
    call: {
      syllables: [{ from: 140, to: 120, via: 190, seconds: 1.3, vowel: ['m', 'u'] }],
      mouth: 0.75,
      rough: 0.35,
      vibrato: 0.25,
      breath: 0.1,
    },
  },
  {
    id: 'horse',
    role: 'chords',
    instrument: 'guitar',
    looks: {
      fur: '#b96f3f',
      belly: '#eec79a',
      accent: '#5a3524',
      ears: 'pointed',
      face: 'long',
      tail: 'bushy',
      neck: 0.22,
      extras: ['mohawk'],
    },
    call: {
      syllables: [
        { from: 900, to: 520, via: 1150, seconds: 0.85, vowel: ['i', 'e'] },
        { from: 300, to: 200, seconds: 0.2, vowel: ['o', 'u'] },
      ],
      mouth: 1,
      flutter: 13,
      flutterDepth: 0.75,
      vibrato: 1.6,
      breath: 0.25,
    },
  },
  {
    id: 'alien',
    role: 'lead',
    instrument: 'seaWhistle',
    looks: {
      fur: '#7ee06b',
      belly: '#d8ffc4',
      accent: '#ff7fd0',
      ears: 'none',
      face: 'wide',
      tail: 'none',
      eyes: 'top',
      head: [1.24, 1.06],
      body: [0.82, 0.86],
      extras: ['horns'],
    },
    call: {
      syllables: [
        { kind: 'whistle', from: 500, to: 1600, seconds: 0.14, gap: 0.03 },
        { kind: 'whistle', from: 1900, to: 700, seconds: 0.14, gap: 0.03 },
        { kind: 'whistle', from: 900, to: 2400, seconds: 0.3 },
      ],
      vibrato: 3,
    },
  },
  {
    id: 'robot',
    role: 'drums',
    instrument: 'timpani',
    looks: {
      fur: '#aab6c8',
      belly: '#dfe7f2',
      accent: '#ff5d5d',
      ears: 'round',
      face: 'wide',
      tail: 'none',
      head: [1.08, 0.92],
      extras: ['horns', 'panel'],
    },
    call: {
      syllables: [
        { from: 440, to: 440, seconds: 0.12, gap: 0.05, vowel: ['i', 'i'] },
        { from: 330, to: 330, seconds: 0.12, gap: 0.05, vowel: ['e', 'e'] },
        { from: 660, to: 660, seconds: 0.2, vowel: ['o', 'o'] },
      ],
      flutter: 70,
      flutterDepth: 0.9,
      rough: 0.5,
    },
  },
  {
    id: 'shark',
    role: 'bass',
    instrument: 'doubleBass',
    looks: {
      fur: '#7d93ad',
      belly: '#f2f6fb',
      accent: '#5f7590',
      ears: 'none',
      face: 'wide',
      tail: 'fluke',
      head: [1.12, 0.9],
      body: [1.08, 0.96],
      extras: ['fin', 'flippers', 'tusks'],
    },
    call: {
      syllables: [
        { kind: 'bubble', from: 110, to: 220, seconds: 0.18, gap: 0.06 },
        { from: 100, to: 70, seconds: 0.55, vowel: ['a', 'm'] },
      ],
      mouth: 0.7,
      rough: 0.7,
    },
  },
  {
    id: 'clownfish',
    role: 'lead',
    instrument: 'flute',
    looks: {
      fur: '#ff8a1f',
      belly: '#ffb45c',
      accent: '#ffffff',
      ears: 'none',
      face: 'dot',
      tail: 'fluke',
      head: [1.12, 1.04],
      body: [0.78, 0.6],
      extras: ['stripes', 'fin', 'flippers'],
    },
    call: {
      syllables: [
        { kind: 'bubble', from: 700, to: 1500, seconds: 0.08, gap: 0.03 },
        { kind: 'bubble', from: 900, to: 1900, seconds: 0.08, gap: 0.03 },
        { from: 700, to: 900, seconds: 0.22, vowel: ['o', 'i'] },
      ],
      mouth: 1.6,
    },
  },
  {
    id: 'trex',
    role: 'drums',
    instrument: 'timpani',
    looks: {
      fur: '#4fae63',
      belly: '#e9f0a8',
      accent: '#f29b38',
      ears: 'none',
      face: 'wide',
      tail: 'thin',
      head: [1.22, 1.02],
      extras: ['plates', 'tusks'],
    },
    call: {
      syllables: [{ from: 95, to: 60, via: 160, seconds: 1.1, vowel: ['e', 'o'] }],
      mouth: 0.6,
      rough: 1,
      breath: 0.7,
      flutter: 34,
      flutterDepth: 0.7,
    },
  },
  {
    id: 'triceratops',
    role: 'bass',
    instrument: 'tuba',
    looks: {
      fur: '#8f7ad6',
      belly: '#d8ccf7',
      accent: '#ffd75e',
      ears: 'none',
      face: 'snout',
      tail: 'thin',
      body: [1.18, 1],
      extras: ['frill'],
    },
    call: {
      syllables: [
        { kind: 'air', from: 500, to: 250, seconds: 0.2, gap: 0.05, level: 0.6 },
        { from: 160, to: 260, via: 290, seconds: 0.75, vowel: ['o', 'a'] },
      ],
      mouth: 0.8,
      rough: 0.6,
      vibrato: 0.6,
    },
  },
];

/** Everyone, once each. */
export const ALL_ANIMALS: readonly Animal[] = [
  ...MEADOW,
  ...SAVANNA,
  ...SNOW,
  ...BEACH,
  ...TRAVELERS,
];

/** The newer worlds mix their own animals with friends from elsewhere. */
function band(ids: string): Animal[] {
  return ids.split(' ').map((id) => {
    const animal = ALL_ANIMALS.find((item) => item.id === id);
    if (!animal) throw new Error(`No animal is called ${id}`);
    return animal;
  });
}

export const ROSTERS = {
  meadow: MEADOW,
  savanna: SAVANNA,
  snow: SNOW,
  beach: BEACH,
  desert: band('camel lion fox zebra parrot meerkat owl rabbit'),
  jungle: band('gorilla toucan monkey frog parrot elephant zebra tiger'),
  farm: band('cow horse pig sheep duck rabbit bear robin'),
  space: band('robot alien penguin octopus whale owl cat monkey'),
  ocean: band('shark clownfish crab octopus dolphin pufferfish turtle whale'),
  dino: band('trex triceratops reindeer parrot frog rabbit fox monkey'),
} as const;

/**
 * Who waits at the five stations of each world: drums, chords, bass, melody and
 * sparkle, so the band grows by one part at every stop.
 */
export const CREWS: Record<keyof typeof ROSTERS, readonly string[]> = {
  meadow: ['bear', 'sheep', 'frog', 'robin', 'rabbit'],
  savanna: ['lion', 'zebra', 'elephant', 'giraffe', 'monkey'],
  snow: ['walrus', 'reindeer', 'polarbear', 'owl', 'penguin'],
  beach: ['crab', 'octopus', 'turtle', 'flamingo', 'pufferfish'],
  desert: ['lion', 'zebra', 'camel', 'parrot', 'meerkat'],
  jungle: ['gorilla', 'zebra', 'elephant', 'toucan', 'monkey'],
  farm: ['bear', 'horse', 'cow', 'duck', 'rabbit'],
  space: ['robot', 'octopus', 'whale', 'alien', 'penguin'],
  ocean: ['crab', 'octopus', 'whale', 'clownfish', 'pufferfish'],
  dino: ['trex', 'reindeer', 'triceratops', 'parrot', 'rabbit'],
};
