import * as THREE from 'three';

/** A flashing circle that says "touch here" without words. */
export class HintCircle {
  readonly mesh: THREE.Mesh;
  private readonly uniforms = { time: { value: 0 }, strength: { value: 0 } };
  private target: (() => { center: THREE.Vector3; size: number }) | null = null;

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
    this.mesh.visible = false;
  }

  get visible(): boolean {
    return this.target !== null;
  }

  /** Follows something that may be moving. */
  pointAt(target: () => { center: THREE.Vector3; size: number }): void {
    this.target = target;
  }

  hide(): void {
    this.target = null;
  }

  update(seconds: number, camera: THREE.Camera): void {
    const { time, strength } = this.uniforms;
    time.value += seconds;
    strength.value = THREE.MathUtils.damp(strength.value, this.target ? 1 : 0, 9, seconds);
    this.mesh.visible = strength.value > 0.02;
    if (!this.target) return;
    const { center, size } = this.target();
    this.mesh.position.copy(center);
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.scale.setScalar(size);
  }
}
