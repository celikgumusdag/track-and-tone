import type { DrumLane, Role, Song } from '../music/types';
import { type CallOptions, call, SAMPLE_RATE, type Samples } from './dsp/synth';
import { INSTRUMENTS, type InstrumentId } from './instruments';

export interface Voice {
  buffer: AudioBuffer;
  /** Playback rate that brings the recorded pitch to the wanted one. */
  rate: number;
}

/** Semitones between two rendered pitches; notes in between are resampled. */
const ANCHOR_SPACING = 4;
/** Milliseconds of rendering per idle slice, so the picture keeps moving. */
const SLICE_MS = 6;

const midiToFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Written range of each part above the key note, including the key lift. */
const RANGES: Record<Exclude<Role, 'drums'>, readonly [number, number]> = {
  bass: [-1, 29],
  chords: [0, 28],
  lead: [0, 26],
  sparkle: [0, 32],
};

/** Renders sounds once and keeps them. */
export class Sampler {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly queue: (() => void)[] = [];
  private running = false;

  pitched(id: InstrumentId, midi: number): Voice {
    const instrument = INSTRUMENTS[id];
    if (instrument.kind !== 'pitched') throw new Error(`${id} has no pitch`);
    const sounding = midi + instrument.octave * 12;
    const anchor = Math.round(sounding / ANCHOR_SPACING) * ANCHOR_SPACING;
    const buffer = this.remember(`${id}:${anchor}`, () =>
      instrument.render(midiToFrequency(anchor)),
    );
    return { buffer, rate: 2 ** ((sounding - anchor) / 12) };
  }

  drum(id: InstrumentId, lane: DrumLane): Voice {
    const kit = INSTRUMENTS[id];
    if (kit.kind !== 'drums') throw new Error(`${id} is not a drum kit`);
    return { buffer: this.remember(`${id}:${lane}`, kit.lanes[lane]), rate: 1 };
  }

  animalCall(animalId: string, options: CallOptions): Voice {
    return { buffer: this.remember(`call:${animalId}`, () => call(options)), rate: 1 };
  }

  effect(name: string, render: () => Samples): Voice {
    return { buffer: this.remember(`effect:${name}`, render), rate: 1 };
  }

  /** Renders everything a player may need in the background. */
  prepare(
    player: { id: string; role: Role; instrument: InstrumentId; call: CallOptions },
    song: Song,
  ) {
    const { id, role, instrument } = player;
    this.queue.push(() => this.animalCall(id, player.call));
    if (role === 'drums') {
      for (const lane of ['low', 'mid', 'high'] as const) {
        this.queue.push(() => this.drum(instrument, lane));
      }
    } else {
      const [low, high] = RANGES[role];
      for (let midi = song.root + low; midi <= song.root + high; midi += ANCHOR_SPACING) {
        this.queue.push(() => this.pitched(instrument, midi));
      }
    }
    this.drain();
  }

  private drain(): void {
    if (this.running) return;
    this.running = true;
    const slice = (): void => {
      const end = performance.now() + SLICE_MS;
      while (this.queue.length > 0 && performance.now() < end) this.queue.shift()?.();
      if (this.queue.length > 0) setTimeout(slice, 20);
      else this.running = false;
    };
    setTimeout(slice, 0);
  }

  private remember(key: string, render: () => Samples): AudioBuffer {
    const known = this.buffers.get(key);
    if (known) return known;
    const data = render();
    const buffer = new AudioBuffer({
      length: data.length,
      sampleRate: SAMPLE_RATE,
      numberOfChannels: 1,
    });
    buffer.getChannelData(0).set(data);
    this.buffers.set(key, buffer);
    return buffer;
  }
}
