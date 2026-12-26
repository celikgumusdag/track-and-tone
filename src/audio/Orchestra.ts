import { Conductor, type Player } from '../music/Conductor';
import { SONGS, type SongId } from '../music/songs';
import type { Animal } from '../world/animals';
import type { AudioEngine } from './AudioEngine';
import { Sequencer } from './Sequencer';

/** A note as the scene sees it: who played, when, and whether it was the tune. */
export interface Beat {
  playerId: string;
  time: number;
  strength: number;
  solo: boolean;
}

/** Recorded pitch of the `drop` effect: C5. */
const DROP_MIDI = 72;

/** Notes that sound good with every chord of a song, in semitones above the key note. */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16] as const;

/** Plays the current song with whoever is on the train. */
export class Orchestra {
  private song = SONGS.meadow as (typeof SONGS)[SongId];
  private readonly conductor = new Conductor(this.song);
  private readonly sequencer: Sequencer;
  private players: Animal[] = [];
  private beats: Beat[] = [];
  private touch = 0;

  constructor(private readonly audio: AudioEngine) {
    this.sequencer = new Sequencer(
      () => audio.now,
      this.song,
      (step, time, sixteenth) => this.playStep(step, time, sixteenth),
    );
  }

  /** Quarter notes since the song began; drives everything that bounces. */
  get beatPosition(): number {
    return this.sequencer.position / 4;
  }

  get bpm(): number {
    return this.song.bpm;
  }

  load(songId: SongId, roster: readonly Animal[]): void {
    this.song = SONGS[songId];
    this.conductor.setSong(this.song);
    for (const animal of roster) this.audio.sampler.prepare(animal, this.song);
  }

  start(): void {
    this.beats = [];
    this.sequencer.start(this.song);
  }

  stop(): void {
    this.sequencer.stop();
    this.beats = [];
  }

  setPlayers(players: readonly Animal[], newcomerId?: string): void {
    this.players = [...players];
    if (newcomerId) this.conductor.welcome(newcomerId, this.sequencer.currentStep);
  }

  /** Notes that have sounded since the last call. */
  takeBeats(): Beat[] {
    const { now } = this.audio;
    const due = this.beats.filter((beat) => beat.time <= now);
    if (due.length > 0) this.beats = this.beats.filter((beat) => beat.time > now);
    return due;
  }

  /** A note for a touch anywhere on the screen; height picks the pitch. */
  playTouch(height: number, pan: number): void {
    const wanted = Math.round(height * (PENTATONIC.length - 1));
    // Repeated taps on one spot still make a little tune.
    this.touch = (this.touch + 1) % 3;
    const index = Math.min(PENTATONIC.length - 1, Math.max(0, wanted + this.touch - 1));
    const semitones = this.song.root + (PENTATONIC[index] ?? 0) - 60;
    this.audio.playEffect('drop', { gain: 0.42, pan, rate: 2 ** ((semitones - 5) / 12) });
  }

  private playStep(step: number, time: number, sixteenth: number): void {
    this.playTrain(step, time);
    this.playMusicBox(step, time);
    const byId = new Map(this.players.map((animal) => [animal.id, animal]));
    const players: Player[] = this.players;
    for (const cue of this.conductor.cuesAt(step, players)) {
      const animal = byId.get(cue.playerId);
      if (!animal) continue;
      if (cue.kind === 'drum') {
        this.audio.playDrum(animal.id, animal.instrument, cue.lane, {
          time,
          velocity: cue.velocity,
        });
        if (cue.lane === 'high' && cue.velocity < 0.6) continue;
      } else {
        this.audio.playNote(animal.id, animal.instrument, cue.midi, {
          time,
          seconds: cue.length * sixteenth,
          velocity: cue.velocity,
        });
      }
      const solo = cue.kind === 'pitched' && cue.solo;
      this.beats.push({ playerId: animal.id, time, strength: cue.velocity, solo });
    }
  }

  /** Makes room as the band grows and is gone when three animals play. */
  private playMusicBox(step: number, time: number): void {
    const midi = this.conductor.musicBoxAt(step);
    const gain = 0.26 * Math.max(0, 1 - this.players.length / 3);
    if (midi === null || gain === 0) return;
    this.audio.playEffect('drop', { time, gain, rate: 2 ** ((midi - DROP_MIDI) / 12) });
  }

  /** The train itself keeps time, so even an empty train has a groove. */
  private playTrain(step: number, time: number): void {
    if (step % 4 === 0)
      this.audio.playEffect('chuff', { time, gain: 0.1, rate: step % 8 ? 1.15 : 1 });
    if (step % 8 === 6) {
      this.audio.playEffect('clack', { time, gain: 0.07 });
      this.audio.playEffect('clack', { time: time + 0.07, gain: 0.05, rate: 0.9 });
    }
  }
}
