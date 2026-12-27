import * as THREE from 'three';

/** Reaches past every edge of the screen, wherever the circle is. */
const VEIL_SIZE = 80;

/** A flashing circle that says "touch here" without words. */
export class HintCircle {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh;
  /** Darkens everything around the circle a little. */
  private readonly veil: THREE.Mesh;
  private readonly uniforms = { time: { value: 0 }, strength: { value: 0 } };
  private readonly veilUniforms = { hole: { value: 0 }, strength: { value: 0 } };
  private target: (() => { center: THREE.Vector3; size: number }) | null = null;
  private veiled = false;
  private urgent = false;
  private urgency = 0;
  private bounce = 0;

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
          varying vec2 p;
          void main() {
            p = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float time;
          uniform float strength;
          varying vec2 p;
          float ring(float r, float at, float width) {
            float soft = fwidth(r) * 1.5;
            return smoothstep(at - width - soft, at - width, r) * smoothstep(at + width + soft, at + width, r);
          }
          void main() {
            float r = length(p);
            // Slow enough (1.4 per second) to be safe for eyes that dislike flicker.
            float flash = 0.5 + 0.5 * sin(time * 8.8);
            float wave = fract(time * 0.7);
            float main = ring(r, 0.68 + 0.05 * flash, 0.05);
            float outline = ring(r, 0.68 + 0.05 * flash, 0.078);
            float echo = ring(r, 0.7 + 0.28 * wave, 0.02) * (1.0 - wave);
            float glow = smoothstep(0.72, 0.2, r) * 0.2 * flash;
            vec3 color = mix(vec3(0.09, 0.2, 0.3), mix(vec3(1.0, 0.82, 0.2), vec3(1.0), flash), main);
            color = mix(color, vec3(1.0, 0.95, 0.7), step(outline, 0.001));
            float alpha = max(max(main * (0.65 + 0.35 * flash), outline * 0.75), max(echo * 0.9, glow));
            gl_FragColor = vec4(color, alpha * strength);
            if (gl_FragColor.a < 0.01) discard;
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    this.mesh.renderOrder = 8;
    this.veil = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.veilUniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
          varying vec2 p;
          void main() {
            p = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float hole;
          uniform float strength;
          varying vec2 p;
          void main() {
            float shade = smoothstep(hole * 0.75, hole * 2.2, length(p));
            gl_FragColor = vec4(0.03, 0.07, 0.2, shade * 0.27 * strength);
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    this.veil.renderOrder = 7;
    this.veil.scale.setScalar(VEIL_SIZE);
    this.group.add(this.veil, this.mesh);
    this.group.visible = false;
  }

  get visible(): boolean {
    return this.target !== null;
  }

  /** Follows something that may be moving. */
  pointAt(target: () => { center: THREE.Vector3; size: number }, veiled = false): void {
    this.target = target;
    this.veiled = veiled;
  }

  /** Pulses larger, for a child who has not reacted yet. */
  insist(urgent: boolean): void {
    this.urgent = urgent;
  }

  /** One jump that says "here, not there". */
  bump(): void {
    this.bounce = 1;
  }

  hide(): void {
    this.target = null;
  }

  update(seconds: number, camera: THREE.Camera): void {
    const { time, strength } = this.uniforms;
    time.value += seconds;
    strength.value = THREE.MathUtils.damp(strength.value, this.target ? 1 : 0, 9, seconds);
    const veil = this.veilUniforms.strength;
    veil.value = THREE.MathUtils.damp(veil.value, this.target && this.veiled ? 1 : 0, 6, seconds);
    this.urgency = THREE.MathUtils.damp(this.urgency, this.urgent ? 1 : 0, 4, seconds);
    this.bounce = Math.max(0, this.bounce - seconds * 2.2);
    this.group.visible = strength.value > 0.02 || veil.value > 0.02;
    if (!this.target) return;
    const { center, size } = this.target();
    const pulse = this.urgency * (0.16 + 0.1 * Math.sin(time.value * 4.4));
    this.group.position.copy(center);
    this.group.quaternion.copy(camera.quaternion);
    this.mesh.scale.setScalar(size * (1 + pulse + Math.sin(this.bounce * Math.PI) * 0.4));
    this.veilUniforms.hole.value = size / VEIL_SIZE;
  }
}
