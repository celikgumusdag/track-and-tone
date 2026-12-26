import { chordToneToDegree, degreeToSemitones } from './notation';
import type { DrumLane, DrumPattern, GridNote, Role, Song } from './types';

export interface Player {
  id: string;
  role: Role;
}

export interface PitchedCue {
  kind: 'pitched';
  playerId: string;
  midi: number;
  /** Length in sixteenth notes. */
  length: number;
  velocity: number;
  /** True when this player has the tune, so the scene can put it in the spotlight. */
  solo: boolean;
}

export interface DrumCue {
  kind: 'drum';
  playerId: string;
  lane: DrumLane;
  velocity: number;
}

export type Cue = PitchedCue | DrumCue;

const BARS_PER_PHRASE = 4;
const LANES: readonly DrumLane[] = ['low', 'mid', 'high'];
/** The whole band moves up and back down every few phrases, so long rides keep their lift. */
const KEY_LIFT = [0, 0, 2, 0, 5, 0] as const;
const PHRASES_PER_KEY = 3;
const MUSIC_BOX_TONES = [1, 3, 4, 3, 5, 4, 3] as const;

const pick = <T>(list: readonly T[], index: number): T => {
  const item = list[index % list.length];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

/**
 * Turns "who is on the train" into notes.
 *
 * Players who share a role take turns every two bars, which gives call and
 * response between two leads and drum battles between two drummers. Patterns
 * change with every phrase. A player who just got on goes first, so a child
 * always hears the animal it tapped.
 */
export class Conductor {
  private newcomer: { id: string; untilHalfPhrase: number } | null = null;

  constructor(private song: Song) {}

  setSong(song: Song): void {
    this.song = song;
    this.newcomer = null;
  }

  /** Gives a player the next turn: the rest of this half phrase and all of the following one. */
  welcome(playerId: string, step: number): void {
    this.newcomer = { id: playerId, untilHalfPhrase: this.halfPhrase(step) + 1 };
  }

  cuesAt(step: number, players: readonly Player[]): Cue[] {
    const { song } = this;
    const stepInBar = step % song.stepsPerBar;
    const bar = Math.floor(step / song.stepsPerBar);
    const barInPhrase = bar % BARS_PER_PHRASE;
    const phrase = Math.floor(bar / BARS_PER_PHRASE);
    const { chord, key } = this.harmonyAt(step);
    const cues: Cue[] = [];

    const chordNote = (playerId: string, note: GridNote, tone: number, velocity: number): void => {
      cues.push({
        kind: 'pitched',
        playerId,
        midi: key + degreeToSemitones(chordToneToDegree(chord, tone)),
        length: note.length,
        velocity,
        solo: false,
      });
    };

    for (const { active, resting } of this.turns(players, 'drums', step)) {
      const last = barInPhrase === BARS_PER_PHRASE - 1;
      const pattern = last ? song.drumFill : pick(song.drums, phrase);
      cues.push(...drumCues(active, pattern, stepInBar, 1));
      for (const id of resting) {
        cues.push(...drumCues(id, { low: '', mid: '', high: pattern.high }, stepInBar, 0.55));
      }
    }

    for (const { active, resting } of this.turns(players, 'bass', step)) {
      for (const note of startingAt(
        pick(song.bass, bar % 2 === 0 ? phrase : phrase + 1),
        stepInBar,
      )) {
        chordNote(active, note, note.degree, 0.95);
      }
      if (stepInBar === 0) {
        for (const id of resting) chordNote(id, { at: 0, length: 6, degree: 1 }, 1, 0.5);
      }
    }

    for (const { active, resting } of this.turns(players, 'chords', step)) {
      const hits = startingAt(pick(song.chords, phrase), stepInBar);
      for (const note of hits) {
        for (const tone of [1, 2, 3]) chordNote(active, note, tone, 0.6);
      }
      for (const note of hits) {
        for (const id of resting) chordNote(id, note, 3, 0.4);
      }
    }

    for (const { active, resting } of this.turns(players, 'sparkle', step)) {
      const line = pick(song.sparkle, phrase + (bar % 2));
      for (const note of startingAt(line, stepInBar)) chordNote(active, note, note.degree, 0.7);
      if (stepInBar === 0) {
        for (const id of resting) chordNote(id, { at: 0, length: 4, degree: 4 }, 4, 0.5);
      }
    }

    for (const { active, resting } of this.turns(players, 'lead', step)) {
      const tune = pick(song.melodies, phrase);
      const line = barInPhrase < 2 ? tune.call : tune.response;
      const stepInHalf = (bar % 2) * song.stepsPerBar + stepInBar;
      for (const note of startingAt(line, stepInHalf)) {
        cues.push({
          kind: 'pitched',
          playerId: active,
          midi: key + degreeToSemitones(note.degree),
          length: note.length,
          velocity: note.at % song.stepsPerBar === 0 ? 1 : 0.85,
          solo: true,
        });
      }
      // The others hum along with long notes from the chord.
      if (stepInBar === 0) {
        resting.forEach((id, index) => {
          chordNote(id, { at: 0, length: song.stepsPerBar - 2, degree: 0 }, 2 + (index % 2), 0.32);
        });
      }
    }

    return cues;
  }

  /** A soft music box that carries the song while hardly anyone is on board. */
  musicBoxAt(step: number): number | null {
    if (step % 4 !== 0) return null;
    const { chord, key } = this.harmonyAt(step);
    return key + degreeToSemitones(chordToneToDegree(chord, pick(MUSIC_BOX_TONES, step / 4)));
  }

  /** The chord, as a scale degree, and the MIDI note of the key at a step. */
  private harmonyAt(step: number): { chord: number; key: number } {
    const { progression, root, stepsPerBar } = this.song;
    const bar = Math.floor(step / stepsPerBar);
    const lift = Math.floor(bar / BARS_PER_PHRASE / PHRASES_PER_KEY);
    return { chord: pick(progression, bar), key: root + pick(KEY_LIFT, lift) };
  }

  private halfPhrase(step: number): number {
    return Math.floor(step / (this.song.stepsPerBar * 2));
  }

  /** Zero or one entry: who plays this part now, and who with the same role waits. */
  private turns(
    players: readonly Player[],
    role: Role,
    step: number,
  ): { active: string; resting: string[] }[] {
    const ids = players.filter((player) => player.role === role).map((player) => player.id);
    if (ids.length === 0) return [];
    const half = this.halfPhrase(step);
    const { newcomer } = this;
    const active =
      newcomer && half <= newcomer.untilHalfPhrase && ids.includes(newcomer.id)
        ? newcomer.id
        : pick(ids, half);
    return [{ active, resting: ids.filter((id) => id !== active) }];
  }
}

function startingAt(line: readonly GridNote[], step: number): GridNote[] {
  return line.filter((note) => note.at === step);
}

function drumCues(playerId: string, pattern: DrumPattern, step: number, gain: number): DrumCue[] {
  return LANES.flatMap((lane) => {
    const mark = pattern[lane][step];
    if (mark !== 'x' && mark !== 'o') return [];
    return [{ kind: 'drum' as const, playerId, lane, velocity: gain * (mark === 'x' ? 1 : 0.5) }];
  });
}
