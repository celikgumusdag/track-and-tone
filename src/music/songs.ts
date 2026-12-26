import { parseLine } from './notation';
import type { Melody, Song } from './types';

const melody = (call: string, response: string): Melody => ({
  call: parseLine(call),
  response: parseLine(response),
});

/** A skipping walk through the grass. */
const meadow: Song = {
  id: 'meadow',
  bpm: 100,
  stepsPerBar: 16,
  root: 60,
  swing: 0.16,
  progression: [1, 6, 4, 5],
  drums: [
    { low: 'x.......x.......', mid: '....x.......x...', high: 'x.o.x.o.x.o.x.oo' },
    { low: 'x.....o.x.......', mid: '....x.......x..o', high: '..x...x...x...x.' },
    { low: 'x.......x..x....', mid: '....x..o....x...', high: 'x.ooo.o.x.ooo.o.' },
  ],
  drumFill: { low: 'x.......x.......', mid: '....x...x.x.xxxx', high: 'x.o.x.o.........' },
  bass: ['1 . 3 . 4 . 3 .', '1 - . 1 3 - 4 3', '1 . 1 3 . 3 4 2'].map(parseLine),
  chords: ['. . 1 . . . 1 .', '1 . . 1 . . 1 .', '. 1 . 1 . 1 1 .'].map(parseLine),
  sparkle: ['1 2 3 4 3 2 3 2', '4 . 3 . 2 3 4 .', '1,2 3 . 4 . 3 2 .'].map(parseLine),
  melodies: [
    melody('5 3 5 3 5 6 5 - | 3 5 8 - 6 5 3 -', '4 4 6 6 8 6 4 - | 5 6 5 3 2 - - -'),
    melody('1 2 3 5 - 3 5 - | 6 - 5 3 1 - . .', '6 5 4 6 - 5 4 - | 2 3 5 7 5 - . .'),
    melody('8 - 5 3 . 5 8 - | 8 - 6 5 . 3 6 -', '8 - 6 4 . 6 8 - | 9 8 7 5 2 - . .'),
    melody('3 . 3 4,5 - 3 1 . | 3 . 3 5,6 - 5 3 .', '4 . 4 5,6 - 8 6 . | 5 4 3 2 5 - . .'),
  ],
};

/** Bouncy and off the beat. */
const savanna: Song = {
  id: 'savanna',
  bpm: 108,
  stepsPerBar: 16,
  root: 65,
  swing: 0,
  progression: [1, 4, 5, 4],
  drums: [
    { low: 'x..x..x...x.x...', mid: '...o....x..o....', high: 'x.x.x.x.x.x.x.x.' },
    { low: 'x.....x...x.....', mid: '....x..x....x.x.', high: 'x..x..x...x.x...' },
    { low: 'x..x....x..x....', mid: '..o.x.o...o.x.o.', high: 'o.x.o.x.o.x.o.x.' },
  ],
  drumFill: { low: 'x..x..x.x.x.x.x.', mid: '..x..x.x.x.x.xxx', high: 'x.x.x.x.........' },
  bass: ['1 . . 1 3 . 4 .', '1 . 4 . . 3 1 .', '1 1 . 3 . 4 3 .'].map(parseLine),
  chords: ['. 1 . 1 1 . 1 .', '1 . 1 . . 1 . 1', '. 1 1 . . 1 1 .'].map(parseLine),
  sparkle: ['4 3 . 4 3 . 4 5', '1,3 4 . 3 1,3 4 . 5', '5 . 4 3 . 4 . 3'].map(parseLine),
  melodies: [
    melody('5 5 . 6 5 3 . 1 | 6 6 . 8 6 4 . .', '9 9 . 8 7 5 . 5 | 6 . 4 . 6 5 4 .'),
    melody('1 . 3 . 5 . 3 5 | 6 - - 5 4 . . .', '5 . 7 . 9 . 7 9 | 8 - - 6 4 . . .'),
    melody('8 . 8 7 8 . 5 . | 8 . 8 9 8 . 6 .', '7 . 7 8 9 . 5 . | 6 5 4 5 6 . . .'),
    melody('3 5 3 . 5 6 5 . | 4 6 4 . 6 8 6 .', '5 7 5 . 7 9 7 . | 8 . 6 . 4 - . .'),
  ],
};

