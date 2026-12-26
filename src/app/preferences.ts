export const MIN_MINUTES = 1;
export const MAX_MINUTES = 60;
export const MINUTE_PRESETS = [3, 5, 10, 15] as const;

export const VOLUMES = { quiet: 0.32, normal: 0.62, loud: 1 } as const;
export type Volume = keyof typeof VOLUMES;

export interface Preferences {
  minutes: number;
  volume: Volume;
}

const KEY = 'track-and-tone:preferences';
const DEFAULTS: Preferences = { minutes: 3, volume: 'normal' };

export function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULTS.minutes;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(value)));
}

/** The last choices of the grown-up. Storage can be full, blocked or tampered with. */
export function loadPreferences(storage: Pick<Storage, 'getItem'> = localStorage): Preferences {
  try {
    const saved: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
    const { minutes, volume } = saved as Partial<Preferences>;
    return {
      minutes: clampMinutes(minutes ?? DEFAULTS.minutes),
      volume: volume && Object.hasOwn(VOLUMES, volume) ? volume : DEFAULTS.volume,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePreferences(
  preferences: Preferences,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  try {
    storage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // The game works without remembering.
  }
}
