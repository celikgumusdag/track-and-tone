/**
 * Sound synthesis on plain sample arrays. Nothing here touches the Web Audio
 * API, so every sound can be rendered and measured in a unit test.
 */
export const SAMPLE_RATE = 32_000;

const TAU = Math.PI * 2;

export type Samples = Float32Array;

const samples = (seconds: number): Samples => new Float32Array(Math.ceil(seconds * SAMPLE_RATE));

/** A small repeatable random source, so a sound is the same every time it is rendered. */
export function createNoise(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x8000_0000 - 1;
  };
}

/** Scales a sound to a peak level and removes clicks at both ends. */
export function finish(out: Samples, peak = 0.9): Samples {
  let max = 0;
  for (const value of out) max = Math.max(max, Math.abs(value));
  const gain = max > 0 ? peak / max : 0;
  const fadeIn = Math.min(24, out.length);
  const fadeOut = Math.min(640, out.length);
  for (let i = 0; i < out.length; i++) {
    let edge = 1;
    if (i < fadeIn) edge = i / fadeIn;
    const left = out.length - 1 - i;
    if (left < fadeOut) edge = Math.min(edge, left / fadeOut);
    out[i] = (out[i] ?? 0) * gain * edge;
  }
  return out;
}

export interface ModalOptions {
  /** Each partial: frequency ratio, loudness and seconds until it has faded by 60 dB. */
  partials: readonly (readonly [ratio: number, level: number, decay: number])[];
  /** Loudness of the mallet's knock. */
  knock?: number;
  seconds?: number;
  /** Depth of a slow volume wobble, as on a vibraphone. */
  tremolo?: number;
}

/** Struck bars, bells and pans. */
export function modal(frequency: number, options: ModalOptions): Samples {
  const { partials, knock = 0.15, seconds = 1.4, tremolo = 0 } = options;
  const out = samples(seconds);
  for (const [ratio, level, decay] of partials) {
    const step = (TAU * frequency * ratio) / SAMPLE_RATE;
    if (step > Math.PI * 0.9) continue;
    const fall = Math.exp(-6.9 / (decay * SAMPLE_RATE));
    let envelope = level;
    for (let i = 0; i < out.length; i++) {
      out[i] = (out[i] ?? 0) + Math.sin(step * i) * envelope;
      envelope *= fall;
    }
  }
  if (tremolo > 0) {
    for (let i = 0; i < out.length; i++) {
      out[i] =
        (out[i] ?? 0) * (1 - tremolo * (0.5 - 0.5 * Math.cos((TAU * 5.5 * i) / SAMPLE_RATE)));
    }
  }
  const noise = createNoise(7);
  const knockLength = Math.floor(0.012 * SAMPLE_RATE);
  let low = 0;
  for (let i = 0; i < knockLength; i++) {
    low += (noise() - low) * 0.3;
    out[i] = (out[i] ?? 0) + low * knock * (1 - i / knockLength);
  }
  return finish(out);
}

export interface PluckOptions {
  /** 0 is a soft thumb, 1 a hard pick. */
  brightness: number;
  /** Seconds until the string is silent. */
  decay: number;
  seconds?: number;
  /** Adds a warm body tone below the string. */
  body?: number;
}

/** Karplus-Strong plucked string. */
export function pluck(frequency: number, options: PluckOptions): Samples {
  const { brightness, decay, seconds = 1.6, body = 0 } = options;
  const out = samples(seconds);
  const period = SAMPLE_RATE / frequency - 0.5;
  const size = Math.max(2, Math.floor(period));
  const fraction = period - size;
  const line = new Float32Array(size + 1);
  const noise = createNoise(11);
  let low = 0;
  for (let i = 0; i <= size; i++) {
    low += (noise() - low) * (0.15 + 0.85 * brightness);
    line[i] = low;
  }
  const mean = line.reduce((sum, value) => sum + value, 0) / line.length;
  for (let i = 0; i <= size; i++) line[i] = (line[i] ?? 0) - mean;

  const loss = 10 ** (-3 / (decay * frequency));
  let index = 0;
  let previous = 0;
  for (let i = 0; i < out.length; i++) {
    const next = (index + 1) % (size + 1);
    const current = line[index] ?? 0;
    const read = current * fraction + (line[next] ?? 0) * (1 - fraction);
    out[i] = read;
    line[index] = loss * 0.5 * (read + previous);
    previous = read;
    index = next;
  }
  if (body > 0) {
    const step = (TAU * frequency) / SAMPLE_RATE;
    const fall = Math.exp(-5 / (decay * SAMPLE_RATE));
    let envelope = body;
    for (let i = 0; i < out.length; i++) {
      out[i] = (out[i] ?? 0) + (Math.sin(step * i) + 0.3 * Math.sin(2 * step * i)) * envelope;
      envelope *= fall;
    }
  }
  return finish(out);
}

