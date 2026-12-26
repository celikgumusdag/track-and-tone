import type * as THREE from 'three';
import type { Animal } from '../../world/animals';
import type { Skin } from '../../world/skins';
import { ShapeBuilder } from '../shapes';
import { drawBody } from './body';
import { drawEyes, drawHead } from './head';
import { INSTRUMENT_MODELS } from './instruments';
import { drawGlasses, drawHat, drawOutfit } from './outfits';
import { proportionsOf, SIDES } from './shape';

/** Geometry for the parts that move on their own. */
export interface AnimalGeometry {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  eyes: THREE.BufferGeometry;
  arms: THREE.BufferGeometry;
  /** Where the head turns. */
  neckHeight: number;
  /** Middle of the eyes, relative to the neck. */
  eyeHeight: number;
}

export function buildAnimal(animal: Animal, skin: Skin): AnimalGeometry {
  const shape = proportionsOf(animal.looks);
  const tint = (color: THREE.Color): THREE.Color => color.offsetHSL(skin.hue, 0, 0);

  const body = new ShapeBuilder(tint);
  drawBody(body, shape);
  drawOutfit(body, skin, shape);

  const head = new ShapeBuilder(tint);
  drawHead(head, shape);
  drawHat(head, skin, shape);
  drawGlasses(head, skin, shape);

  const eyes = new ShapeBuilder();
  drawEyes(eyes, shape);

  const arms = new ShapeBuilder(tint);
  arms.group({ at: [0, 0.5 * shape.bodyHeight, 0.52 * shape.bodyWidth + 0.08] }, (group) => {
    INSTRUMENT_MODELS[animal.instrument](group);
    const { fur } = animal.looks;
    for (const side of SIDES) {
      if (shape.has('claws')) {
        group
          .hose(
            fur,
            [
              [side * 0.6, -0.02, -0.4],
              [side * 0.72, 0.14, -0.1],
              [side * 0.56, 0.12, 0.1],
            ],
            0.075,
          )
          .ball(fur, { at: [side * 0.52, 0.18, 0.14], scale: [0.2, 0.17, 0.13] })
          .cone(animal.looks.belly, 0.07, 0.2, {
            at: [side * 0.42, 0.34, 0.16],
            turn: [0, 0, side * 0.5],
          });
      } else {
        group
          .capsule(fur, 0.085, 0.24, {
            at: [side * 0.42, 0.08, -0.16],
            turn: [1.15, side * -0.35, side * 0.3],
          })
          .ball(fur, { at: [side * 0.35, 0.03, 0.04], scale: 0.115 }, 10);
      }
    }
  });

  return {
    body: body.build(),
    head: head.build(),
    eyes: eyes.build(),
    arms: arms.build(),
    neckHeight: shape.neckHeight,
    eyeHeight: shape.eyeHeight,
  };
}
