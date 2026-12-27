import * as THREE from 'three';
import type { World } from '../world/worlds';
import {
  heightAt,
  orient,
  shapePlanet,
  spotAt,
  TRACK_RADIUS,
  uprightAt,
  WAITING_SPOTS,
  type WaitingSpot,
} from './ground';
import { buildGroundCover, buildScenery, LANDMARKS, windmillSails } from './scenery';
import { ShapeBuilder, sceneTime, toyMesh, windyMaterial } from './shapes';

const RAIL_GAP = 0.5;
const SLEEPERS = 44;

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
    /** 1 where the darker color is water. */
    sea: { value: 0 },
    /** 1 where the ground glitters. */
    frost: { value: 0 },
    /** Quarter notes since the song began, and how many play: rings run out from the track. */
    beat: { value: 0 },
    band: { value: 0 },
    time: sceneTime,
  };
  private readonly ground = new THREE.Mesh(
    shapePlanet(new THREE.SphereGeometry(1, 128, 88)),
    createGroundMaterial(this.paint),
  );
  private readonly fixtures = toyMesh(new THREE.BufferGeometry());
  private readonly scenery = toyMesh(new THREE.BufferGeometry(), true, windyMaterial);
  private readonly cover = toyMesh(new THREE.BufferGeometry(), false, windyMaterial);
  private readonly building = toyMesh(new THREE.BufferGeometry());
  private readonly landmark = new THREE.Group();
  private readonly sails: THREE.Mesh;

  constructor() {
    this.ground.receiveShadow = true;
    this.sails = toyMesh(new ShapeBuilder().group({}, windmillSails).build());
    this.sails.position.set(0, 1.22, 0.5);
    this.landmark.add(this.building, this.sails);
    this.landmark.position.y = heightAt(0);
    this.landmark.scale.setScalar(1.3);
    this.group.add(this.ground, this.fixtures, this.scenery, this.cover, this.landmark);
  }

  /** `spots` are the places that get a waiting pad. */
  setWorld(world: World, spots: readonly WaitingSpot[] = WAITING_SPOTS): void {
    for (const mesh of [this.fixtures, this.scenery, this.cover, this.building]) {
      mesh.geometry.dispose();
    }
    this.paint.light.value.set(world.ground);
    this.paint.shade.value.set(world.groundShade);
    this.fixtures.geometry = buildFixtures(world, spots);
    this.scenery.geometry = buildScenery(world);
    this.building.geometry = new ShapeBuilder().group({}, LANDMARKS[world.scenery]).build();
    this.cover.geometry = buildGroundCover(world);
    this.paint.sea.value = world.scenery === 'beach' || world.scenery === 'ocean' ? 1 : 0;
    this.paint.frost.value = world.scenery === 'snow' || world.scenery === 'space' ? 1 : 0;
    this.sails.visible = world.scenery === 'meadow';
  }

  /** The part that touches land on. */
  get surface(): THREE.Mesh {
    return this.ground;
  }

  /** `band` is the share of seats that play, from 0 to 1. */
  update(seconds: number, beat: number, band: number, orbit: number): void {
    this.landmark.rotation.y = orbit;
    this.sails.rotation.z -= seconds * (0.7 + band * 1.6);
    this.paint.beat.value = beat;
    this.paint.band.value = THREE.MathUtils.damp(this.paint.band.value, band, 3, seconds);
  }
}

/** Paints the ground per pixel, so the coastline between its two colors stays crisp. */
function createGroundMaterial(
  paint: Record<string, { value: unknown }>,
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paint);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSpot;
        uniform vec3 light;
        uniform vec3 shade;
        uniform float sea;
        uniform float frost;
        uniform float beat;
        uniform float band;
        uniform float time;

        float hash3(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
                mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
                mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `
        vec3 p = vSpot;
        float swell = sea * 0.09 * sin(time * 0.9 + p.x * 0.8);
        float edge = p.y + swell + 0.5 * sin(p.x * 1.15 + p.z * 0.5)
          + 0.42 * sin(p.z * 1.4 - p.x * 0.7) + 0.16 * sin(p.x * 3.1 + 1.0);
        float width = fwidth(edge);
        float land = smoothstep(0.2 - width, 0.2 + width, edge);
        float shore = smoothstep(-0.36 - width, -0.36 + width, edge);

        // Two sizes of soft noise keep large areas from looking like plastic.
        float grain = noise3(p * 1.5) * 0.6 + noise3(p * 9.0) * 0.4;
        vec3 top = light * (0.9 + 0.13 * grain);
        top = mix(top, mix(light, vec3(1.0), 0.2), smoothstep(0.6, 0.72, noise3(p * 0.9 + 4.0)) * 0.4);
        vec3 low = shade * (0.92 + 0.16 * grain);
        diffuseColor.rgb = mix(low, mix(shade, light, 0.55), shore);
        diffuseColor.rgb = mix(diffuseColor.rgb, top, land);

        // Waves roll toward the beach and end in foam.
        float roll = fract(edge * 1.3 + 0.25 * noise3(p * 1.6) - time * 0.16);
        float crest = smoothstep(0.9, 0.96, roll) * smoothstep(1.0, 0.97, roll);
        float foam = smoothstep(0.1, 0.0, abs(edge - 0.2 - 0.05 * sin(time * 1.3 + p.x * 2.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), sea * max(crest * (1.0 - shore) * 0.5, foam * 0.75));

        // Every beat sends a ring of light over the ground, stronger with a bigger band.
        float t = fract(beat);
        float reach = abs(length(p.xz) - 3.75);
        float ring = smoothstep(0.3, 0.0, abs(reach - 0.45 - t * 2.3)) * (1.0 - t) * (1.0 - t);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.97, 0.78), ring * band * 0.6 * step(0.0, p.y));
        `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        outgoingLight += diffuseColor.rgb * rim * 0.5;
        float spark = step(0.9965, hash3(floor(vSpot * 26.0)))
          * pow(0.5 + 0.5 * sin(time * 2.4 + hash3(floor(vSpot * 26.0) + 3.0) * 60.0), 6.0);
        outgoingLight += vec3(spark) * (frost + sea * (1.0 - shore)) * 0.9;
        #include <opaque_fragment>
        `,
      );
  };
  return material;
}

function buildFixtures(world: World, spots: readonly WaitingSpot[]): THREE.BufferGeometry {
  const s = new ShapeBuilder();
  const flat = [Math.PI / 2, 0, 0] as const;
  // Track bed: a flat ring that follows the slope.
  for (const offset of [-0.52, -0.26, 0, 0.26, 0.52]) {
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
    s.box('#8a5a3b', [0.2, 0.08, 1.16], {
      at: [position.x, position.y, position.z],
      turn: [turn.x, turn.y, turn.z],
    });
  }
  const front = new THREE.Vector3(0, 0, 1);
  for (const { angle, distance } of spots) {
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
