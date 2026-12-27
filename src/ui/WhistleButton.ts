import { element } from './dom';

/** The one big button of a ride: it sends the train to the next station. */
export class WhistleButton {
  private readonly button = element<HTMLButtonElement>('whistle');

  onPress(run: () => void): void {
    // At once, because small fingers often slide off before they lift.
    this.button.addEventListener('pointerdown', run);
    // A key press comes as a click without a pointer.
    this.button.addEventListener('click', (event) => {
      if (event.detail === 0) run();
    });
  }

  show(visible: boolean): void {
    if (this.button.hidden === visible) this.button.hidden = !visible;
  }

  /** Middle and radius on the screen, in CSS pixels. */
  spot(): { x: number; y: number; radius: number } {
    const { left, top, width, height } = this.button.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, radius: width / 2 };
  }
}
