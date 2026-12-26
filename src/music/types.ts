/** What an animal does in the orchestra. The song decides the notes, the animal decides the sound. */
export type Role = 'drums' | 'bass' | 'chords' | 'lead' | 'sparkle';

export type DrumLane = 'low' | 'mid' | 'high';

/** One pitched note on the song's sixteenth-note grid. */
export interface GridNote {
  /** Position inside the pattern, in sixteenth notes. */
  at: number;
  /** Length in sixteenth notes. */
  length: number;
  /** Scale degree (1 is the key note, 8 the octave above) or chord tone, depending on the part. */
  degree: number;
}

export interface DrumPattern {
  low: string;
  mid: string;
  high: string;
}

export interface Melody {
  /** Two bars that ask. */
  call: GridNote[];
  /** Two bars that answer. */
  response: GridNote[];
}

export interface Song {
  id: string;
  bpm: number;
  /** Sixteenth notes per bar: 16 for 4/4, 12 for a waltz. */
  stepsPerBar: number;
  /** MIDI note of scale degree 1. */
  root: number;
  /** How late every second eighth note lands, as a fraction of an eighth. */
  swing: number;
  /** One chord (as a scale degree) for each of the four bars in a phrase. */
  progression: readonly [number, number, number, number];
  drums: DrumPattern[];
  drumFill: DrumPattern;
  /** One-bar patterns in chord tones: 1 root, 2 third, 3 fifth, 4 octave, 0 the fifth below. */
  bass: GridNote[][];
  /** One-bar rhythms; every hit plays the whole chord. */
  chords: GridNote[][];
  /** One-bar arpeggios in chord tones. */
  sparkle: GridNote[][];
  melodies: Melody[];
}
