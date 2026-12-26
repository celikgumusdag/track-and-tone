import type { DrumLane } from '../music/types';
import { type CallOptions, createNoise } from './dsp/synth';
import { EFFECTS, type EffectId } from './effects';
import { INSTRUMENTS, type InstrumentId } from './instruments';
import { Sampler, type Voice } from './Sampler';

interface Channel {
  input: GainNode;
  panner: StereoPannerNode;
}

interface Graph {
  context: AudioContext;
  music: GainNode;
  room: ConvolverNode;
  dusk: BiquadFilterNode;
  master: GainNode;
}

export interface PlayOptions {
  time?: number;
  gain?: number;
  rate?: number;
  pan?: number;
}

const OPEN_FILTER = 16_000;
const NIGHT_FILTER = 1_900;

/** Owns the Web Audio graph: one channel per player, a shared room and a limiter. */
export class AudioEngine {
  readonly sampler = new Sampler();
  private graph: Graph | null = null;
  private readonly channels = new Map<string, Channel>();
  private volume = 0.7;

  /** Must first be called from a tap: phones keep the sound off until then. */
  async start(): Promise<void> {
    // Lets the music play on an iPhone whose ring switch is set to silent.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    const graph = this.graph ?? this.build();
    await graph.context.resume();
    const { gain } = graph.master;
    gain.cancelScheduledValues(graph.context.currentTime);
    gain.setTargetAtTime(this.volume, graph.context.currentTime, 0.08);
  }

  get running(): boolean {
    return this.graph?.context.state === 'running';
  }

  get now(): number {
    return this.graph?.context.currentTime ?? 0;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.graph) this.graph.master.gain.setTargetAtTime(volume, this.now, 0.05);
  }

  /** 0 is midday, 1 is bedtime: the music gets darker and softer with the sky. */
  setDusk(amount: number): void {
    if (!this.graph) return;
    const cutoff = OPEN_FILTER * (NIGHT_FILTER / OPEN_FILTER) ** amount;
    this.graph.dusk.frequency.setTargetAtTime(cutoff, this.now, 0.4);
    this.graph.music.gain.setTargetAtTime(1 - 0.35 * amount, this.now, 0.4);
  }

  /** Fades out at once and then stops the audio clock. */
  async stop(): Promise<void> {
    if (!this.graph) return;
    const { context, master } = this.graph;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.04);
    await new Promise((resolve) => setTimeout(resolve, 220));
    // Play may have started again while the sound was fading.
    if (master.gain.value < 0.05) await context.suspend();
  }

  /** Stops the clock without a fade, for when the page is hidden. */
  async pause(): Promise<void> {
    await this.graph?.context.suspend();
  }

  async resume(): Promise<void> {
    await this.graph?.context.resume();
  }

  setPan(channelId: string, pan: number): void {
    if (!this.graph) return;
    this.channel(this.graph, channelId).panner.pan.setTargetAtTime(pan, this.now, 0.1);
  }

  playNote(
    channelId: string,
    instrumentId: InstrumentId,
    midi: number,
    note: { time: number; seconds: number; velocity: number },
  ): void {
    const instrument = INSTRUMENTS[instrumentId];
    if (!this.graph || instrument.kind !== 'pitched') return;
    const voice = this.sampler.pitched(instrumentId, midi);
    const gain = instrument.gain * note.velocity ** 1.3;
    const { source, level } = this.play(this.graph, voice, note.time, gain, channelId);
    if (instrument.sustained) {
      const end = note.time + note.seconds * 0.94;
      level.gain.setValueAtTime(gain, end);
      level.gain.setTargetAtTime(0, end, 0.045);
      source.stop(end + 0.3);
    }
  }

  playDrum(
    channelId: string,
    kitId: InstrumentId,
    lane: DrumLane,
    hit: { time: number; velocity: number },
  ): void {
    const kit = INSTRUMENTS[kitId];
    if (!this.graph || kit.kind !== 'drums') return;
    const balance = { low: 1, mid: 0.75, high: 0.36 }[lane];
    const voice = this.sampler.drum(kitId, lane);
    this.play(this.graph, voice, hit.time, kit.gain * balance * hit.velocity, channelId);
  }

  playCall(animalId: string, options: CallOptions, pan = 0): void {
    if (!this.graph) return;
    this.playVoice(this.sampler.animalCall(animalId, options), { gain: 0.7, pan });
  }

  playEffect(id: EffectId, options: PlayOptions = {}): void {
    if (!this.graph) return;
    this.playVoice(this.sampler.effect(id, EFFECTS[id]), options);
  }

  private playVoice(voice: Voice, options: PlayOptions): void {
    if (!this.graph) return;
    const { context } = this.graph;
    const { time = context.currentTime, gain = 0.5, rate = 1, pan = 0 } = options;
    const channelId = `effects:${Math.round(pan * 2)}`;
    this.setPan(channelId, pan);
    this.play(this.graph, { ...voice, rate: voice.rate * rate }, time, gain, channelId);
  }

  private play(graph: Graph, voice: Voice, time: number, gain: number, channelId: string) {
    const source = graph.context.createBufferSource();
    source.buffer = voice.buffer;
    source.playbackRate.value = voice.rate;
    const level = graph.context.createGain();
    level.gain.value = gain;
    source.connect(level).connect(this.channel(graph, channelId).input);
    source.start(Math.max(time, graph.context.currentTime));
    source.onended = () => {
      source.disconnect();
      level.disconnect();
    };
    return { source, level };
  }

  private channel(graph: Graph, id: string): Channel {
    const known = this.channels.get(id);
    if (known) return known;
    const { context, music, room } = graph;
    const input = context.createGain();
    const panner = context.createStereoPanner();
    const send = context.createGain();
    send.gain.value = 0.22;
    input.connect(panner).connect(music);
    input.connect(send).connect(room);
    const channel = { input, panner };
    this.channels.set(id, channel);
    return channel;
  }

  private build(): Graph {
    const context = new AudioContext({ latencyHint: 'interactive' });
    const music = context.createGain();
    const room = context.createConvolver();
    room.buffer = createRoom(context);
    const dusk = context.createBiquadFilter();
    dusk.type = 'lowpass';
    dusk.frequency.value = OPEN_FILTER;
    dusk.Q.value = 0.4;
    // Phone speakers cannot play the lowest notes; removing them leaves room for the rest.
    const rumble = context.createBiquadFilter();
    rumble.type = 'highpass';
    rumble.frequency.value = 45;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 10;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.18;
    const master = context.createGain();
    master.gain.value = 0;

    music.connect(dusk);
    room.connect(dusk);
    dusk.connect(rumble).connect(limiter).connect(master).connect(context.destination);
    this.graph = { context, music, room, dusk, master };
    return this.graph;
  }
}

/** Impulse response of a small wooden room. */
function createRoom(context: AudioContext): AudioBuffer {
  const seconds = 1.3;
  // A convolver only accepts the context's own sample rate.
  const { sampleRate } = context;
  const buffer = context.createBuffer(2, Math.floor(seconds * sampleRate), sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    const noise = createNoise(101 + side);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      low += (noise() - low) * (0.6 - 0.45 * t);
      data[i] = low * (1 - t) ** 3.2;
    }
  }
  return buffer;
}
