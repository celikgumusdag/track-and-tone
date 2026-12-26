import * as THREE from 'three';
import type { AudioEngine } from '../audio/AudioEngine';
import type { Orchestra } from '../audio/Orchestra';
import { AnimalActor, type Pose } from '../scene/AnimalActor';
import { Balloon } from '../scene/Balloon';
import { Clouds } from '../scene/Clouds';
import { Particles } from '../scene/Particles';
import { Planet, standingSpot, WAITING_SPOTS } from '../scene/Planet';
import { Sky } from '../scene/Sky';
import { Sprouts } from '../scene/Sprouts';
import { type Cover, NOTHING_COVERED, Stage } from '../scene/Stage';
import { Train } from '../scene/Train';
import { ALL_ANIMALS, type Animal, ROSTERS } from '../world/animals';
import { nextSkin, PLAIN } from '../world/skins';
import { SEAT_COUNT, WORLDS, type World } from '../world/worlds';
import { Seats } from './Seats';

const CONFETTI = ['#e5412d', '#ffc93c', '#13a08c', '#2d9cdb', '#8b5bd1', '#ff7fa8'] as const;
const WAITING_SIZE = 0.98;
const RIDING_SIZE = 0.8;
const TRAIN_SPEED = 0.26;
const PARADE_SPEED = 0.5;
const PARADE_SECONDS = 9;
/** Seconds without a touch before an animal asks for attention. */
const HINT_AFTER = 7;
const TRAVEL_SECONDS = 1.7;
/** Fingers of small children land near, not on, what they aim for. */
const MIN_TOUCH_RADIUS = 46;
const TRAIL_STEP = 42;

type Mode = 'attract' | 'play' | 'frozen';

