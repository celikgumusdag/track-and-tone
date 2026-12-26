const HOLD_MS = 2000;

/** A button that only reacts to a long press, so curious fingers do not open it. */
export function onHold(button: HTMLButtonElement, action: () => void): void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const release = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    button.classList.remove('holding');
  };
  const press = (): void => {
    release();
    button.classList.add('holding');
    timer = setTimeout(() => {
      release();
      action();
    }, HOLD_MS);
  };

  button.addEventListener('pointerdown', press);
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) {
    button.addEventListener(type, release);
  }
  button.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) press();
  });
  button.addEventListener('keyup', release);
}