/** A slow waltz on the ice. */
const snow: Song = {
  id: 'snow',
  bpm: 112,
  stepsPerBar: 12,
  root: 62,
  swing: 0,
  progression: [1, 3, 4, 5],
  drums: [
    { low: 'x...........', mid: '....o...o...', high: 'x...x...x...' },
    { low: 'x.........o.', mid: '....x...o...', high: 'x.o.x.o.x.o.' },
  ],
  drumFill: { low: 'x...x...x...', mid: '..o...o.xxxx', high: 'x...x.......' },
  bass: ['1 - . 3 . .', '1 - 3 - 4 -', '1 - . . 0 -'].map(parseLine),
  chords: ['. . 1 . 1 .', '1 - - . 1 .', '. . 1 - - -'].map(parseLine),
  sparkle: ['1 2 3 4 3 2', '4 . 5 . 4 .', '1 3 4 5 4 3'].map(parseLine),
  melodies: [
    melody('5 - - - 3 - | 7 - 5 - 3 -', '6 - 8 - 6 - | 5 - - - . .'),
    melody('3 4 5 - 8 - | 7 - 5 - - -', '8 7 6 - 4 - | 5 6 7 - 9 -'),
    melody('1 3 5 3 5 8 | 3 5 7 5 7 10', '4 6 8 6 8 11 | 9 - 7 - 5 -'),
    melody('8 - 5 - 5 - | 7 - 5 3 5 -', '6 - 4 - 6 8 | 9 - - 8 7 5'),
  ],
};

/** Sunny island steps. */
const beach: Song = {
  id: 'beach',
  bpm: 96,
  stepsPerBar: 16,
  root: 67,
  swing: 0.08,
  progression: [1, 4, 5, 1],
  drums: [
    { low: 'x.....x.x.....x.', mid: '...x..x....x..x.', high: 'x.o.x.o.x.o.x.o.' },
    { low: 'x.......x.......', mid: '..x..x....x.x...', high: '..x...x...x...x.' },
    { low: 'x..x..x.x..x..x.', mid: '....x.......x.o.', high: 'xooxooxoxooxooxo' },
  ],
  drumFill: { low: 'x.....x.x.......', mid: '...x..x.x.xxx.xx', high: 'x.o.x.o.x.......' },
  bass: ['1 . . 3 4 . 3 .', '. 1 1 . 3 . 4 3', '1 - . 2 3 - . 1'].map(parseLine),
  chords: ['. 1 . 1 . 1 . 1', '. 1 . 1,1 . 1 . 1', '. . 1 1 . . 1 1'].map(parseLine),
  sparkle: ['3 . 4 . 5 4 . 3', '4,5 4 3 . 4,5 4 3 .', '1 3 . 4 . 5 . 4'].map(parseLine),
  melodies: [
    melody('3 . 3 5 . 5 3 . | 4 . 4 6 . 6 4 .', '2 . 2 5 . 7 5 . | 3 . 5 . 1 - . .'),
    melody('5 6 5 3 . 5 . 8 | 6 8 6 4 . 1 . .', '7 5 7 9 . 7 . 5 | 8 - 5 - 3 - 1 -'),
    melody('8 - - 5 6 5 3 - | 8 - - 6 8 6 4 -', '9 - - 7 9 7 5 - | 8 5 3 5 8 - - -'),
    melody('1,2 3 . 5 . 3 5 . | 4,5 6 . 8 . 6 4 .', '7,6 5 . 7 . 9 7 . | 5 . 3 . 1 - . .'),
  ],
};

/** A swaying caravan. */
const desert: Song = {
  id: 'desert',
  bpm: 88,
  stepsPerBar: 16,
  root: 62,
  swing: 0,
  progression: [3, 4, 3, 6],
  drums: [
    { low: 'x.....x.x.......', mid: '....o..x....o.x.', high: 'x..ox...x..ox...' },
    { low: 'x..x....x.x.....', mid: '......x.....x..o', high: 'x.x.ooo.x.x.ooo.' },
  ],
  drumFill: { low: 'x..x..x.x.......', mid: '....x.x...x.xxxx', high: 'x.o.x.o.........' },
  bass: ['1 - - . 1 . 3 .', '1 . . 1 - - 3 4', '1 - 3 - 1 - 0 -'].map(parseLine),
  chords: ['1 . . . 1 . . .', '. . 1 . . 1 . .', '1 . 1 . . . 1 -'].map(parseLine),
  sparkle: ['1 - 2 - 3 - 2 -', '1 2 3 . 2 1 . .', '3 . 4 3 2 . 1 .'].map(parseLine),
  melodies: [
    melody('3 4 3 - 5 4 3 - | 2 3 4 3 3 - - .', '6 - 5 4 3 4 5 - | 4 3 2 4 3 - - .'),
    melody('7 - 8 7 5 - 4 5 | 3 - - 4 3 - . .', '5 6 7 - 8 7 6 5 | 4 - 5 4 3 - - .'),
    melody('3 . 6 . 5 4 3 4 | 5 - 4 3 2 - 3 -', '8 - - 7 6 - 5 - | 4 5 4 3 3 - - .'),
  ],
};