export interface BlownOptions {
  /** Loudness of each harmonic, starting with the fundamental. */
  harmonics: readonly number[];
  /** Seconds until the note is fully open. */
  attack: number;
  /** Extra time the high harmonics need, which gives brass its "wah". */
  bloom?: number;
  breath?: number;
  /** Vibrato depth in semitones. */
  vibrato?: number;
  vibratoRate?: number;
  /** Semitones the note slides up from. */
  scoop?: number;
  /** Extra slightly detuned copies, as in an accordion or a string section. */
  ensemble?: number;
  seconds?: number;
}

/** Winds, brass, reeds, bowed strings and voices: anything that keeps sounding. */
export function blown(frequency: number, options: BlownOptions): Samples {
  const {
    harmonics,
    attack,
    bloom = 0,
    breath = 0,
    vibrato = 0,
    vibratoRate = 5.2,
    scoop = 0,
    ensemble = 0,
    seconds = 2.2,
  } = options;
  const out = samples(seconds);
  const table = ensemble > 0 ? [-ensemble, 0, ensemble * 0.8] : [0];
  const audible = harmonics.filter((_, i) => frequency * (i + 1) < SAMPLE_RATE * 0.42);

  for (const detune of table) {
    let phase = detune * 3;
    for (let i = 0; i < out.length; i++) {
      const time = i / SAMPLE_RATE;
      const wobble = vibrato * Math.min(1, Math.max(0, (time - 0.18) * 4));
      const bend =
        wobble * Math.sin(TAU * vibratoRate * time) - scoop * Math.exp(-time * 22) + detune;
      phase += (TAU * frequency * 2 ** (bend / 12)) / SAMPLE_RATE;
      const open = 1 - Math.exp((-3 * time) / attack);
      let value = 0;
      for (let h = 0; h < audible.length; h++) {
        const late = bloom > 0 ? 1 - Math.exp((-3 * time) / (attack + bloom * h)) : 1;
        value += (audible[h] ?? 0) * late * Math.sin(phase * (h + 1));
      }
      out[i] = (out[i] ?? 0) + value * open;
    }
  }

  if (breath > 0) {
    const noise = createNoise(23);
    const pass = createBandPass(Math.min(frequency * 2, 9000), 1.2);
    for (let i = 0; i < out.length; i++) {
      const time = i / SAMPLE_RATE;
      const puff = 0.45 + 2.2 * Math.exp(-time * 30);
      out[i] = (out[i] ?? 0) + pass(noise()) * breath * puff * Math.min(1, time * 80);
    }
  }
  return finish(out);
}

/** Two-pole band-pass filter. */
export function createBandPass(center: number, q: number): (input: number) => number {
  const w = (TAU * center) / SAMPLE_RATE;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

export interface DrumOptions {
  /** Pitch at the hit and after the skin has settled. */
  from: number;
  to: number;
  decay: number;
  /** Loudness of the slap on top. */
  slap?: number;
  slapTone?: number;
  overtone?: number;
}

/** Anything with a skin. */
export function skin(options: DrumOptions): Samples {
  const { from, to, decay, slap = 0.2, slapTone = 1800, overtone = 0.2 } = options;
  const out = samples(Math.max(0.12, decay * 1.1));
  const noise = createNoise(31);
  const pass = createBandPass(slapTone, 0.8);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const time = i / SAMPLE_RATE;
    phase += (TAU * (to + (from - to) * Math.exp(-time * 38))) / SAMPLE_RATE;
    const ring = Math.exp((-6.9 * time) / decay);
    const tone = Math.sin(phase) + overtone * Math.sin(phase * 1.59) * ring;
    out[i] = tone * ring + pass(noise()) * slap * 3 * Math.exp(-time * 60);
  }
  return finish(out);
}

export interface RattleOptions {
  tone: number;
  q: number;
  decay: number;
  attack?: number;
  /** Separate grains per second; 0 is one smooth hiss. */
  grains?: number;
}

/** Shakers, brushes, cymbals and bells made of many small hits. */
export function rattle(options: RattleOptions): Samples {
  const { tone, q, decay, attack = 0.002, grains = 0 } = options;
  const out = samples(attack + decay * 1.1);
  const noise = createNoise(47);
  const pass = createBandPass(tone, q);
  const second = createBandPass(tone * 1.47, q);
  let grain = grains > 0 ? 0 : 1;
  for (let i = 0; i < out.length; i++) {
    const time = i / SAMPLE_RATE;
    if (grains > 0) {
      grain *= 0.992;
      if (Math.abs(noise()) < grains / SAMPLE_RATE) grain = 1;
    }
    const envelope =
      Math.min(1, time / attack) * Math.exp((-6.9 * Math.max(0, time - attack)) / decay);
    const input = noise() * grain;
    out[i] = (pass(input) + 0.6 * second(input)) * envelope;
  }
  return finish(out);
}

