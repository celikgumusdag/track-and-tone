import * as THREE from 'three';

/** Grows over the planet while a full train parades. */
export class Rainbow {
  readonly mesh: THREE.Mesh;
  private readonly uniforms = { grown: { value: 0 }, strength: { value: 0 } };

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.RingGeometry(6.6, 8.6, 96, 1, 0, Math.PI),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 spot;
          void main() {
            spot = position.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float grown;
          uniform float strength;
          varying vec2 spot;
          vec3 band(float t) {
            if (t < 1.0) return vec3(0.55, 0.36, 0.86);
            if (t < 2.0) return vec3(0.18, 0.6, 0.9);
            if (t < 3.0) return vec3(0.25, 0.75, 0.45);
            if (t < 4.0) return vec3(1.0, 0.83, 0.25);
            if (t < 5.0) return vec3(1.0, 0.58, 0.2);
            return vec3(0.93, 0.28, 0.24);
          }
          void main() {
            float across = (length(spot) - 6.6) / 2.0;
            float along = 1.0 - atan(spot.y, spot.x) / 3.14159;
            float edge = smoothstep(0.0, 0.04, across) * smoothstep(1.0, 0.96, across);
            float drawn = smoothstep(grown, grown - 0.06, along);
            vec3 color = pow(band(across * 6.0), vec3(2.2));
            gl_FragColor = vec4(color, edge * drawn * strength * 0.82);
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    this.mesh.visible = false;
  }

  update(seconds: number, shown: boolean, orbit: number): void {
    this.mesh.position.set(-4.2 * Math.sin(orbit), -0.6, -4.2 * Math.cos(orbit));
    this.mesh.rotation.y = orbit;
    const { grown, strength } = this.uniforms;
    if (shown) grown.value = Math.min(1.06, grown.value + seconds * 0.75);
    strength.value = THREE.MathUtils.damp(strength.value, shown ? 1 : 0, shown ? 8 : 1.6, seconds);
    this.mesh.visible = strength.value > 0.01;
    if (!this.mesh.visible) grown.value = 0;
  }
}
