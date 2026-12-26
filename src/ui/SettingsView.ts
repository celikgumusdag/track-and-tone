import {
  clampMinutes,
  MAX_MINUTES,
  MIN_MINUTES,
  type Preferences,
  START_MINUTES,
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
  private readonly fewer = element<HTMLButtonElement>('fewer');
  private readonly more = element<HTMLButtonElement>('more');
  private chosen = START_MINUTES;
  private readonly start = element<HTMLButtonElement>('start');
  private readonly carryOn = element<HTMLButtonElement>('continue');
  private ticking: ReturnType<typeof setInterval> | null = null;

  constructor(
    preferences: Preferences,
    private readonly timeLeft: () => number,
    on: {
      start: (minutes: number) => void;
      carryOn: () => void;
      volume: (volume: Volume) => void;
      activity: () => void;
    },
  ) {
    this.fewer.addEventListener('click', () => this.setMinutes(this.chosen - 1));
    this.more.addEventListener('click', () => this.setMinutes(this.chosen + 1));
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
      on.start(this.chosen);
    });
    this.carryOn.addEventListener('click', () => on.carryOn());
    element('settings').addEventListener('pointerdown', () => on.activity());
    element('settings').addEventListener('input', () => on.activity());
    this.offerInstall();
  }

  show(): void {
    this.setMinutes(START_MINUTES);
    this.updateTimeLeft();
    this.ticking = setInterval(() => this.updateTimeLeft(), 250);
  }

  hide(): void {
    if (this.ticking !== null) clearInterval(this.ticking);
    this.ticking = null;
  }

  private setMinutes(value: number): void {
    const minutes = clampMinutes(value);
    this.chosen = minutes;
    this.minutes.value = String(minutes);
    this.unit.textContent = minutes === 1 ? 'minute' : 'minutes';
    this.fewer.disabled = minutes === MIN_MINUTES;
    this.more.disabled = minutes === MAX_MINUTES;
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