/** Mouth shapes: the three resonances that make a vowel. */
const VOWELS = {
  a: [800, 1200, 2600],
  o: [500, 900, 2500],
  u: [330, 700, 2300],
  e: [520, 1850, 2600],
  i: [320, 2350, 3100],
  m: [260, 1100, 2200],
} as const;

export type Vowel = keyof typeof VOWELS;

/** One syllable of an animal's call. */
export interface Syllable {
  /**
   * `voice` is a throat and a mouth, `whistle` a clear tone, `air` a puff or
   * snort, `click` a tap of shell or tongue, `bubble` a drop of water.
   */
  kind?: 'voice' | 'whistle' | 'air' | 'click' | 'bubble';
  /** Pitch in Hz at the start and the end, and in the middle when it arches. */
  from: number;
  to: number;
  via?: number;
  seconds: number;
  /** Silence after the syllable. */
  gap?: number;
  /** How the mouth moves, such as `['i', 'u']` for a meow. */
  vowel?: readonly [Vowel, Vowel];
  level?: number;
}

export interface CallOptions {
  syllables: readonly Syllable[];
  /** Size of the mouth: below 1 a big animal, above 1 a small one. */
  mouth?: number;
  /** Growl or tremble: how fast and how deep the volume flutters. */
  flutter?: number;
  flutterDepth?: number;
  /** Wobble of the pitch, in semitones. */
  vibrato?: number;
  /** A second voice an octave down, for roars and grunts. */
  rough?: number;
  breath?: number;
}

/** A resonance whose pitch can move while it sounds. */
function createResonance(q: number): (input: number, center: number) => number {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x, center) => {
    const w = (TAU * Math.min(center, SAMPLE_RATE * 0.45)) / SAMPLE_RATE;
    const alpha = Math.sin(w) / (2 * q);
    const y = (alpha * (x - x2) + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** A friendly cartoon version of an animal's voice. */
export function call(options: CallOptions): Samples {
  const { syllables, mouth = 1, flutter = 0, flutterDepth = 0 } = options;
  const { vibrato = 0, rough = 0, breath = 0 } = options;
  const total = syllables.reduce((sum, item) => sum + item.seconds + (item.gap ?? 0), 0);
  const out = samples(total + 0.05);
  const noise = createNoise(59);
  let offset = 0;
  for (const syllable of syllables) {
    const { kind = 'voice', from, to, via, seconds, gap = 0, level = 1 } = syllable;
    const [open, close] = syllable.vowel ?? ['a', 'a'];
    const throat = [createResonance(6), createResonance(9), createResonance(10)];
    const hiss = createResonance(1.4);
    const length = Math.floor(seconds * SAMPLE_RATE);
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const time = i / SAMPLE_RATE;
      let pitch = from * (to / from) ** progress;
      if (via !== undefined) {
        pitch =
          progress < 0.5
            ? from * (via / from) ** (progress * 2)
            : via * (to / via) ** (progress * 2 - 1);
      }
      pitch *= 2 ** ((vibrato * Math.sin(TAU * 7 * time)) / 12);
      phase += (TAU * pitch) / SAMPLE_RATE;
      const swell = Math.sin(Math.PI * Math.min(1, progress * 1.02)) ** 0.6;
      let value: number;
      let envelope = swell;
      if (kind === 'whistle') {
        value = Math.sin(phase) + 0.18 * Math.sin(2 * phase) + noise() * breath;
      } else if (kind === 'air') {
        value = hiss(noise(), pitch) * 3;
      } else if (kind === 'click') {
        value = hiss(noise(), pitch) * 4 + Math.sin(phase) * 0.6;
        envelope = Math.exp(-progress * 7);
      } else if (kind === 'bubble') {
        value = Math.sin(phase);
        envelope = Math.min(1, progress * 14) * Math.exp(-progress * 4);
      } else {
        let source = noise() * breath;
        for (let h = 1; h <= 24 && h * pitch < SAMPLE_RATE * 0.45; h++) {
          source += Math.sin(phase * h) / h;
        }
        if (rough > 0) source += rough * (Math.sin(phase * 0.5) + Math.sin(phase * 1.5) * 0.5);
        value = source * 0.12;
        for (const [n, resonance] of throat.entries()) {
          const a = VOWELS[open][n] ?? 0;
          const b = VOWELS[close][n] ?? 0;
          value += resonance(source, (a + (b - a) * progress) * mouth) * (1.6 - n * 0.5);
        }
      }
      const growl = 1 - flutterDepth * (0.5 + 0.5 * Math.sin(TAU * flutter * time));
      out[offset + i] = value * envelope * growl * level;
    }
    offset += length + Math.floor(gap * SAMPLE_RATE);
  }
  return finish(out, 0.85);
}
