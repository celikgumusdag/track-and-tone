import * as THREE from 'three';
import type { World } from '../world/worlds';
import { heightAt, orient, shapePlanet, spotAt, TRACK_RADIUS, uprightAt } from './ground';
import { buildScenery, windmillSails } from './scenery';
import { ShapeBuilder, toyMesh } from './shapes';

const RAIL_GAP = 0.3;
const SLEEPERS = 44;

/** Where animals wait for the train: three in front of the track and three inside it. */
export const WAITING_SPOTS = [
  { angle: -0.68, distance: 5.35 },
  { angle: 0, distance: 5.45 },
  { angle: 0.68, distance: 5.35 },
  { angle: -1.7, distance: 2.0 },
  { angle: 0, distance: 1.75 },
  { angle: 1.7, distance: 2.0 },
] as const;

/** Top of a waiting pad. On the slope it sticks out far enough to be a whole disc. */
export function standingSpot(angle: number, distance: number) {
  const { position, normal } = spotAt(angle, distance);
  const up = uprightAt(normal);
  position.addScaledVector(normal, distance > TRACK_RADIUS ? 0.42 : 0.1);
  return { position, up };
}

/** The ball everything stands on: ground, track, waiting pads and scenery. */
export class Planet {
  readonly group = new THREE.Group();
  private readonly paint = {
    light: { value: new THREE.Color() },
    shade: { value: new THREE.Color() },
  };
  private readonly ground = new THREE.Mesh(
    shapePlanet(new THREE.SphereGeometry(1, 72, 48)),
    createGroundMaterial(this.paint),
  );
  private readonly fixtures = toyMesh(new THREE.BufferGeometry());
  private readonly scenery = toyMesh(new THREE.BufferGeometry());
  private readonly sails: THREE.Mesh;

  constructor() {
    this.ground.receiveShadow = true;
    this.sails = toyMesh(new ShapeBuilder().group({}, windmillSails).build());
    const { position, normal } = spotAt(Math.PI, 2.3);
    const up = uprightAt(normal, 0.35);
    this.sails.position
      .copy(position)
      .addScaledVector(up, 1.62)
      .add(new THREE.Vector3(0, 0, 0.64));
    this.sails.scale.setScalar(1.35);
    this.group.add(this.ground, this.fixtures, this.scenery, this.sails);
  }

  setWorld(world: World): void {
    for (const mesh of [this.fixtures, this.scenery]) mesh.geometry.dispose();
    this.paint.light.value.set(world.ground);
    this.paint.shade.value.set(world.groundShade);
    this.fixtures.geometry = buildFixtures(world);
    this.scenery.geometry = buildScenery(world);
    this.sails.visible = world.scenery === 'meadow';
  }

  update(seconds: number): void {
    this.sails.rotation.z -= seconds * 0.7;
  }
}

/** Paints the ground per pixel, so the coastline between its two colors stays crisp. */
function createGroundMaterial(paint: {
  light: { value: THREE.Color };
  shade: { value: THREE.Color };
}): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paint);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vSpot;\nuniform vec3 light;\nuniform vec3 shade;',
      )
      .replace(
        '#include <color_fragment>',
        `
        vec3 p = vSpot;
        float wave = 0.5 * sin(p.x * 1.15 + p.z * 0.5) + 0.42 * sin(p.z * 1.4 - p.x * 0.7)
          + 0.16 * sin(p.x * 3.1 + 1.0);
        float edge = p.y + wave;
        float width = fwidth(edge);
        diffuseColor.rgb = mix(shade, mix(shade, light, 0.55), smoothstep(-0.36 - width, -0.36 + width, edge));
        diffuseColor.rgb = mix(diffuseColor.rgb, light, smoothstep(0.2 - width, 0.2 + width, edge));
        float dapple = sin(p.x * 1.9 + sin(p.z * 1.3)) * sin(p.z * 2.1 + sin(p.x * 1.7));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(light, vec3(1.0), 0.16),
          smoothstep(0.72, 0.74, dapple) * smoothstep(0.6, 1.4, edge) * 0.55);
        `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        outgoingLight += diffuseColor.rgb * rim * 0.5;
        #include <opaque_fragment>
        `,
      );
  };
  return material;
}

function buildFixtures(world: World): THREE.BufferGeometry {
  const s = new ShapeBuilder();
  const flat = [Math.PI / 2, 0, 0] as const;
  // Track bed: a flat ring that follows the slope.
  for (const offset of [-0.42, -0.21, 0, 0.21, 0.42]) {
    const radius = TRACK_RADIUS + offset;
    s.ring(world.path, radius, 0.14, { at: [0, heightAt(radius) - 0.07, 0], turn: flat }, 1, 72);
  }
  for (const side of [-1, 1]) {
    const radius = TRACK_RADIUS + side * RAIL_GAP;
    s.ring('#7b8794', radius, 0.045, { at: [0, heightAt(radius) + 0.16, 0], turn: flat }, 1, 96);
  }
  for (let i = 0; i < SLEEPERS; i++) {
    const { position, normal } = spotAt((i / SLEEPERS) * Math.PI * 2, TRACK_RADIUS);
    const outward = new THREE.Vector3(position.x, 0, position.z);
    const turn = new THREE.Euler().setFromQuaternion(orient(normal, outward));
    position.addScaledVector(normal, 0.09);
    s.box('#8a5a3b', [0.18, 0.08, 0.92], {
      at: [position.x, position.y, position.z],
      turn: [turn.x, turn.y, turn.z],
    });
  }
  const front = new THREE.Vector3(0, 0, 1);
  for (const { angle, distance } of WAITING_SPOTS) {
    const { position, up } = standingSpot(angle, distance);
    const turn = new THREE.Euler().setFromQuaternion(orient(up, front));
    const at = [position.x, position.y, position.z] as const;
    s.group({ at, turn: [turn.x, turn.y, turn.z] }, (pad) => {
      pad
        .tube(world.path, 0.76, 0.62, 1.1, { at: [0, -0.63, 0] }, 28)
        .tube(world.ground, 0.72, 0.76, 0.1, { at: [0, -0.05, 0] }, 28);
    });
  }
  return s.build();
}
