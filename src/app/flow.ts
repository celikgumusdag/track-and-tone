/**
 * The screens and the only ways to get from one to another. Every path into
 * `playing` starts at `settings`, and the only path into `settings` is a solved
 * math question.
 */
export type Screen =
  /** The math question. `reason` decides the wording and whether there is a way back. */
  | { name: 'gate'; reason: 'welcome' | 'interrupt' | 'expired' }
  | { name: 'settings' }
  | { name: 'playing' }
  /** Time is up: the game is frozen under the night sky. */
  | { name: 'locked' };

export type FlowEvent =
  | 'solved'
  | 'start'
  | 'continue'
  | 'askGrownUp'
  | 'cancel'
  | 'expired'
  /** A grown-up opened the settings and walked away. */
  | 'abandoned';

export const FIRST_SCREEN: Screen = { name: 'gate', reason: 'welcome' };

export function nextScreen(screen: Screen, event: FlowEvent, timeLeft: boolean): Screen {
  switch (screen.name) {
    case 'gate':
      if (event === 'solved') return { name: 'settings' };
      if (event === 'cancel' && screen.reason === 'interrupt' && timeLeft) {
        return { name: 'playing' };
      }
      if (event === 'expired' && screen.reason === 'interrupt') return { name: 'locked' };
      return screen;
    case 'settings':
      if (event === 'start') return { name: 'playing' };
      if (event === 'continue' && timeLeft) return { name: 'playing' };
      if (event === 'abandoned') {
        return { name: 'gate', reason: timeLeft ? 'interrupt' : 'welcome' };
      }
      return screen;
    case 'playing':
      if (event === 'expired') return { name: 'locked' };
      if (event === 'askGrownUp') return { name: 'gate', reason: 'interrupt' };
      return screen;
    case 'locked':
      if (event === 'askGrownUp') return { name: 'gate', reason: 'expired' };
      return screen;
  }
}