/** Drums under the leaves. */
const jungle: Song = {
  id: 'jungle',
  bpm: 116,
  stepsPerBar: 16,
  root: 57,
  swing: 0.06,
  progression: [1, 5, 4, 5],
  drums: [
    { low: 'x..x..x.x..x..x.', mid: '..x...x...x...xx', high: 'xx.xxx.xxx.xxx.x' },
    { low: 'x...x..xx...x...', mid: '...x..x....x..x.', high: 'o.x.o.xxo.x.o.xx' },
  ],
  drumFill: { low: 'x.x.x.x.x.x.x.x.', mid: '...x...x.x.xxxxx', high: 'x...x...x.......' },
  bass: ['1 . 1 . 3 . 4 3', '1 . . 4 . . 3 .', '1 3 . 1 . 4 . 3'].map(parseLine),
  chords: ['. 1 . . 1 . 1 .', '1 . . 1 . . . 1', '. . 1 . 1 . 1 .'].map(parseLine),
  sparkle: ['1 3 1 4 1 3 1 4', '4 3 2 . 4 3 2 .', '1 . 3 4 . 3 . 1'].map(parseLine),
  melodies: [
    melody('1 . 1 3 5 . 3 . | 6 . 5 3 5 - . .', '5 . 5 6 8 . 6 . | 5 3 2 3 1 - . .'),
    melody('8 8 . 5 8 8 . 5 | 9 9 . 6 8 - . .', '6 6 . 4 6 6 . 4 | 5 5 . 3 5 - . .'),
    melody('3 5 6 . 3 5 6 . | 8 6 5 3 5 - . .', '2 4 5 . 2 4 5 . | 6 5 4 2 1 - . .'),
  ],
};

/** A barn dance. */
const farm: Song = {
  id: 'farm',
  bpm: 120,
  stepsPerBar: 16,
  root: 55,
  swing: 0.2,
  progression: [1, 4, 1, 5],
  drums: [
    { low: 'x.......x.......', mid: '....x.......x...', high: 'x.x.x.x.x.x.x.x.' },
    { low: 'x.......x.....x.', mid: '....x..o....x..o', high: 'x.oox.oox.oox.oo' },
  ],
  drumFill: { low: 'x...x...x...x...', mid: '..x...x...x.xxxx', high: 'x.x.x.x.........' },
  bass: ['1 . 0 . 1 . 0 .', '1 . 3 . 0 . 3 .', '1 . 2 . 3 . 0 .'].map(parseLine),
  chords: ['. 1 . 1 . 1 . 1', '. . 1 . . . 1 .', '. 1 . 1,1 . 1 . 1'].map(parseLine),
  sparkle: ['1 2 3 2 1 2 3 2', '4 3 2 3 4 3 2 3', '1 . 2 . 3 . 4 .'].map(parseLine),
  melodies: [
    melody('1 3 5 5 6 5 3 1 | 2 2 4 4 5 - . .', '5 5 6 6 8 6 5 3 | 2 3 2 1 1 - . .'),
    melody('8 - 8 6 5 - 3 - | 4 4 5 6 5 - . .', '6 - 6 4 3 - 5 - | 2 3 4 2 1 - . .'),
    melody('3,4 5 . 5 3,4 5 . 5 | 6 5 4 3 2 - . .', '2,3 4 . 4 2,3 4 . 4 | 5 4 3 2 1 - . .'),
  ],
};

