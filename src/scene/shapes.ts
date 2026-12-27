import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Vec3 = readonly [x: number, y: number, z: number];

export interface Placement {
  at?: Vec3;
  /** Euler angles in radians. */
  turn?: Vec3;
  scale?: Vec3 | number;
}

/**
 * Collects simple colored shapes and merges them into one geometry, so a whole
 * bear or tree costs a single draw call.
 */
export class ShapeBuilder {
  private readonly parts: THREE.BufferGeometry[] = [];

  /** Applied to every color, for skins that shift the fur a little. */
  constructor(private readonly tint: (color: THREE.Color) => THREE.Color = (color) => color) {}

  ball(color: string, placement: Placement = {}, detail = 20): this {
    return this.add(new THREE.SphereGeometry(1, detail, Math.ceil(detail * 0.7)), color, placement);
  }

  /** The upper part of a ball, open below. */
  dome(color: string, placement: Placement = {}, part = 0.5): this {
    const geometry = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * part);
    return this.add(geometry, color, placement);
  }

  box(color: string, size: Vec3, placement: Placement = {}, radius = 0.06): this {
    const limit = Math.min(...size) / 2;
    const geometry = new RoundedBoxGeometry(...size, 4, Math.min(radius, limit * 0.98));
    return this.add(geometry, color, placement);
  }

  tube(
    color: string,
    top: number,
    bottom: number,
    height: number,
    placement: Placement = {},
    sides = 22,
  ): this {
    return this.add(new THREE.CylinderGeometry(top, bottom, height, sides), color, placement);
  }

  cone(color: string, radius: number, height: number, placement: Placement = {}, sides = 16): this {
    return this.add(new THREE.ConeGeometry(radius, height, sides), color, placement);
  }

  capsule(color: string, radius: number, length: number, placement: Placement = {}): this {
    return this.add(new THREE.CapsuleGeometry(radius, length, 6, 14), color, placement);
  }

  ring(
    color: string,
    radius: number,
    thickness: number,
    placement: Placement = {},
    arc = 1,
    segments = 32,
  ): this {
    const geometry = new THREE.TorusGeometry(radius, thickness, 9, segments, Math.PI * 2 * arc);
    return this.add(geometry, color, placement);
  }

  /** A bent tube through the given points. */
  hose(color: string, points: readonly Vec3[], radius: number, placement: Placement = {}): this {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return this.add(new THREE.TubeGeometry(curve, points.length * 6, radius, 11), color, placement);
  }

  /** Shapes that are drawn with a given shift, turn and scale as a group. */
  group(placement: Placement, draw: (shapes: ShapeBuilder) => void): this {
    const inner = new ShapeBuilder(this.tint);
    draw(inner);
    const matrix = toMatrix(placement);
    for (const part of inner.parts) this.parts.push(part.applyMatrix4(matrix));
    return this;
  }

  build(): THREE.BufferGeometry {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    return merged;
  }

  private add(geometry: THREE.BufferGeometry, color: string, placement: Placement): this {
    // Merging needs an index on every part; sharing corners keeps detailed models light.
    const flat = geometry;
    if (!flat.index) {
      const { count } = flat.getAttribute('position');
      flat.setIndex(Array.from({ length: count }, (_, i) => i));
    }
    flat.deleteAttribute('uv');
    flat.applyMatrix4(toMatrix(placement));
    const { r, g, b } = this.tint(new THREE.Color(color));
    const count = flat.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(flat);
    return this;
  }
}

function toMatrix({ at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: Placement): THREE.Matrix4 {
  const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
    new THREE.Vector3(...size),
  );
}

/** Seconds since the start, shared by every material that moves. */
export const sceneTime = { value: 0 };

export function createToyMaterial(windy: boolean): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
  material.customProgramCacheKey = () => `toy-${windy}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = sceneTime;
    if (windy) {
      // Trees and grass outside the track bend a little; houses inside it stand still.
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float time;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float reach = length(position.xz);
          float lift = max(0.0, position.y - 0.62 * sqrt(max(0.0, 36.0 - reach * reach)));
          float gust = sin(time * 1.7 + position.x * 0.9) + 0.4 * sin(time * 3.9 + position.z * 2.0);
          transformed.x += step(4.5, reach) * gust * 0.055 * lift * lift;`,
        );
    }
    // A soft light along the edges gives the look of lacquered wood.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.8);
      outgoingLight += diffuseColor.rgb * rim * 0.38 + vec3(rim * 0.05);
      #include <opaque_fragment>
      `,
    );
  };
  return material;
}

/** Shared by everything solid, so it costs one shader. */
export const toyMaterial = createToyMaterial(false);
export const windyMaterial = createToyMaterial(true);

/** Soft studio light for reflections: a bright sky, a warm floor and two window panes. */
export function createReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying float height;
        void main() {
          height = normalize(position).y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying float height;
        void main() {
          vec3 color = mix(vec3(0.5, 0.42, 0.34), vec3(0.55, 0.75, 0.95), smoothstep(-0.25, 0.35, height));
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    }),
  );
  room.add(shell);
  for (const [x, y, z, width] of [
    [-9, 11, 9, 8],
    [11, 7, 4, 4],
  ] as const) {
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 7),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.8, 6.2), side: THREE.DoubleSide }),
    );
    pane.position.set(x, y, z);
    pane.lookAt(0, 0, 0);
    room.add(pane);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
}

export function toyMesh(
  geometry: THREE.BufferGeometry,
  shadow = true,
  material: THREE.Material = toyMaterial,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}
