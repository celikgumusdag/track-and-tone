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
    sunPower: 2.1,
    ambient: '#e4f4ff',
    ambientGround: '#d9b98f',
    ambientPower: 1.75,
    night: 0,
  },
  {
    at: 0.5,
    sky: null,
    sun: '#fff0cf',
    sunPower: 2.1,
    ambient: '#e4f4ff',
    ambientGround: '#d9b98f',
    ambientPower: 1.7,
    night: 0,
  },
  {
    at: 0.72,
    sky: ['#f79a6b', '#ffe3a3'],
    sun: '#ffc98a',
    sunPower: 2,
    ambient: '#ffe6cf',
    ambientGround: '#c98f7a',
    ambientPower: 1.55,
    night: 0,
  },
  {
    at: 0.86,
    sky: ['#54489e', '#ff9c86'],
    sun: '#ff9d7a',
    sunPower: 1.35,
    ambient: '#e2cbf6',
    ambientGround: '#9d7dac',
    ambientPower: 1.65,
    night: 0.45,
  },
  {
    at: 1,
    sky: ['#151b4d', '#4a5bb0'],
    sun: '#d3dcff',
    sunPower: 1.35,
    ambient: '#b4c0ff',
    ambientGround: '#7173b8',
    ambientPower: 1.75,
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

  void main() {
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    vec3 color = mix(bottom, top, smoothstep(0.05, 0.95, vUv.y));

    float toSun = distance(p, vec2(sun.x * aspect, sun.y));
    color = mix(color, vec3(1.0, 0.82, 0.42), 0.42 * exp(-toSun * 7.0) * (1.0 - night));
    color = mix(color, vec3(1.0, 0.86, 0.36), smoothstep(0.057, 0.054, toSun) * smoothstep(0.3, 0.0, night));

    vec3 starry = vec3(1.0, 0.95, 0.8) * (stars(p * 14.0) + 0.7 * stars(p * 23.0 + 5.0));
    color += starry * night;

    vec2 m = vec2(moon.x * aspect, moon.y);
    float disc = smoothstep(0.057, 0.054, distance(p, m));
    float bite = smoothstep(0.052, 0.048, distance(p, m + vec2(0.026, 0.012)));
    color += vec3(0.95, 0.9, 0.7) * exp(-distance(p, m) * 9.0) * 0.14 * night;
    color = mix(color, vec3(1.0, 0.95, 0.76), disc * (1.0 - bite) * smoothstep(0.0, 0.4, night));

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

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
  };
  private readonly sunLight = new THREE.DirectionalLight();
  private readonly ambient = new THREE.HemisphereLight();
  private midday: World['sky'] = ['#4db5e4', '#cdf0ea'];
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
    shadow.camera.left = -8;
    shadow.camera.right = 8;
    shadow.camera.top = 8;
    shadow.camera.bottom = -8;
    shadow.camera.near = 4;
    shadow.camera.far = 34;
    shadow.normalBias = 0.05;
    shadow.radius = 4;
    this.group.add(backdrop, this.sunLight, this.sunLight.target, this.ambient);
  }

  get night(): number {
    return this.uniforms.night.value;
  }

  setWorld(world: World): void {
    this.midday = world.sky;
    this.setProgress(this.progress);
  }

  setAspect(aspect: number): void {
    this.uniforms.aspect.value = aspect;
  }

  update(seconds: number): void {
    this.uniforms.time.value += seconds;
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
    this.sunLight.position.set(-6 + 10 * progress, 15 - 3 * progress, 8);
    color(this.ambient.color, from.ambient, to.ambient);
    color(this.ambient.groundColor, from.ambientGround, to.ambientGround);
    this.ambient.intensity = blend(from.ambientPower, to.ambientPower);
  }
}
