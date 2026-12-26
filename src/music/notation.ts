import type { GridNote } from './types';

/** Sixteenth notes covered by one token. */
const TOKEN_STEPS = 2;

/**
 * Reads a line such as `"5 - 3 . | 1,2 3 5 -"`.
 *
 * Every token is an eighth note: a number plays that degree, `-` holds the
 * previous note, `.` rests, and `a,b` squeezes two sixteenths into the slot.
 * Bar lines are only there for the reader.
 */
export function parseLine(line: string): GridNote[] {
  const notes: GridNote[] = [];
  let at = 0;
  let held: GridNote | null = null;

  const play = (token: string, start: number, length: number): GridNote | null => {
    if (token === '.') return null;
    const degree = Number(token);
    if (!Number.isInteger(degree)) throw new Error(`Unknown token "${token}" in "${line}"`);
    const note = { at: start, length, degree };
    notes.push(note);
    return note;
  };

  for (const token of line.split(/\s+/).filter((part) => part !== '' && part !== '|')) {
    if (token === '-') {
      if (held) held.length += TOKEN_STEPS;
    } else if (token.includes(',')) {
      const [first = '.', second = '.'] = token.split(',');
      play(first, at, TOKEN_STEPS / 2);
      held = play(second, at + TOKEN_STEPS / 2, TOKEN_STEPS / 2);
    } else {
      held = play(token, at, TOKEN_STEPS);
    }
    at += TOKEN_STEPS;
  }
  return notes;
}

/** Length of a line in sixteenth notes. */
export function lineLength(line: string): number {
  return line.split(/\s+/).filter((part) => part !== '' && part !== '|').length * TOKEN_STEPS;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

/** Semitones above the key note for a scale degree. Degrees may go below 1 or above 7. */
export function degreeToSemitones(degree: number): number {
  const index = degree - 1;
  const octave = Math.floor(index / 7);
  return octave * 12 + (MAJOR[index - octave * 7] ?? 0);
}

/** Scale degree of a chord tone: 1 root, 2 third, 3 fifth, 4 octave, 5 the third above, 0 the fifth below. */
export function chordToneToDegree(chord: number, tone: number): number {
  const index = tone - 1;
  const octave = Math.floor(index / 3);
  return chord + octave * 7 + (index - octave * 3) * 2;
}
