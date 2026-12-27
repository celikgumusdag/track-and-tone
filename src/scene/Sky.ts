import * as THREE from 'three';
import type { World } from '../world/worlds';

interface Hour {
  /** Share of the play time that has passed. */
  at: number;
  /** Null means the world's own midday colors. */
  sky: readonly [string, string] | null;
  sun: string;
  sunPower: number;
  ambient: string;
  ambientGround: string;
  ambientPower: number;
  night: number;
}

/** The day follows the timer: when the stars come out, it is almost time to stop. */
const HOURS: readonly [Hour, ...Hour[]] = [
  {
    at: 0,
    sky: null,
    sun: '#fff4dc',
    sunPower: 2.35,
    ambient: '#e4f4ff',
    ambientGround: '#d9b98f',
    ambientPower: 0.88,
    night: 0,
  },
  {
    at: 0.5,
    sky: null,
    sun: '#fff0cf',
    sunPower: 2.35,
    ambient: '#e4f4ff',
    ambientGround: '#d9b98f',
    ambientPower: 0.85,
    night: 0,
  },
  {
    at: 0.72,
    sky: ['#f79a6b', '#ffe3a3'],
    sun: '#ffc98a',
    sunPower: 2.24,
    ambient: '#ffe6cf',
    ambientGround: '#c98f7a',
    ambientPower: 0.78,
    night: 0,
  },
  {
    at: 0.86,
    sky: ['#54489e', '#ff9c86'],
    sun: '#ff9d7a',
    sunPower: 1.51,
    ambient: '#e2cbf6',
    ambientGround: '#9d7dac',
    ambientPower: 0.82,
    night: 0.45,
  },
  {
    at: 1,
    sky: ['#151b4d', '#4a5bb0'],
    sun: '#d3dcff',
    sunPower: 1.51,
    ambient: '#b4c0ff',
    ambientGround: '#7173b8',
    ambientPower: 0.88,
    night: 1,
  },
];

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

