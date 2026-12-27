import * as THREE from 'three';
import type { World } from '../world/worlds';
import { buildCloud } from './Clouds';
import type { Route } from './route';
import { createToyMaterial, ShapeBuilder } from './shapes';

/** Room for the longest route. */
const CAPACITY = 80;
const PIECE = 0.53;
/** This many pieces are popping up, or falling away, at the same time. */
const SOFT = 4;
/** Clouds along the way: share of the route, sideways, up and size. */
const CLOUDS = [
  { share: 0.28, side: -3.4, up: -2.2, size: 0.8 },
  { share: 0.45, side: 3.2, up: -2.8, size: 1.05 },
  { share: 0.62, side: -3.1, up: -2.4, size: 0.9 },
  { share: 0.76, side: 3.5, up: -1.9, size: 0.7 },
] as const;

/** The track that grows from one planet to the next, piece by piece. */
export class SkyTrack {
  readonly group = new THREE.Group();
  /** Its own material: switching one between single and repeated things costs time. */
  private readonly material = createToyMaterial(false);
  private readonly rails = this.createPieces(buildRails());
  private readonly bed = this.createPieces(buildBed());
  private readonly clouds: THREE.Mesh[];
  private pieces: { position: THREE.Vector3; turn: THREE.Quaternion }[] = [];

  constructor() {
    const cloud = buildCloud();
    const material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: '#ffffff',
      emissiveIntensity: 0.2,
    });
    this.clouds = CLOUDS.map(() => new THREE.Mesh(cloud, material));
    this.group.add(this.rails, this.bed, ...this.clouds);
    this.group.visible = false;
  }

  /** Number of pieces in the whole track. */
  get size(): number {
    return this.pieces.length;
  }

  /** The bed changes color on the way, from the old world's to the new one's. */
  plan(route: Route, from: World, to: World): void {
    const count = Math.min(CAPACITY, Math.round(route.length / PIECE));
    const basis = new THREE.Matrix4();
    const color = new THREE.Color();
    const target = new THREE.Color(to.path);
    this.pieces = Array.from({ length: count }, (_, i) => {
      const { position, normal, forward } = route.crossing(((i + 0.5) / count) * route.length);
      basis.makeBasis(normal.clone().cross(forward), normal, forward);
      this.bed.setColorAt(i, color.set(from.path).lerp(target, i / (count - 1)));
      return { position, turn: new THREE.Quaternion().setFromRotationMatrix(basis) };
    });
    if (this.bed.instanceColor) this.bed.instanceColor.needsUpdate = true;
    this.rails.count = count;
    this.bed.count = count;
    CLOUDS.forEach(({ share, side, up }, i) => {
      const { position, forward } = route.crossing(share * route.length);
      const across = forward
        .setY(0)
        .normalize()
        .cross(new THREE.Vector3(0, 1, 0));
      this.clouds[i]?.position
        .copy(position)
        .addScaledVector(across, side)
        .add(new THREE.Vector3(0, up, 0));
    });
    this.group.position.set(0, 0, 0);
    this.group.visible = true;
    this.show(0, 0);
  }

  /** Where the piece that is being laid is. */
  head(grown: number): THREE.Vector3 {
    const piece = this.pieces[Math.min(this.pieces.length - 1, Math.max(0, Math.floor(grown)))];
    return (piece?.position ?? new THREE.Vector3()).clone().add(this.group.position);
  }

  /** Shows the pieces between `gone` and `grown`, both counted in pieces. */
  show(grown: number, gone: number): void {
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const at = new THREE.Vector3();
    this.pieces.forEach(({ position, turn }, i) => {
      const come = THREE.MathUtils.clamp((grown - i) / SOFT, 0, 1);
      const go = THREE.MathUtils.clamp((gone - i) / SOFT, 0, 1);
      // Drops into place with a little too much swing, and falls away behind the train.
      const size = come >= 1 ? 1 : 1 - Math.exp(-5 * come) * Math.cos(come * 9);
      at.copy(position);
      at.y -= (1 - come) ** 2 * 1.2 + go ** 2 * 3;
      matrix.compose(at, turn, scale.setScalar(size * (1 - go)));
      this.rails.setMatrixAt(i, matrix);
      this.bed.setMatrixAt(i, matrix);
    });
    this.rails.instanceMatrix.needsUpdate = true;
    this.bed.instanceMatrix.needsUpdate = true;
    const { size: all } = this;
    CLOUDS.forEach(({ share, size }, i) => {
      const come = THREE.MathUtils.smoothstep(grown, share * all - 8, share * all);
      const go = THREE.MathUtils.smoothstep(gone, share * all, share * all + 10);
      this.clouds[i]?.scale.setScalar(Math.max(0.001, size * come * (1 - go)));
    });
  }

  hide(): void {
    this.group.visible = false;
  }

  private createPieces(geometry: THREE.BufferGeometry): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, this.material, CAPACITY);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

/** Same sizes as the round track; forward is +z. */
function buildRails(): THREE.BufferGeometry {
  const s = new ShapeBuilder().box('#8a5a3b', [1.16, 0.08, 0.2], { at: [0, 0.09, 0] });
  for (const side of [-1, 1]) {
    s.box('#7b8794', [0.09, 0.09, PIECE * 1.12], { at: [side * 0.5, 0.16, 0] }, 0.02);
  }
  return s.build();
}

function buildBed(): THREE.BufferGeometry {
  return new ShapeBuilder()
    .box('#ffffff', [1.3, 0.14, PIECE * 0.98], { at: [0, -0.02, 0] }, 0.05)
    .build();
}
