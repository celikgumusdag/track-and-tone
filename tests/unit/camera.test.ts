import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, PinchView } from '../../src/game/PinchView';

const W = 400;
const H = 800;
const fingers = (x: number, y: number, gap: number) =>
  [
    { x: x - gap, y },
    { x: x + gap, y },
  ] as const;

function pinch(view: PinchView, x: number, y: number, from: number, to: number): void {
  view.begin(...fingers(x, y, from));
  view.move(...fingers(x, y, to), W, H);
  view.end();
}

describe('PinchView', () => {
  it('keeps the spot between the fingers in place', () => {
    const view = new PinchView();
    pinch(view, 250, 500, 50, 75);
    const { zoom, x, y } = view.view;
    expect(zoom).toBeCloseTo(1.5);
    expect(250 / zoom + x).toBeCloseTo(250);
    expect(500 / zoom + y).toBeCloseTo(500);
  });

  it('only goes a little closer and never past the edge', () => {
    const view = new PinchView();
    pinch(view, 10, 10, 20, 400);
    expect(view.view.zoom).toBe(MAX_ZOOM);
    expect(view.view.x).toBeGreaterThanOrEqual(0);
    pinch(view, 390, 790, 100, 100);
    expect(view.view.x + W / view.view.zoom).toBeLessThanOrEqual(W + 1e-9);
    pinch(view, 200, 400, 200, 20);
    expect(view.view).toEqual({ zoom: 1, x: 0, y: 0 });
  });

  it('takes two taps for taps', () => {
    const view = new PinchView();
    view.begin(...fingers(200, 400, 60));
    view.move(...fingers(203, 402, 63), W, H);
    expect(view.pinching).toBe(false);
    expect(view.view.zoom).toBe(1);
  });

  it('glides back to the whole picture', () => {
    const view = new PinchView();
    pinch(view, 300, 600, 50, 90);
    for (let i = 0; i < 60; i++) view.relax(0.15);
    expect(view.view).toEqual({ zoom: 1, x: 0, y: 0 });
  });
});