const fragmentShader = `
  uniform vec3 top;
  uniform vec3 bottom;
  uniform vec2 sun;
  uniform vec2 moon;
  uniform float night;
  uniform float aspect;
  uniform float time;
  uniform float aurora;
  uniform float space;
  uniform float drift;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float stars(vec2 p) {
    vec2 cell = floor(p);
    vec2 inside = fract(p) - 0.5;
    float pick = hash(cell);
    vec2 offset = vec2(hash(cell + 7.1), hash(cell + 3.7)) - 0.5;
    float size = 0.03 + 0.06 * hash(cell + 1.3);
    float twinkle = 0.65 + 0.35 * sin(time * (1.0 + pick * 3.0) + pick * 40.0);
    return step(0.62, pick) * smoothstep(size, size * 0.7, length(inside - offset * 0.6)) * twinkle;
  }

  /** One falling star every few seconds, each on its own path. */
  float shootingStar(vec2 p, float offset) {
    float clock = time / 5.0 + offset;
    float turn = floor(clock);
    float t = fract(clock) * 5.0;
    if (t > 0.9) return 0.0;
    vec2 from = vec2((0.15 + 0.8 * hash(vec2(turn, offset))) * aspect, 0.72 + 0.25 * hash(vec2(offset, turn)));
    vec2 way = normalize(vec2(-0.8, -0.42));
    vec2 q = p - (from + way * t * 0.55);
    float behind = dot(q, -way);
    float beside = abs(dot(q, vec2(-way.y, way.x)));
    float tail = smoothstep(0.17, 0.0, behind) * step(0.0, behind);
    return tail * smoothstep(0.004, 0.0, beside * (1.0 + behind * 3.0)) * sin(t / 0.9 * 3.14159);
  }

  void main() {
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    vec3 color = mix(bottom, top, smoothstep(0.05, 0.95, vUv.y));

    vec2 ray = p - vec2(sun.x * aspect, sun.y);
    float toSun = length(ray);
    float angle = atan(ray.y, ray.x);
    float beams = smoothstep(0.1, 0.75, sin(angle * 12.0 + time * 0.22) * 0.5 + 0.5);
    color += vec3(1.0, 0.86, 0.5) * beams * 0.13 * exp(-toSun * 3.4) * (1.0 - night);
    color = mix(color, vec3(1.0, 0.82, 0.42), 0.42 * exp(-toSun * 7.0) * (1.0 - night));
    color = mix(color, vec3(1.0, 0.86, 0.36), smoothstep(0.057, 0.054, toSun) * smoothstep(0.3, 0.0, night));

    vec2 far = p + vec2(drift, 0.0);
    vec3 starry = vec3(1.0, 0.95, 0.8) * (stars(far * 14.0) + 0.7 * stars(far * 23.0 + 5.0));
    color += starry * max(night, space);
    color += vec3(1.0, 0.97, 0.86) * (shootingStar(p, 0.0) + shootingStar(p, 0.43)) * smoothstep(0.3, 0.8, night);

    float curtain = 0.74 + 0.05 * sin(p.x * 5.0 + time * 0.35) + 0.03 * sin(p.x * 11.0 - time * 0.5);
    float veil = smoothstep(curtain - 0.02, curtain + 0.03, vUv.y) * smoothstep(curtain + 0.24, curtain, vUv.y);
    vec3 glow = mix(vec3(0.15, 0.9, 0.6), vec3(0.5, 0.35, 0.95), smoothstep(0.0, 0.2, vUv.y - curtain));
    color += glow * veil * (0.65 + 0.35 * sin(p.x * 46.0 + time)) * aurora * max(0.16, night) * 0.75;

    vec2 m = vec2(moon.x * aspect, moon.y);
    float disc = smoothstep(0.057, 0.054, distance(p, m));
    float bite = smoothstep(0.052, 0.048, distance(p, m + vec2(0.026, 0.012)));
    color += vec3(0.95, 0.9, 0.7) * exp(-distance(p, m) * 9.0) * 0.14 * night;
    color = mix(color, vec3(1.0, 0.95, 0.76), disc * (1.0 - bite) * smoothstep(0.0, 0.4, night));

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Far enough for one planet. */
export const SHADOW_REACH = 8;
const SHADOW_BIAS = 0.05;

/** Background, sun and light, all driven by how much play time has passed. */
export class Sky {
  readonly group = new THREE.Group();
  private readonly uniforms = {
    top: { value: new THREE.Color() },
    bottom: { value: new THREE.Color() },
    sun: { value: new THREE.Vector2() },
    moon: { value: new THREE.Vector2() },
    night: { value: 0 },
    aspect: { value: 1 },
    time: { value: 0 },
    aurora: { value: 0 },
    space: { value: 0 },
    drift: { value: 0 },
  };
  private readonly sunLight = new THREE.DirectionalLight();
  private readonly ambient = new THREE.HemisphereLight();
  private midday: World['sky'] = ['#4db5e4', '#cdf0ea'];
  private orbit = 0;
  /** Shadows reach this far, compared to a single planet. */
  private span = 1;
  private progress = 0;

  constructor(shadowSize: number) {
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader,
        fragmentShader,
        depthWrite: false,
        depthTest: false,
      }),
    );
    backdrop.frustumCulled = false;
    backdrop.renderOrder = -10;

    const { shadow } = this.sunLight;
    this.sunLight.castShadow = true;
    shadow.mapSize.set(shadowSize, shadowSize);
    shadow.camera.left = -SHADOW_REACH;
    shadow.camera.right = SHADOW_REACH;
    shadow.camera.top = SHADOW_REACH;
    shadow.camera.bottom = -SHADOW_REACH;
    shadow.camera.near = 4;
    shadow.camera.far = 34;
    shadow.normalBias = SHADOW_BIAS;
    shadow.radius = 1.5;
    this.group.add(backdrop, this.sunLight, this.sunLight.target, this.ambient);
  }

  get night(): number {
    return this.uniforms.night.value;
  }

  setWorld(world: World): void {
    this.blendWorlds(world, world, 0);
  }

  /** The sky somewhere between two worlds. */
  blendWorlds(from: World, to: World, share: number): void {
    const color = (a: string, b: string): string =>
      `#${new THREE.Color(a).lerp(new THREE.Color(b), share).getHexString()}`;
    const mix = (value: (world: World) => number): number =>
      THREE.MathUtils.lerp(value(from), value(to), share);
    this.midday = [color(from.sky[0], to.sky[0]), color(from.sky[1], to.sky[1])];
    this.uniforms.space.value = mix((world) => world.stars ?? 0);
    this.uniforms.aurora.value = mix((world) => (world.scenery === 'snow' ? 1 : 0));
    this.setProgress(this.progress);
  }

  setAspect(aspect: number): void {
    this.uniforms.aspect.value = aspect;
  }

  /** Points the light at `center`, with shadows as far as `reach`. */
  light(center: THREE.Vector3, reach: number): void {
    this.group.position.copy(center);
    const span = reach / SHADOW_REACH;
    if (Math.abs(span - this.span) < 0.0005) return;
    this.span = span;
    const { camera } = this.sunLight.shadow;
    camera.left = -reach;
    camera.right = reach;
    camera.top = reach;
    camera.bottom = -reach;
    camera.near = 4 * span;
    camera.far = 34 * span;
    camera.updateProjectionMatrix();
    this.sunLight.shadow.normalBias = SHADOW_BIAS * span;
    this.placeSun();
  }

  /** Light and stars go along with the camera, so no side of the planet lies in the dark. */
  update(seconds: number, orbit: number): void {
    this.uniforms.time.value += seconds;
    // A full turn more or less is the same place, so the stars must not jump.
    const turned = orbit - this.orbit;
    this.uniforms.drift.value += Math.atan2(Math.sin(turned), Math.cos(turned)) * 0.35;
    this.orbit = orbit;
    this.group.rotation.y = orbit;
  }

  setProgress(progress: number): void {
    this.progress = progress;
    const later = HOURS.findIndex((hour) => hour.at >= progress);
    const to = HOURS[later === -1 ? HOURS.length - 1 : later] ?? HOURS[0];
    const from = HOURS[Math.max(0, (later === -1 ? HOURS.length - 1 : later) - 1)] ?? HOURS[0];
    const mix = to.at === from.at ? 0 : (progress - from.at) / (to.at - from.at);
    const blend = (a: number, b: number): number => a + (b - a) * mix;
    const color = (target: THREE.Color, a: string, b: string): void => {
      target.set(a).lerp(new THREE.Color(b), mix);
    };

    const { top, bottom, sun, moon, night } = this.uniforms;
    color(top.value, (from.sky ?? this.midday)[0], (to.sky ?? this.midday)[0]);
    color(bottom.value, (from.sky ?? this.midday)[1], (to.sky ?? this.midday)[1]);
    night.value = blend(from.night, to.night);
    const fall = progress / 0.84;
    sun.value.set(0.16 + 0.72 * fall, 0.9 - 0.62 * fall ** 2.6);
    moon.value.set(0.2, 0.42 + 0.42 * THREE.MathUtils.smoothstep(progress, 0.78, 1));

    color(this.sunLight.color, from.sun, to.sun);
    this.sunLight.intensity = blend(from.sunPower, to.sunPower);
    this.placeSun();
    color(this.ambient.color, from.ambient, to.ambient);
    color(this.ambient.groundColor, from.ambientGround, to.ambientGround);
    this.ambient.intensity = blend(from.ambientPower, to.ambientPower);
  }

  private placeSun(): void {
    const { progress } = this;
    this.sunLight.position.set(-6 + 10 * progress, 15 - 3 * progress, 8).multiplyScalar(this.span);
  }
}
