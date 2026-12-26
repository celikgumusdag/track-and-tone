import {
  clampMinutes,
  MINUTE_PRESETS,
  type Preferences,
  savePreferences,
  VOLUMES,
  type Volume,
} from '../app/preferences';
import { formatRemaining } from '../app/SessionClock';
import { watchInstallOffer } from '../platform/device';
import { element } from './dom';

/** Where a grown-up sets up the ride. */
export class SettingsView {
  private readonly minutes = element<HTMLInputElement>('minutes');
  private readonly unit = element('minutes-unit');
  private readonly presets = element('presets');
  private readonly start = element<HTMLButtonElement>('start');
  private readonly carryOn = element<HTMLButtonElement>('continue');
  private ticking: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly preferences: Preferences,
    private readonly timeLeft: () => number,
    on: {
      start: (minutes: number) => void;
      carryOn: () => void;
      volume: (volume: Volume) => void;
      activity: () => void;
    },
  ) {
    for (const value of MINUTE_PRESETS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(value);
      button.setAttribute('aria-label', `${value} minutes`);
      button.addEventListener('click', () => this.setMinutes(value));
      this.presets.append(button);
    }
    element('fewer').addEventListener('click', () => this.setMinutes(this.preferences.minutes - 1));
    element('more').addEventListener('click', () => this.setMinutes(this.preferences.minutes + 1));
    this.minutes.addEventListener('focus', () => this.minutes.select());
    this.minutes.addEventListener('change', () => this.setMinutes(this.minutes.valueAsNumber));
    this.minutes.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.minutes.blur();
    });

    for (const input of document.querySelectorAll<HTMLInputElement>('input[name="volume"]')) {
      input.checked = input.value === preferences.volume;
      input.addEventListener('change', () => {
        if (!Object.hasOwn(VOLUMES, input.value)) return;
        preferences.volume = input.value as Volume;
        savePreferences(preferences);
        on.volume(preferences.volume);
      });
    }

    this.start.addEventListener('click', () => {
      // A tap on the button can come before the number field reports its change.
      this.setMinutes(this.minutes.valueAsNumber);
      on.start(this.preferences.minutes);
    });
    this.carryOn.addEventListener('click', () => on.carryOn());
    element('settings').addEventListener('pointerdown', () => on.activity());
    element('settings').addEventListener('input', () => on.activity());
    this.offerInstall();
    this.setMinutes(preferences.minutes);
  }

  show(): void {
    this.updateTimeLeft();
    this.ticking = setInterval(() => this.updateTimeLeft(), 250);
  }

  hide(): void {
    if (this.ticking !== null) clearInterval(this.ticking);
    this.ticking = null;
  }

  private setMinutes(value: number): void {
    const minutes = clampMinutes(value);
    this.preferences.minutes = minutes;
    savePreferences(this.preferences);
    this.minutes.value = String(minutes);
    this.unit.textContent = minutes === 1 ? 'minute' : 'minutes';
    for (const button of this.presets.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.textContent === String(minutes)));
    }
  }

  private updateTimeLeft(): void {
    const left = this.timeLeft();
    this.carryOn.hidden = left <= 0;
    this.carryOn.textContent = `Continue the last ride (${formatRemaining(left)} left)`;
    this.start.textContent = left > 0 ? 'Start a new ride' : 'Start the ride';
  }

  private offerInstall(): void {
    const button = element<HTMLButtonElement>('install');
    const hint = element('install-iphone');
    let install: (() => Promise<void>) | null = null;
    button.addEventListener('click', () => void install?.());
    watchInstallOffer((offer) => {
      install = offer?.kind === 'button' ? offer.install : null;
      button.hidden = install === null;
      hint.hidden = offer?.kind !== 'iphone';
    });
  }
}
