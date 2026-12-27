import type { Challenge } from '../app/Challenge';
import type { Screen } from '../app/flow';
import { element } from './dom';

type Reason = Extract<Screen, { name: 'gate' }>['reason'];

const WORDING: Record<Reason, { title: string; text: string }> = {
  welcome: { title: 'Parents always has the control', text: 'Solve this to set up the ride.' },
  interrupt: { title: 'Parents only', text: 'Solve this to change or end the ride.' },
  expired: { title: 'The ride is over', text: 'Solve this to start another one.' },
};

const MAX_DIGITS = 3;
/** Drawn, because phones show the matching character in very different ways. */
const ERASE_ICON =
  '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M10 2h18a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H10L2 12Z"/><path d="m15 8 8 8m0-8-8 8"/></svg>';

/** The math question that keeps children out of the settings. */
export class GateView {
  private readonly question = element('sum-question');
  private readonly answer = element('sum-answer');
  private readonly message = element('gate-message');
  private readonly keypad = element('keypad');
  private readonly cancel = element<HTMLButtonElement>('gate-cancel');
  private readonly ticket = element('ticket');
  private typed = '';
  private visible = false;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly challenge: Challenge,
    private readonly on: { solved: () => void; cancel: () => void; activity: () => void },
  ) {
    this.buildKeypad();
    this.cancel.addEventListener('click', () => on.cancel());
    document.addEventListener('keydown', (event) => this.handleKey(event));
  }

  show(reason: Reason): void {
    this.visible = true;
    const { title, text } = WORDING[reason];
    element('gate-title').textContent = title;
    element('gate-text').textContent = text;
    this.cancel.hidden = reason !== 'interrupt';
    this.message.textContent = '';
    this.challenge.renew();
    this.setTyped('');
    this.showQuestion();
    this.updatePause();
  }

  hide(): void {
    this.visible = false;
    if (this.pauseTimer !== null) clearTimeout(this.pauseTimer);
    this.pauseTimer = null;
  }

  private buildKeypad(): void {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'erase', '0', 'enter'];
    for (const key of keys) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = key;
      if (key === 'erase') {
        button.setAttribute('aria-label', 'Erase');
        button.innerHTML = ERASE_ICON;
      } else {
        button.textContent = key === 'enter' ? 'GO' : key;
      }
      button.addEventListener('click', () => this.press(key));
      this.keypad.append(button);
    }
  }

  private handleKey(event: KeyboardEvent): void {
    if (!this.visible) return;
    if (/^\d$/.test(event.key)) this.press(event.key);
    else if (event.key === 'Backspace') this.press('erase');
    else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement))
      this.press('enter');
  }

  private press(key: string): void {
    this.on.activity();
    if (this.challenge.pauseLeftMs > 0) return;
    if (key === 'enter') this.submit();
    else if (key === 'erase') this.setTyped(this.typed.slice(0, -1));
    else if (this.typed.length < MAX_DIGITS) {
      this.message.textContent = '';
      this.setTyped(this.typed + key);
    }
  }

  private submit(): void {
    if (this.typed === '') return;
    const result = this.challenge.check(Number(this.typed));
    this.setTyped('');
    if (result === 'solved') {
      this.on.solved();
      return;
    }
    this.showQuestion();
    this.ticket.classList.remove('shake');
    // Reading a size restarts the animation.
    void this.ticket.offsetWidth;
    this.ticket.classList.add('shake');
    this.message.textContent = "That's not it. Try this one.";
    this.updatePause();
  }

  private updatePause(): void {
    const left = Math.ceil(this.challenge.pauseLeftMs / 1000);
    for (const button of this.keypad.querySelectorAll('button')) button.disabled = left > 0;
    if (left <= 0) {
      if (this.pauseTimer !== null) this.message.textContent = '';
      this.pauseTimer = null;
      return;
    }
    this.message.textContent = `Too many tries. Wait ${left} s.`;
    this.pauseTimer = setTimeout(() => this.updatePause(), 250);
  }

  private showQuestion(): void {
    this.question.textContent = `${this.challenge.question.text} =`;
  }

  private setTyped(value: string): void {
    this.typed = value;
    this.answer.textContent = value;
  }
}
