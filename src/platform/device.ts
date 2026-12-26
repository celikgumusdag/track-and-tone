export const isStandalone = (): boolean =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isAppleMobile = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

/** Hides the browser bars where the phone allows it. Must be called from a tap. */
export async function enterFullscreen(): Promise<void> {
  if (isStandalone() || !matchMedia('(pointer: coarse)').matches) return;
  try {
    await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
  } catch {
    // iPhones only allow this for videos; the game still fills the page.
  }
}

/** Keeps the screen on during a ride and lets it sleep afterwards. */
export class ScreenLight {
  private lock: WakeLockSentinel | null = null;
  private wanted = false;

  async keepOn(): Promise<void> {
    this.wanted = true;
    try {
      const lock = await navigator.wakeLock?.request('screen');
      // The ride may have ended while the phone was answering.
      if (this.wanted) this.lock = lock ?? null;
      else await lock?.release();
    } catch {
      // Low battery mode refuses; the normal screen timeout applies.
    }
  }

  async letSleep(): Promise<void> {
    this.wanted = false;
    const { lock } = this;
    this.lock = null;
    await lock?.release().catch(() => undefined);
  }
}

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

export type InstallOffer =
  { kind: 'button'; install: () => Promise<void> } | { kind: 'iphone' } | null;

/** Tells the settings screen how this phone can install the game, now and when that changes. */
export function watchInstallOffer(onChange: (offer: InstallOffer) => void): void {
  if (isStandalone()) {
    onChange(null);
    return;
  }
  onChange(isAppleMobile() ? { kind: 'iphone' } : null);
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    onChange({
      kind: 'button',
      install: async () => {
        await (event as InstallPromptEvent).prompt();
        onChange(null);
      },
    });
  });
  window.addEventListener('appinstalled', () => onChange(null));
}

export async function registerServiceWorker(): Promise<void> {
  if (import.meta.env.DEV) return;
  try {
    // Merely looking at `serviceWorker` throws inside a sandboxed frame.
    await navigator.serviceWorker?.register('./sw.js', { updateViaCache: 'none' });
  } catch (error) {
    console.warn('The game will not work offline:', error);
  }
}
