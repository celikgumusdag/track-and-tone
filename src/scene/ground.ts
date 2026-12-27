import * as THREE from 'three';

/** Radius of the planet in scene units. An animal is about two units tall. */
export const PLANET_RADIUS = 6;
/** The top half is flattened, so there is room to stand. */
const FLATNESS = 0.62;
/** Distance of the track from the planet's axis. */
export const TRACK_RADIUS = 3.75;

const UP = new THREE.Vector3(0, 1, 0);

/** Height of the upper surface at a distance from the axis. */
export function heightAt(distance: number): number {
  return FLATNESS * Math.sqrt(Math.max(0, PLANET_RADIUS ** 2 - distance ** 2));
}

export interface Spot {
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

/** A point on the upper half. Angle 0 faces the player and grows counterclockwise from above. */
export function spotAt(angle: number, distance: number): Spot {
  const x = Math.sin(angle) * distance;
  const z = Math.cos(angle) * distance;
  const y = heightAt(distance);
  const normal = new THREE.Vector3(x, y / FLATNESS ** 2, z).normalize();
  return { position: new THREE.Vector3(x, y, z), normal };
}

/** Halfway between "straight out of the ground" and "straight up", so faces stay visible. */
export function uprightAt(normal: THREE.Vector3, amount = 0.55): THREE.Vector3 {
  return normal.clone().lerp(UP, amount).normalize();
}

/** Orientation with the given up direction whose front points as far as possible toward `front`. */
export function orient(up: THREE.Vector3, front: THREE.Vector3): THREE.Quaternion {
  const z = front.clone().addScaledVector(up, -front.dot(up)).normalize();
  const x = up.clone().cross(z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
}

/** Squashes a unit sphere's vertices into the planet's shape. */
export function shapePlanet(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    position.setXYZ(
      i,
      position.getX(i) * PLANET_RADIUS,
      y * PLANET_RADIUS * (y > 0 ? FLATNESS : 0.94),
      position.getZ(i) * PLANET_RADIUS,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Where animals wait for the train: three in front, three inside the track, one
 * on each side and three behind the planet. A guided ride stops at five of them.
 */
export const WAITING_SPOTS = [
  { angle: -0.68, distance: 5.35 },
  { angle: 0, distance: 5.45 },
  { angle: 0.68, distance: 5.35 },
  { angle: 0, distance: 2.15 },
  { angle: 2.1, distance: 2.15 },
  { angle: -2.1, distance: 2.15 },
  { angle: -1.42, distance: 5.35 },
  { angle: 1.42, distance: 5.35 },
  { angle: Math.PI - 0.68, distance: 5.35 },
  { angle: Math.PI, distance: 5.45 },
  { angle: Math.PI + 0.68, distance: 5.35 },
] as const;

export type WaitingSpot = (typeof WAITING_SPOTS)[number];

/** Where the train stops on a guided ride, once around the planet. */
export const STATIONS = [1, 7, 8, 10, 6] as const;

/** Angle of a station, growing from stop to stop so the train never has to turn back. */
export function stationAngle(stop: number): number {
  const angle = WAITING_SPOTS[STATIONS[stop] ?? STATIONS[0]].angle;
  return angle < 0 ? angle + Math.PI * 2 : angle;
}
