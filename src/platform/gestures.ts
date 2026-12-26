/**
 * Turns off the browser gestures a small child triggers by accident.
 *
 * The viewport tag and `touch-action` cover most browsers. Safari on iPhone
 * ignores `user-scalable=no`, so its own pinch events are cancelled here too.
 */
export function blockBrowserGestures(playArea: HTMLElement): void {
  const cancel = (event: Event): void => {
    if (event.cancelable) event.preventDefault();
  };
  const active = { passive: false } as const;

  for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, cancel, active);
  }
  // Pull to refresh, swiping back from the edge, and scrolling the page by dragging the game.
  for (const type of ['touchstart', 'touchmove']) {
    playArea.addEventListener(type, cancel, active);
  }
  document.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length > 1) cancel(event);
    },
    active,
  );
  // Trackpad pinch and keyboard zoom on a computer.
  document.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) cancel(event);
    },
    active,
  );
}