/** Floating between the stars. */
const space: Song = {
  id: 'space',
  bpm: 80,
  stepsPerBar: 16,
  root: 64,
  swing: 0,
  progression: [1, 3, 6, 4],
  drums: [
    { low: 'x...............', mid: '........o.......', high: '..o...o...o...o.' },
    { low: 'x.........x.....', mid: '....o.......o...', high: 'o...o...o...o...' },
  ],
  drumFill: { low: 'x.......x.......', mid: '....o...o.o.oooo', high: 'o.o.o.o.........' },
  bass: ['1 - - - - - - -', '1 - - - 3 - - -', '1 - - - 0 - - -'].map(parseLine),
  chords: ['1 - - - - - - .', '. . 1 - - - - .', '1 - - . 1 - - .'].map(parseLine),
  sparkle: ['1 . 2 . 3 . 4 .', '4 . 3 . 2 . 1 .', '1 3 4 3 1 3 4 3'].map(parseLine),
  melodies: [
    melody('5 - - 8 - - 9 - | 10 - - - 8 - - .', '9 - - 7 - - 6 - | 5 - - - - - - .'),
    melody('1 - 5 - 8 - 12 - | 10 - - - 9 - - .', '11 - 9 - 8 - 6 - | 5 - - - - - . .'),
    melody('8 9 8 - 5 - - . | 10 11 10 - 7 - - .', '9 8 6 - 4 - - . | 5 - - - 8 - - .'),
  ],
};

/** Slow waves under water. */
const ocean: Song = {
  id: 'ocean',
  bpm: 92,
  stepsPerBar: 12,
  root: 65,
  swing: 0,
  progression: [1, 6, 2, 5],
  drums: [
    { low: 'x.....x.....', mid: '....o.....o.', high: '..o.o...o.o.' },
    { low: 'x.........x.', mid: '......o.....', high: 'o.o.o.o.o.o.' },
  ],
  drumFill: { low: 'x.....x.....', mid: '..o...o.oooo', high: 'o...o.......' },
  bass: ['1 - - 3 - -', '1 - 3 - 4 -', '1 - - - 0 -'].map(parseLine),
  chords: ['. . 1 - . .', '1 - - 1 - -', '. 1 . . 1 .'].map(parseLine),
  sparkle: ['1 2 3 4 3 2', '1 3 4 3 4 3', '4 - 3 - 2 -'].map(parseLine),
  melodies: [
    melody('3 - 5 8 - - | 6 - 5 3 - -', '4 - 6 9 - - | 7 - 6 5 - -'),
    melody('8 7 8 5 - - | 9 8 9 6 - -', '7 6 7 4 - - | 5 - - 8 - -'),
    melody('1 3 5 8 5 3 | 2 4 6 9 - -', '5 7 9 7 5 4 | 3 - 5 - 1 -'),
  ],
};

/** Big friendly stomps. */
const dino: Song = {
  id: 'dino',
  bpm: 96,
  stepsPerBar: 16,
  root: 53,
  swing: 0.1,
  progression: [1, 7, 4, 1],
  drums: [
    { low: 'x...x...x...x...', mid: '......x.......x.', high: '..x...x...x...x.' },
    { low: 'x.x.....x.x.....', mid: '....x.......x.x.', high: 'x...x...x...x...' },
  ],
  drumFill: { low: 'x.x.x.x.x.x.x.x.', mid: '....x.x...x.xxxx', high: 'x...x...........' },
  bass: ['1 . 1 . 1 . 3 .', '1 - . 1 - . 3 4', '1 . 0 . 1 . 3 .'].map(parseLine),
  chords: ['1 . . . 1 . . .', '. . 1 . . . 1 .', '1 . 1 . . . . .'].map(parseLine),
  sparkle: ['1 . 3 . 4 . 3 .', '1 2 3 . . . 4 .', '4 3 1 . 4 3 1 .'].map(parseLine),
  melodies: [
    melody('1 - 1 - 3 - 5 - | 4 - 3 - 1 - . .', '5 - 5 - 6 - 8 - | 7 - 5 - 4 - . .'),
    melody('8 . 5 . 8 . 5 . | 9 - 7 - 5 - . .', '6 . 4 . 6 . 4 . | 5 - 3 - 1 - . .'),
    melody('3 3 . 1 3 3 . 5 | 6 - 5 4 3 - . .', '2 2 . 0 2 2 . 4 | 5 - 4 2 1 - . .'),
  ],
};

export const SONGS = {
  meadow,
  savanna,
  snow,
  beach,
  desert,
  jungle,
  farm,
  space,
  ocean,
  dino,
} as const;

export type SongId = keyof typeof SONGS;
