import type { Extra, Looks } from '../../world/animals';

/** Left and right. */
export const SIDES = [-1, 1] as const;
export const INK = '#2a2136';

/** Proportions worked out once and shared by everything that draws on the animal. */
export interface AnimalShape {
  looks: Looks;
  has(extra: Extra): boolean;
  headWidth: number;
  headHeight: number;
  bodyWidth: number;
  bodyHeight: number;
  bodyTop: number;
  neck: number;
  neckHeight: number;
  eyeHeight: number;
  /** Distance from the middle of the head to the face. */
  front: number;
}

export function proportionsOf(looks: Looks): AnimalShape {
  const [headWidth, headHeight] = looks.head ?? [1, 1];
  const [bodyWidth, bodyHeight] = looks.body ?? [1, 1];
  const neck = looks.neck ?? 0;
  const bodyTop = 0.98 * bodyHeight;
  return {
    looks,
    has: (extra) => looks.extras?.includes(extra) ?? false,
    headWidth,
    headHeight,
    bodyWidth,
    bodyHeight,
    bodyTop,
    neck,
    neckHeight: bodyTop - 0.12 + neck,
    eyeHeight: (looks.eyes === 'top' ? 0.82 : 0.5) * headHeight,
    front: 0.53 * headWidth,
  };
}
