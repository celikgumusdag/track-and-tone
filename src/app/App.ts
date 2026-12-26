import type { AudioEngine } from '../audio/AudioEngine';
import type { Orchestra } from '../audio/Orchestra';
import type { Game } from '../game/Game';
import { enterFullscreen, type ScreenLight } from '../platform/device';
import type { Cover } from '../scene/Stage';
import { element } from '../ui/dom';
import { GateView } from '../ui/GateView';
import { onHold } from '../ui/HoldButton';
import { SettingsView } from '../ui/SettingsView';
import { Challenge } from './Challenge';
import { FIRST_SCREEN, type FlowEvent, nextScreen, type Screen } from './flow';
import { loadPreferences, VOLUMES } from './preferences';
import { SessionClock } from './SessionClock';

/** Without a touch for this long, open settings lock again. */
const IDLE_SETTINGS_MS = 60_000;
/** A child who opened the question by accident is back in the game after this, touches or not. */
const INTERRUPT_MS = 25_000;

/** Connects the screens, the clock, the sound and the game. */
export class App {
  private screen: Screen = FIRST_SCREEN;
  private readonly preferences = loadPreferences();
  private readonly clock = new SessionClock(
    (progress) => this.game.setProgress(progress),
    () => this.send('expired'),
  );
  private readonly gate: GateView;
  private readonly settings: SettingsView;
  private readonly ticket = element('ticket');
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly game: Game,
    private readonly audio: AudioEngine,
    private readonly orchestra: Orchestra,
    private readonly light: ScreenLight,
  ) {
    const activity = (): void => {
      if (this.screen.name === 'settings') this.watchIdle();
    };
    this.gate = new GateView(new Challenge(), {
      solved: () => this.send('solved'),
      cancel: () => this.send('cancel'),
      activity,
    });
    this.settings = new SettingsView(this.preferences, () => this.clock.remainingMs, {
      start: (minutes) => this.startRide(minutes),
      carryOn: () => this.send('continue'),
      volume: (volume) => audio.setVolume(VOLUMES[volume]),
      activity,
    });
    onHold(element<HTMLButtonElement>('grownups'), () => this.send('askGrownUp'));
    element('unlock').addEventListener('click', () => this.send('askGrownUp'));
    document.addEventListener('visibilitychange', () => this.handleVisibility());
    new ResizeObserver(() => this.coverPlanet()).observe(this.ticket);
    window.addEventListener('resize', () => this.coverPlanet());
    this.show(FIRST_SCREEN, null);
  }

  /** iPhones may stop the sound after a call or an alarm; any touch brings it back. */
  wakeSound(): void {
    if (this.screen.name === 'playing' && !this.audio.running) void this.audio.resume();
  }

  private startRide(minutes: number): void {
    this.audio.setVolume(VOLUMES[this.preferences.volume]);
    // Both need the tap that brought us here.
    void this.audio.start().then(() => {
      if (this.screen.name !== 'playing') void this.audio.stop();
    });
    void enterFullscreen();
    this.clock.start(minutes);
    this.game.play();
    this.send('start');
  }

  private send(event: FlowEvent): void {
    const previous = this.screen;
    const screen = nextScreen(previous, event, this.clock.remainingMs > 0);
    if (screen === previous) return;
    this.screen = screen;
    if (event === 'continue' || event === 'cancel') this.resumeRide();
    this.show(screen, previous);
  }

  private resumeRide(): void {
    this.game.resume();
    void this.audio.start();
  }

  private show(screen: Screen, previous: Screen | null): void {
    const { body } = document;
    // Lock first: nothing may react to a touch while the rest of the screen changes.
    if (screen.name === 'locked') this.game.freeze();
    body.dataset.screen = screen.name;
    if (screen.name === 'gate') body.dataset.reason = screen.reason;

    element('gate').hidden = screen.name !== 'gate';
    element('settings').hidden = screen.name !== 'settings';
    if (screen.name === 'gate') this.gate.show(screen.reason);
    else this.gate.hide();
    if (screen.name === 'settings') this.settings.show();
    else this.settings.hide();
    this.ticket.scrollTop = 0;

    if (screen.name === 'playing') {
      void this.light.keepOn();
    } else {
      void this.light.letSleep();
      if (previous?.name === 'playing') void this.audio.stop();
    }
    // The preview stays off while a ride is only interrupted, and after one until it is unlocked.
    const fresh = screen.name === 'settings' && this.clock.remainingMs <= 0;
    if (fresh || (screen.name === 'gate' && screen.reason === 'welcome')) {
      this.orchestra.stop();
      this.game.attract(this.measureCover());
    } else if (screen.name === 'gate' && screen.reason === 'interrupt') {
      this.game.hold();
    }
    this.watchIdle();
  }

  private watchIdle(): void {
    if (this.idleTimer !== null) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const { screen } = this;
    if (screen.name === 'settings') {
      this.idleTimer = setTimeout(() => this.send('abandoned'), IDLE_SETTINGS_MS);
    } else if (screen.name === 'gate' && screen.reason === 'interrupt') {
      this.idleTimer = setTimeout(() => this.send('cancel'), INTERRUPT_MS);
    }
  }

  private handleVisibility(): void {
    if (document.hidden) {
      void this.audio.pause();
      return;
    }
    // Time went on while the page was hidden, so this may lock the game right away.
    this.clock.check();
    if (this.screen.name === 'playing') {
      void this.audio.resume();
      void this.light.keepOn();
    }
  }

  private coverPlanet(): void {
    if (this.screen.name === 'gate' || this.screen.name === 'settings') {
      this.game.cover(this.measureCover());
    }
  }

  /** How much of the screen the ticket hides. */
  private measureCover(): Cover {
    const { top, left, width } = this.ticket.getBoundingClientRect();
    if (width === 0) return { bottom: 0, right: 0 };
    const beside = innerWidth > innerHeight && left > innerWidth * 0.4;
    return beside
      ? { bottom: 0, right: Math.min(0.6, 1 - left / innerWidth) }
      : { bottom: Math.min(0.62, 1 - top / innerHeight), right: 0 };
  }
}
