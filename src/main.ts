import './styles/main.css';
import { App } from './app/App';
import { AudioEngine } from './audio/AudioEngine';
import { Orchestra } from './audio/Orchestra';
import { Game } from './game/Game';
import { registerServiceWorker, ScreenLight } from './platform/device';
import { blockBrowserGestures } from './platform/gestures';
import { element } from './ui/dom';
import { WhistleButton } from './ui/WhistleButton';

const canvas = element<HTMLCanvasElement>('game');
const audio = new AudioEngine();
const orchestra = new Orchestra(audio);
const whistle = new WhistleButton();
const game = new Game(canvas, audio, orchestra, whistle);
const app = new App(game, audio, orchestra, new ScreenLight());

element('version').textContent = __APP_VERSION__;
blockBrowserGestures(canvas);
void registerServiceWorker();

canvas.addEventListener('pointerdown', (event) => {
  app.wakeSound();
  // Keeps following a finger that slides off the canvas.
  canvas.setPointerCapture(event.pointerId);
  game.pointerDown(event.pointerId, event.clientX, event.clientY);
});
canvas.addEventListener('pointermove', (event) => {
  game.pointerMove(event.pointerId, event.clientX, event.clientY);
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  canvas.addEventListener(type, (event) => game.pointerUp(event.pointerId));
}

whistle.onPress(() => {
  app.wakeSound();
  game.blowWhistle();
});

// The ticket shows once the planet has been drawn behind it.
requestAnimationFrame(() => {
  requestAnimationFrame(() => document.body.removeAttribute('data-loading'));
});

// Read-only, so the browser tests can find the animals on the screen.
Object.defineProperty(window, 'trackAndTone', { value: { inspect: () => game.inspect() } });
