import * as THREE from 'three';
import type { Animal } from '../world/animals';
import { nextSkin, PLAIN, type Skin } from '../world/skins';
import { buildAnimal } from './animals/build';
import { orient } from './ground';
import { toyMesh } from './shapes';

export interface Pose {
  position: THREE.Vector3;
  up: THREE.Vector3;
  scale: number;
}

interface Hop {
  from: Pose;
  progress: number;
  seconds: number;
  height: number;
  /** Runs at the top of the jump. */
  onPeak: (() => void) | null;
  onLand: () => void;
}

const lerp = THREE.MathUtils.lerp;
const damp = THREE.MathUtils.damp;

/** One animal: its model, where it is and how it moves to the music. */
export class AnimalActor {
  readonly group = new THREE.Group();
  /** Where the animal belongs right now. Asked every frame, because the train keeps moving. */
  private home: () => Pose;
  private skin: Skin = PLAIN;
  private readonly body = toyMesh(new THREE.BufferGeometry());
  private readonly head = new THREE.Group();
  private readonly headMesh = toyMesh(new THREE.BufferGeometry());
  private readonly eyes = toyMesh(new THREE.BufferGeometry(), false);
  private readonly arms = toyMesh(new THREE.BufferGeometry());
  private hop: Hop | null = null;
  private pulse = 0;
  private spotlight = 0;
  private wave = 0;
  private nextBlink = 1 + Math.random() * 4;
  private blink = 0;
  private readonly phase = Math.random() * 10;

  constructor(
    readonly animal: Animal,
    home: () => Pose,
    skin: Skin = PLAIN,
  ) {
    this.home = home;
    this.head.add(this.headMesh, this.eyes);
    this.group.add(this.body, this.head, this.arms);
    this.wear(skin);
  }

  get id(): string {
    return this.animal.id;
  }

  get hopping(): boolean {
    return this.hop !== null;
  }

  /** Middle of the animal, for touches and particles. */
  center(): THREE.Vector3 {
    return this.group.localToWorld(new THREE.Vector3(0, 0.95, 0));
  }

  top(): THREE.Vector3 {
    return this.group.localToWorld(new THREE.Vector3(0, 2.1, 0.2));
  }

  changeClothes(): void {
    this.wear(nextSkin(this.skin));
  }

  /** Jumps to a new home, which may be moving. */
  hopTo(home: () => Pose, options: { onLand: () => void; onPeak?: () => void }): void {
    this.hop = {
      from: this.currentPose(),
      progress: 0,
      seconds: 0.72,
      height: 2.5,
      onPeak: options.onPeak ?? null,
      onLand: options.onLand,
    };
    this.home = home;
  }

  /** Moves without a jump. */
  moveTo(home: () => Pose): void {
    this.hop = null;
    this.home = home;
  }

  /** Reacts to a note it just played. */
  play(strength: number, solo: boolean): void {
    this.pulse = Math.max(this.pulse, strength);
    if (solo) this.spotlight = 1;
  }

  /** Jumps up and down to be noticed. */
  callAttention(): void {
    this.wave = 1;
  }

  update(seconds: number, time: number, beat: number, facing: THREE.Vector3, sleepy: number): void {
    const home = this.home();
    let { position, scale } = home;
    let up = home.up;
    let flip = 0;
    let stretch = 0;

    if (this.hop) {
      const { hop } = this;
      hop.progress = Math.min(1, hop.progress + seconds / hop.seconds);
      const t = hop.progress;
      const arc = 4 * t * (1 - t);
      position = hop.from.position.clone().lerp(position, t);
      position.y += arc * hop.height;
      up = hop.from.up.clone().lerp(up, t).normalize();
      scale = lerp(hop.from.scale, scale, t);
      flip = THREE.MathUtils.smootherstep(t, 0.1, 0.9) * Math.PI * 2;
      stretch = Math.cos(t * Math.PI * 2) * 0.16;
      if (t >= 0.5 && hop.onPeak) {
        hop.onPeak();
        hop.onPeak = null;
      }
      if (t >= 1) {
        this.hop = null;
        this.pulse = 1.4;
        hop.onLand();
      }
    }

    this.pulse = damp(this.pulse, 0, 9, seconds);
    this.spotlight = Math.max(0, this.spotlight - seconds * 1.2);
    this.wave = Math.max(0, this.wave - seconds * 0.6);
    const sway = Math.sin(beat * Math.PI + this.phase) * 0.05;
    const jump = Math.abs(Math.sin(this.wave * Math.PI * 4)) * this.wave * 0.55;
    const breathe = Math.sin(time * 2.2 + this.phase) * 0.012;
    const squash = this.pulse * 0.11 - stretch;
    const grow = 1 + this.spotlight * 0.13;

    this.group.position.copy(position).addScaledVector(up, jump);
    this.group.quaternion.copy(orient(up, facing));
    this.group.rotateX(-flip);
    this.group.rotateZ(sway);
    this.group.scale
      .set(1 + squash * 0.7, 1 - squash + breathe, 1 + squash * 0.7)
      .multiplyScalar(scale * grow);

    this.head.rotation.set(
      -0.14 + this.pulse * 0.16 + sleepy * 0.3,
      Math.sin(time * 0.7 + this.phase) * 0.16 * (1 - sleepy),
      -sway * 1.6 + Math.sin(beat * Math.PI * 0.5) * 0.04,
    );
    this.arms.position.y = this.pulse * 0.13 + this.spotlight * 0.06;
    this.arms.rotation.x = -this.pulse * 0.22;
    this.updateEyes(seconds, sleepy);
  }

  dispose(): void {
    for (const mesh of [this.body, this.headMesh, this.eyes, this.arms]) mesh.geometry.dispose();
    this.group.removeFromParent();
  }

  private updateEyes(seconds: number, sleepy: number): void {
    this.nextBlink -= seconds;
    if (this.nextBlink <= 0) {
      this.nextBlink = 1.8 + Math.random() * 4;
      this.blink = 1;
    }
    this.blink = Math.max(0, this.blink - seconds * 7);
    const open = 1 - Math.sin(this.blink * Math.PI) * 0.92;
    this.eyes.scale.y = Math.max(0.1, open * (1 - sleepy * 0.85));
  }

  private currentPose(): Pose {
    return {
      position: this.group.position.clone(),
      up: new THREE.Vector3(0, 1, 0).applyQuaternion(this.group.quaternion),
      scale: this.group.scale.x,
    };
  }

  private wear(skin: Skin): void {
    this.skin = skin;
    const geometry = buildAnimal(this.animal, skin);
    for (const [mesh, part] of [
      [this.body, geometry.body],
      [this.headMesh, geometry.head],
      [this.eyes, geometry.eyes],
      [this.arms, geometry.arms],
    ] as const) {
      mesh.geometry.dispose();
      mesh.geometry = part;
    }
    this.head.position.y = geometry.neckHeight;
    this.eyes.position.y = geometry.eyeHeight;
  }
}