/** The toy itself: animals, train and planet, and what happens when they are touched. */
export class Game {
  private readonly stage: Stage;
  private readonly sky: Sky;
  private readonly planet = new Planet();
  private readonly train = new Train();
  private readonly particles = new Particles();
  private readonly sprouts = new Sprouts();
  private readonly balloon = new Balloon();
  private readonly clouds = new Clouds();
  private readonly actors = new Map<string, AnimalActor>();
  private readonly seats = new Seats(SEAT_COUNT);
  private readonly fingers = new Map<number, THREE.Vector2>();
  private mode: Mode = 'attract';
  private worldIndex = 0;
  private progress = 0;
  private idle = 0;
  private parade = 0;
  private nextFirework = 0;
  private nextSteam = 0;
  private nextWeather = 0;
  private travel: { progress: number; swapped: boolean } | null = null;
  private speed = TRAIN_SPEED;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly audio: AudioEngine,
    private readonly orchestra: Orchestra,
  ) {
    this.sky = new Sky(Math.min(window.screen.width, window.screen.height) > 700 ? 2048 : 1024);
    this.stage = new Stage(
      canvas,
      (seconds, time) => this.update(seconds, time),
      (aspect, pixels) => {
        this.sky.setAspect(aspect);
        this.particles.setScale(pixels);
      },
    );
    this.stage.scene.add(
      this.sky.group,
      this.clouds.group,
      this.planet.group,
      this.train.group,
      this.sprouts.mesh,
      this.balloon.group,
      this.particles.points,
    );
    this.stage.resize();
    this.showWorld(0);
  }

  /** A quiet preview behind the grown-ups' screen. */
  attract(cover: Cover): void {
    this.mode = 'attract';
    this.fingers.clear();
    this.setProgress(0);
    this.stage.cover(cover);
    if (this.seats.riders.length === 0) {
      for (const animal of ROSTERS[this.world.id].slice(0, 3)) this.seatAtOnce(animal);
    }
    this.stage.start();
  }

  /** Tells the camera which part of the screen the grown-ups' ticket hides. */
  cover(cover: Cover): void {
    this.stage.cover(cover);
  }

  /** Everyone gets off, the sun rises and the music starts. */
  play(): void {
    this.mode = 'play';
    this.idle = HINT_AFTER - 2;
    this.parade = 0;
    this.travel = null;
    this.planet.group.scale.setScalar(1);
    this.planet.group.rotation.y = 0;
    this.seats.clear();
    this.showWorld(Math.floor(Math.random() * WORLDS.length));
    this.setProgress(0);
    this.stage.cover(NOTHING_COVERED);
    this.stage.start();
    this.orchestra.start();
    this.audio.playEffect('whistle', { gain: 0.35 });
    this.train.joltEngine();
  }

  /** Pauses a ride while a grown-up answers the question. */
  hold(): void {
    this.mode = 'frozen';
    this.fingers.clear();
    this.stage.freeze();
  }

  /** Back to a ride that was only on hold. */
  resume(): void {
    this.mode = 'play';
    this.idle = 0;
    this.stage.cover(NOTHING_COVERED);
    this.stage.start();
  }

  /** Stops everything at once, on the last picture. */
  freeze(): void {
    this.mode = 'frozen';
    this.fingers.clear();
    this.orchestra.stop();
    this.stage.freeze();
  }

  /** Share of the play time that has passed; moves the sun. */
  setProgress(progress: number): void {
    this.progress = progress;
    this.sky.setProgress(progress);
    this.audio.setDusk(THREE.MathUtils.smoothstep(progress, 0.8, 1));
  }

  pointerDown(id: number, x: number, y: number): void {
    if (this.mode !== 'play') return;
    this.idle = 0;
    this.fingers.set(id, new THREE.Vector2(x, y));
    this.touch(x, y);
  }

  pointerMove(id: number, x: number, y: number): void {
    const from = this.fingers.get(id);
    if (this.mode !== 'play' || !from) return;
    if (from.distanceTo(new THREE.Vector2(x, y)) < TRAIL_STEP) return;
    from.set(x, y);
    this.idle = 0;
    this.paint(x, y, 2);
  }

  pointerUp(id: number): void {
    this.fingers.delete(id);
  }

  /** What is on the planet right now, for tests and for tuning. */
  inspect(): {
    mode: Mode;
    world: string;
    riders: readonly string[];
    waiting: { id: string; x: number; y: number }[];
    balloon: { x: number; y: number };
  } {
    const spot = (point: THREE.Vector3) => {
      const { x, y } = this.stage.toScreen(point);
      return { x, y };
    };
    return {
      mode: this.mode,
      world: this.world.id,
      riders: this.seats.riders,
      waiting: [...this.actors.values()]
        .filter((actor) => this.seats.indexOf(actor.id) < 0)
        .map((actor) => ({ id: actor.id, ...spot(actor.center()) })),
      balloon: spot(this.balloon.center()),
    };
  }

  private get world(): World {
    return WORLDS[this.worldIndex] ?? (WORLDS[0] as World);
  }

  private pan(point: THREE.Vector3): number {
    return THREE.MathUtils.clamp(point.clone().project(this.stage.camera).x * 0.7, -0.8, 0.8);
  }

  // Touches

  private touch(x: number, y: number): void {
    const finger = new THREE.Vector2(x, y);
    const reach = (point: THREE.Vector3, units: number): number => {
      const radius = Math.max(MIN_TOUCH_RADIUS, this.stage.unitAt(point) * units);
      return this.stage.toScreen(point).distanceTo(finger) / radius;
    };

    const targets: { distance: number; run: () => void }[] = [];
    if (!this.travel) {
      for (const actor of this.actors.values()) {
        if (actor.hopping) continue;
        targets.push({ distance: reach(actor.center(), 1.15), run: () => this.toggle(actor) });
      }
      const size = this.balloon.group.scale.x;
      targets.push({
        distance: reach(this.balloon.center(), 1.5 * size),
        run: () => this.startTravel(),
      });
    }
    // The engine is bigger than it is important, so animals next to it win.
    targets.push({
      distance: reach(this.train.enginePosition(), 0.95) + 0.12,
      run: () => this.whistle(),
    });

    targets.sort((a, b) => a.distance - b.distance);
    const [closest] = targets;
    if (closest && closest.distance < 1) closest.run();
    else this.paint(x, y, 7);
  }

  private toggle(actor: AnimalActor): void {
    if (this.seats.indexOf(actor.id) >= 0) this.getOff(actor);
    else this.getOn(actor);
  }

  private getOn(actor: AnimalActor): void {
    const { seat, evicted } = this.seats.board(actor.id);
    const leaving = evicted ? this.actors.get(evicted) : undefined;
    if (leaving) this.sendHome(leaving);

    this.greet(actor);
    actor.hopTo(this.seatPose(seat), {
      onLand: () => {
        if (this.mode === 'frozen') return;
        this.audio.playEffect('land', { gain: 0.4, pan: this.pan(actor.center()) });
        this.train.joltWagon(seat);
        this.particles.burst({
          kind: ['star', 'note', 'pair'],
          at: actor.top(),
          color: CONFETTI,
          count: 9,
          speed: 2.6,
          gravity: 2,
          size: 0.55,
        });
        this.updatePlayers(actor.id);
        if (this.seats.full) this.startParade();
      },
    });
  }

  private getOff(actor: AnimalActor): void {
    this.seats.leave(actor.id);
    this.greet(actor);
    this.sendHome(actor);
  }

  private greet(actor: AnimalActor): void {
    const pan = this.pan(actor.center());
    this.audio.playCall(actor.id, actor.animal.call, pan);
    this.audio.playEffect('hop', { gain: 0.22, pan });
    this.particles.burst({
      kind: 'heart',
      at: actor.top(),
      color: '#ff5d7a',
      count: 3,
      speed: 0.9,
      drift: new THREE.Vector3(0, 1.4, 0),
      size: 0.5,
    });
  }

  /** Back to the planet with new clothes, or out of sight when home is in another world. */
  private sendHome(actor: AnimalActor): void {
    this.updatePlayers();
    const spot = this.homeSpot(actor.animal);
    const seat = actor.group.position.clone();
    const away = (): Pose => ({ position: seat, up: new THREE.Vector3(0, 1, 0), scale: 0.01 });
    actor.hopTo(spot ?? away, {
      onPeak: () => {
        actor.changeClothes();
        this.particles.burst({
          kind: 'star',
          at: actor.center(),
          color: ['#ffd23f', '#ffffff'],
          count: 10,
          speed: 2.4,
        });
      },
      onLand: () => {
        if (!spot) this.remove(actor);
        else if (this.mode === 'play') this.audio.playEffect('land', { gain: 0.25 });
      },
    });
  }

  private whistle(): void {
    this.train.joltEngine();
    this.audio.playEffect('whistle', { gain: 0.4, pan: this.pan(this.train.enginePosition()) });
    const { position } = this.train.chimney();
    this.particles.burst({
      kind: 'puff',
      at: position,
      color: '#ffffff',
      count: 9,
      speed: 1.2,
      drift: new THREE.Vector3(0, 2.4, 0),
      size: 0.9,
      growth: 2.2,
    });
    this.particles.burst({ kind: ['note', 'pair'], at: position, color: CONFETTI, count: 4 });
  }

  /** Any touch that hits nothing special still leaves something nice. */
  private paint(x: number, y: number, count: number): void {
    const { width, height } = this.stage.size;
    this.orchestra.playTouch(1 - y / height, (x / width) * 1.4 - 0.7);
    const [hit] = this.stage
      .rayAt(x, y)
      .intersectObject(this.planet.group.children[0] as THREE.Mesh);
    if (hit) {
      const { point } = hit;
      const normal = hit.face?.normal ?? new THREE.Vector3(0, 1, 0);
      this.sprouts.grow(point, normal);
      this.particles.burst({
        kind: ['petal', 'note'],
        at: point.clone().addScaledVector(normal, 0.3),
        color: CONFETTI,
        count,
        speed: 2,
        gravity: 1.6,
        size: 0.36,
      });
    } else {
      this.particles.burst({
        kind: ['star', 'note', 'star'],
        at: this.stage.pointAt(x / width, y / height, this.stage.distance - 6),
        color: ['#ffd23f', '#ffffff', '#ff7fa8'],
        count,
        speed: 1.7,
        gravity: 0.8,
        size: 0.5,
      });
    }
  }

  // Moments

  private startParade(): void {
    this.parade = PARADE_SECONDS;
    this.nextFirework = 0;
    this.audio.playEffect('twinkle', { gain: 0.35 });
  }

  private startTravel(): void {
    this.travel = { progress: 0, swapped: false };
    this.audio.playEffect('whoosh', { gain: 0.5 });
    this.audio.playEffect('twinkle', { gain: 0.3 });
    this.balloon.flyAway();
  }

  private updateTravel(seconds: number): void {
    const { travel } = this;
    if (!travel) return;
    travel.progress = Math.min(1, travel.progress + seconds / TRAVEL_SECONDS);
    const t = travel.progress;
    const shrink = Math.abs(Math.cos(t * Math.PI)) ** 0.7;
    const size = Math.max(0.04, shrink);
    this.planet.group.scale.setScalar(size);
    this.planet.group.rotation.y = THREE.MathUtils.smootherstep(t, 0, 1) * Math.PI * 4;
    this.sprouts.mesh.scale.setScalar(size);
    if (t >= 0.5 && !travel.swapped) {
      travel.swapped = true;
      this.particles.burst({
        kind: ['puff', 'star'],
        at: new THREE.Vector3(0, 3, 3),
        color: ['#ffffff', this.world.sky[1], '#ffd75e'],
        count: 46,
        speed: 7,
        size: 1.5,
        growth: 1.7,
        life: 1.2,
      });
      this.showWorld((this.worldIndex + 1) % WORLDS.length);
      this.orchestra.start();
    }
    if (t >= 1) {
      this.travel = null;
      this.planet.group.rotation.y = 0;
    }
  }

  /** Builds a world around whoever is on the train. */
  private showWorld(index: number): void {
    this.worldIndex = index;
    const { world } = this;
    this.planet.setWorld(world);
    this.sprouts.setWorld(world);
    this.sprouts.mesh.scale.setScalar(1);
    this.sky.setWorld(world);
    this.balloon.setNextWorld(WORLDS[(index + 1) % WORLDS.length] ?? world);

    const riders = new Set(this.seats.riders);
    for (const actor of [...this.actors.values()]) {
      if (!riders.has(actor.id)) this.remove(actor);
    }
    for (const animal of ROSTERS[world.id]) {
      const home = this.homeSpot(animal);
      if (!riders.has(animal.id) && home) this.add(animal, home);
    }
    this.orchestra.load(world.id, this.onStage());
    this.updatePlayers();
  }

  // Animals

  private onStage(): Animal[] {
    return [...this.actors.values()].map((actor) => actor.animal);
  }

  private add(animal: Animal, home: () => Pose): AnimalActor {
    const skin = Math.random() < 0.6 ? nextSkin(PLAIN) : PLAIN;
    const actor = new AnimalActor(animal, home, skin);
    this.actors.set(animal.id, actor);
    this.stage.scene.add(actor.group);
    return actor;
  }

  private remove(actor: AnimalActor): void {
    actor.dispose();
    this.actors.delete(actor.id);
  }

  private seatAtOnce(animal: Animal): void {
    const { seat } = this.seats.board(animal.id);
    const actor = this.actors.get(animal.id) ?? this.add(animal, this.seatPose(seat));
    actor.moveTo(this.seatPose(seat));
  }

  private seatPose(index: number): () => Pose {
    return () => ({ ...this.train.seat(index), scale: RIDING_SIZE });
  }

  private homeSpot(animal: Animal): (() => Pose) | null {
    const spot = WAITING_SPOTS[ROSTERS[this.world.id].indexOf(animal)];
    if (!spot) return null;
    const { position, up } = standingSpot(spot.angle, spot.distance);
    return () => ({
      position: position.clone().multiplyScalar(this.planet.group.scale.x),
      up,
      scale: WAITING_SIZE * this.planet.group.scale.x,
    });
  }

  private updatePlayers(newcomerId?: string): void {
    const players = this.seats.riders.flatMap((id) => {
      const animal = ALL_ANIMALS.find((item) => item.id === id);
      // An animal that is still in the air joins when it lands.
      const inTheAir = id !== newcomerId && this.actors.get(id)?.hopping;
      return animal && !inTheAir ? [animal] : [];
    });
    this.orchestra.setPlayers(players, newcomerId);
  }

  // Every frame

  private update(seconds: number, time: number): void {
    const playing = this.mode === 'play';
    const beat = playing ? this.orchestra.beatPosition : time * 1.5;
    if (playing) {
      this.updateHints(seconds);
      this.updateParade(seconds);
      this.updateTravel(seconds);
      this.showBeats();
    }

    const wanted = this.parade > 0 ? PARADE_SPEED : TRAIN_SPEED;
    this.speed = THREE.MathUtils.damp(this.speed, wanted, 2, seconds);
    this.train.update(seconds, this.speed, beat);
    this.updateSteam(seconds);
    this.updateWeather(seconds);
    this.planet.update(seconds);
    this.sky.update(seconds);
    this.clouds.update(time, this.sky.night);
    this.sprouts.update(seconds);
    this.particles.update(seconds);

    const sleepy = THREE.MathUtils.smoothstep(this.progress, 0.9, 1);
    for (const actor of [...this.actors.values()]) {
      actor.update(seconds, time, beat, this.stage.facing, sleepy);
      if (playing) this.audio.setPan(actor.id, this.pan(actor.group.position));
    }

    const { width, height } = this.stage.size;
    const tall = height > width;
    const anchor = this.stage.pointAt(
      tall ? 0.8 : 0.13,
      tall ? 0.19 : 0.36,
      this.stage.distance - 4,
    );
    const wantedPixels = Math.min(104, Math.min(width, height) * 0.23);
    const size = wantedPixels / 2.1 / this.stage.unitAt(anchor);
    this.balloon.group.visible = this.mode !== 'attract';
    this.balloon.update(seconds, time, anchor, size);
  }

  private showBeats(): void {
    for (const { playerId, strength, solo } of this.orchestra.takeBeats()) {
      const actor = this.actors.get(playerId);
      if (!actor) continue;
      actor.play(strength, solo);
      if (solo || Math.random() < 0.16) {
        this.particles.burst({
          kind: ['note', 'pair'],
          at: actor.top(),
          color: solo ? CONFETTI : actor.animal.looks.belly,
          speed: 0.5,
          drift: new THREE.Vector3(0, 1.7, 0),
          size: solo ? 0.62 : 0.4,
          life: 1.5,
        });
      }
    }
  }

  private updateHints(seconds: number): void {
    this.idle += seconds;
    if (this.idle < HINT_AFTER || this.travel) return;
    this.idle = 2;
    const waiting = [...this.actors.values()].filter(
      (actor) => this.seats.indexOf(actor.id) < 0 && !actor.hopping,
    );
    const actor = waiting[Math.floor(Math.random() * waiting.length)];
    const offerBalloon = this.seats.full || !actor || Math.random() < 0.2;
    if (offerBalloon) {
      this.balloon.callAttention();
      this.audio.playEffect('twinkle', { gain: 0.14 });
      this.ring(this.balloon.center(), 3);
    } else {
      actor.callAttention();
      this.audio.playEffect('hop', { gain: 0.12, pan: this.pan(actor.center()) });
      this.ring(actor.center(), 2.6);
    }
  }

  private ring(at: THREE.Vector3, size: number): void {
    const still = { kind: 'ring' as const, at, color: '#ffffff', speed: 0, growth: 1.7 };
    this.particles.burst({ ...still, size, life: 1.1 });
    this.particles.burst({ ...still, size: size * 0.7, life: 1.5 });
  }

  private updateParade(seconds: number): void {
    if (this.parade <= 0) return;
    this.parade -= seconds;
    this.nextFirework -= seconds;
    if (this.nextFirework > 0) return;
    this.nextFirework = 0.75 + Math.random() * 0.5;
    const x = 0.12 + Math.random() * 0.76;
    const at = this.stage.pointAt(x, 0.08 + Math.random() * 0.2, this.stage.distance - 2);
    const color = CONFETTI[Math.floor(Math.random() * CONFETTI.length)] ?? CONFETTI[0];
    this.particles.burst({
      kind: ['star', 'dot', 'dot'],
      at,
      color: [color, '#ffffff', color],
      count: 26,
      speed: 5.5,
      gravity: 1.8,
      size: 0.42,
      life: 1.5,
    });
    this.audio.playEffect('firework', {
      gain: 0.16,
      pan: x * 1.4 - 0.7,
      rate: 0.85 + Math.random() * 0.4,
    });
  }

  private updateSteam(seconds: number): void {
    this.nextSteam -= seconds;
    if (this.nextSteam > 0) return;
    this.nextSteam = this.parade > 0 ? 0.13 : 0.26;
    this.particles.burst({
      kind: 'puff',
      at: this.train.chimney().position,
      color: this.parade > 0 ? CONFETTI : '#ffffff',
      speed: 0.25,
      drift: new THREE.Vector3(0, 1.5, 0),
      size: 0.5,
      growth: 2.4,
      life: 1.3,
    });
  }

  /** Snowflakes, pollen, sea sparkle and, at night, fireflies. */
  private updateWeather(seconds: number): void {
    this.nextWeather -= seconds;
    if (this.nextWeather > 0) return;
    const { scenery } = this.world;
    const snowing = scenery === 'snow';
    this.nextWeather = snowing ? 0.07 : 0.35;
    const night = this.sky.night > 0.5;
    const at = new THREE.Vector3(
      (Math.random() - 0.5) * 12,
      snowing ? 9 + Math.random() * 2 : 2 + Math.random() * 5,
      (Math.random() - 0.4) * 9,
    );
    this.particles.burst({
      kind: 'dot',
      at,
      color: snowing ? '#ffffff' : night ? '#ffe76a' : '#fff7d6',
      speed: 0.35,
      drift: new THREE.Vector3(0.2, snowing ? -2.6 : 0.15, 0),
      size: snowing ? 0.17 : 0.13,
      life: snowing ? 3.4 : 2.6,
    });
  }
}
