import { describe, expect, it } from 'vitest';
import { call, SAMPLE_RATE } from '../../src/audio/dsp/synth';
import { INSTRUMENTS } from '../../src/audio/instruments';
import { stepOffset } from '../../src/audio/Sequencer';
import { Conductor, type Cue, type Player } from '../../src/music/Conductor';
import { degreeToSemitones, parseLine } from '../../src/music/notation';
import { SONGS } from '../../src/music/songs';
import { ALL_ANIMALS, ROSTERS } from '../../src/world/animals';

const songs = Object.values(SONGS);

const perform = (conductor: Conductor, steps: number, players: Player[], from = 0): Cue[] =>
  Array.from({ length: steps }, (_, i) => conductor.cuesAt(from + i, players)).flat();

describe('notation', () => {
  it('reads notes, rests, ties and sixteenths', () => {
    expect(parseLine('5 - . | 1,2')).toEqual([
      { at: 0, length: 4, degree: 5 },
      { at: 6, length: 1, degree: 1 },
      { at: 7, length: 1, degree: 2 },
    ]);
  });

  it('rejects typing mistakes', () => {
    expect(() => parseLine('5 x 3')).toThrow('Unknown token');
  });

  it('knows the major scale in every octave', () => {
    expect([1, 3, 5, 7, 8, 10, 0].map(degreeToSemitones)).toEqual([0, 4, 7, 11, 12, 16, -1]);
  });
});

describe('songs', () => {
  it.each(songs)('$id: every pattern fits its bars', ({ stepsPerBar, ...song }) => {
    const end = (line: { at: number; length: number }[]) =>
      Math.max(...line.map((note) => note.at + note.length));
    for (const { call, response } of song.melodies) {
      expect(end(call)).toBeLessThanOrEqual(stepsPerBar * 2);
      expect(end(response)).toBeLessThanOrEqual(stepsPerBar * 2);
      expect(end(call)).toBeGreaterThan(stepsPerBar);
    }
    for (const line of [...song.bass, ...song.chords, ...song.sparkle]) {
      expect(end(line)).toBeLessThanOrEqual(stepsPerBar);
    }
    for (const { low, mid, high } of [...song.drums, song.drumFill]) {
      expect([low.length, mid.length, high.length]).toEqual([
        stepsPerBar,
        stepsPerBar,
        stepsPerBar,
      ]);
    }
  });

  it.each(songs)('$id: does not repeat itself within a minute', (song) => {
    const players = ROSTERS[song.id as keyof typeof ROSTERS].slice();
    const conductor = new Conductor(song);
    const phrase = song.stepsPerBar * 4;
    const phrases = Array.from({ length: 6 }, (_, i) =>
      JSON.stringify(perform(conductor, phrase, players, i * phrase)),
    );
    expect(new Set(phrases).size).toBe(6);
  });
});

describe('Conductor', () => {
  const lead = (id: string): Player => ({ id, role: 'lead' });
  const { meadow } = SONGS;
  const half = meadow.stepsPerBar * 2;
  const soloists = (cues: Cue[]) =>
    new Set(cues.flatMap((c) => (c.kind === 'pitched' && c.solo ? c.playerId : [])));

  it('is silent without players', () => {
    expect(perform(new Conductor(meadow), 256, [])).toEqual([]);
  });

  it('lets two leads call and respond', () => {
    const conductor = new Conductor(meadow);
    const players = [lead('fox'), lead('robin')];
    expect([...soloists(perform(conductor, half, players))]).toEqual(['fox']);
    expect([...soloists(perform(conductor, half, players, half))]).toEqual(['robin']);
  });

  it('gives a newcomer the next tune', () => {
    const conductor = new Conductor(meadow);
    conductor.welcome('robin', 3);
    expect([...soloists(perform(conductor, half * 2, [lead('fox'), lead('robin')]))]).toEqual([
      'robin',
    ]);
  });

  it('lets everyone on board be heard in every song', () => {
    for (const song of songs) {
      const players = ALL_ANIMALS.slice(0, 5);
      const heard = new Set(
        perform(new Conductor(song), song.stepsPerBar * 4, [...players]).map((c) => c.playerId),
      );
      expect(heard.size, song.id).toBe(players.length);
    }
  });
});

describe('Sequencer timing', () => {
  it('moves only the off-beats with swing', () => {
    const tempo = { bpm: 120, swing: 0.2 };
    expect(stepOffset(4, tempo)).toBeCloseTo(0.5);
    expect(stepOffset(2, tempo)).toBeCloseTo(0.25 + 0.05);
    const times = Array.from({ length: 32 }, (_, step) => stepOffset(step, tempo));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});

describe('instruments', () => {
  const pitched = Object.entries(INSTRUMENTS).filter(
    ([, instrument]) => instrument.kind === 'pitched',
  );

  /** Finds the pitch near an expected frequency by comparing the sound with itself. */
  const measure = (sound: Float32Array, expected: number): number => {
    const start = 4000;
    const likeness = (lag: number): number => {
      let sum = 0;
      for (let i = start; i < start + 6000; i++) sum += (sound[i] ?? 0) * (sound[i + lag] ?? 0);
      return sum;
    };
    const period = SAMPLE_RATE / expected;
    let best = Math.floor(period * 0.95);
    for (let lag = best; lag <= Math.ceil(period * 1.05); lag++) {
      if (likeness(lag) > likeness(best)) best = lag;
    }
    const [before, peak, after] = [likeness(best - 1), likeness(best), likeness(best + 1)];
    return SAMPLE_RATE / (best + (before - after) / (2 * (before - 2 * peak + after)));
  };

  it.each(pitched)('%s is in tune', (_, instrument) => {
    if (instrument.kind !== 'pitched') return;
    const expected = 261.63 * 2 ** instrument.octave;
    const cents = 1200 * Math.log2(measure(instrument.render(expected), expected) / expected);
    expect(Math.abs(cents)).toBeLessThan(12);
  });

  it('never clips and never sends broken samples', () => {
    for (const [id, instrument] of Object.entries(INSTRUMENTS)) {
      const sounds =
        instrument.kind === 'pitched'
          ? [65, 262, 1046].map((frequency) => instrument.render(frequency))
          : Object.values(instrument.lanes).map((render) => render());
      for (const sound of sounds) {
        const peak = sound.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
        expect(peak, id).toBeGreaterThan(0.5);
        expect(peak, id).toBeLessThanOrEqual(0.91);
      }
    }
  });
});

describe('animal voices', () => {
  it('are all different, short and clearly audible', () => {
    const heard = new Set<string>();
    for (const animal of ALL_ANIMALS) {
      const sound = call(animal.call);
      expect(sound.every(Number.isFinite), animal.id).toBe(true);
      expect(Math.max(...sound.map(Math.abs)), animal.id).toBeGreaterThan(0.8);
      expect(sound.length / SAMPLE_RATE, animal.id).toBeLessThan(1.7);
      heard.add(JSON.stringify(animal.call));
    }
    expect(heard.size).toBe(ALL_ANIMALS.length);
  });
});
