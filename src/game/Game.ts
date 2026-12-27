import * as THREE from 'three';
import type { AudioEngine } from '../audio/AudioEngine';
import type { Orchestra } from '../audio/Orchestra';
import { AnimalActor, type Pose } from '../scene/AnimalActor';
import { Balloon } from '../scene/Balloon';
import { Clouds } from '../scene/Clouds';
import { Flyers } from '../scene/Flyers';
import { STATIONS, stationAngle, WAITING_SPOTS } from '../scene/ground';
import { HintCircle } from '../scene/HintCircle';
import { Particles } from '../scene/Particles';
import { Planet, standingSpot } from '../scene/Planet';
import { Rainbow } from '../scene/Rainbow';
import { Sky } from '../scene/Sky';
import { Sprouts } from '../scene/Sprouts';
import { type Cover, NOTHING_COVERED, Stage } from '../scene/Stage';
import { sceneTime } from '../scene/shapes';
import { parkedAngle, Train } from '../scene/Train';
import type { WhistleButton } from '../ui/WhistleButton';
import { ALL_ANIMALS, type Animal, ROSTERS } from '../world/animals';
import { nextSkin, PLAIN } from '../world/skins';
import { SEAT_COUNT, WORLDS, type World } from '../world/worlds';
import { Guide, type GuideStep } from './Guide';
import { PinchView } from './PinchView';
import { Seats } from './Seats';
import { Spin } from './Spin';

const CONFETTI = ['#e5412d', '#ffc93c', '#13a08c', '#2d9cdb', '#8b5bd1', '#ff7fa8'] as const;
const WAITING_SIZE = 1.12;
const RIDING_SIZE = 1.02;
const TRAIN_SPEED = 0.26;
const PARADE_SPEED = 0.5;
const PARADE_SECONDS = 9;
/** Seconds without a touch before a flashing circle points at an animal. */
const HINT_AFTER = 3;
/** Seconds before the circle moves on to another animal. */
const HINT_LASTS = 5;
/** Seconds without a touch before the picture glides back to the whole planet. */
const ZOOM_BACK_AFTER = 6;
const TRAVEL_SECONDS = 1.7;
/** Fingers of small children land near, not on, what they aim for. */
const MIN_TOUCH_RADIUS = 58;
/** After this many touches beside every animal, the nearest one comes along anyway. */
const MISSES_UNTIL_HELP = 2;
/** Seconds an animal stays put after landing, so quick repeated taps do not throw it off again. */
const SETTLE_SECONDS = 1.3;
const RAINBOW_TRAIL = ['#ed4839', '#ff9433', '#ffd440', '#40bf73', '#2e99e6', '#8c5cdb'] as const;

interface Finger {
  at: THREE.Vector2;
  /** A second finger may be the start of a pinch, so it only counts as a tap when it lifts. */
  waiting: boolean;
  /** What was touched, until it is clear that the finger taps and does not swipe. */
  tap: { run: () => void; due: number } | null;
  start: THREE.Vector2;
}

/** A finger that rests this long has tapped, even if it does not lift. */
const TAP_SECONDS = 0.12;
const SWIPE_DISTANCE = 16;
/** Animals from other worlds who wait behind the planet. */
const GUESTS = 3;

/** Who gets on in the guided world: one animal for each part of the band. */
const PASSENGERS = ['bear', 'sheep', 'frog', 'robin', 'rabbit'] as const;
/** Radians per second between two stations. */
const RIDE_SPEED = 0.62;
/** Seconds between two jumps of the animal whose turn it is. */
const WAVE_EVERY = 2.6;
/** Seconds between two calls to a child who has not touched anything. */
const CALL_EVERY = 5;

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
  private readonly flyers = new Flyers();
  private readonly rainbow = new Rainbow();
  private readonly hint = new HintCircle();
  private readonly fingers = new Map<number, Finger>();
  private readonly pinch = new PinchView();
  private readonly spin = new Spin();
  /** Which waiting spot belongs to whom in this world. */
  private readonly spots = new Map<string, number>();
  private readonly settledAt = new Map<string, number>();
  private misses = 0;
  private trail = 0;
  private hintLeft = 0;
  private time = 0;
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
  /** Set in the first world, where the game shows step by step what to do. */
  private guide: Guide | null = null;
  private nextWave = 0;
  private nextCall = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly audio: AudioEngine,
    private readonly orchestra: Orchestra,
    private readonly whistleButton: WhistleButton,
  ) {
    this.sky = new Sky(Math.min(window.screen.width, window.screen.height) > 700 ? 4096 : 3072);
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
      this.rainbow.mesh,
      this.flyers.group,
      this.planet.group,
      this.train.group,
      this.sprouts.mesh,
      this.balloon.group,
      this.particles.points,
      this.hint.group,
    );
    this.stage.resize();
    this.showWorld(0);
  }

  /** A quiet preview behind the parents' screen. */
  attract(cover: Cover): void {
    this.mode = 'attract';
    this.parade = 0;
    this.hint.hide();
    this.pinch.reset();
    this.spin.reset();
    this.stage.look(this.pinch.view);
    this.fingers.clear();
    this.setProgress(0);
    this.stage.cover(cover);
    if (this.guide) this.showWorld(this.worldIndex);
    this.whistleButton.show(false);
    if (this.seats.riders.length === 0) {
      // Not the first ones: they wait in front, where an empty platform would show.
      for (const animal of ROSTERS[this.world.id].slice(-3)) this.seatAtOnce(animal);
    }
    this.stage.start();
  }

  /** Tells the camera which part of the screen the parents' ticket hides. */
  cover(cover: Cover): void {
    this.stage.cover(cover);
  }

  /** Everyone gets off, the sun rises and the music starts. */
  play(): void {
    this.mode = 'play';
    this.idle = 0;
    this.misses = 0;
    this.settledAt.clear();
    this.fingers.clear();
    this.hint.hide();
    this.pinch.reset();
    this.spin.reset();
    this.stage.look(this.pinch.view);
    this.parade = 0;
    this.travel = null;
    this.planet.group.scale.setScalar(1);
    this.planet.group.rotation.y = 0;
    this.seats.clear();
    // Always the same world first, so the start is easy to recognize.
    this.showWorld(0, true);
    this.setProgress(0);
    this.stage.cover(NOTHING_COVERED);
    this.stage.start();
    this.orchestra.start();
    this.audio.playEffect('whistle', { gain: 0.35 });
    this.train.joltEngine();
  }

  /** Pauses a ride while a parent answers the question. */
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
    this.noticeTouch();
    this.spin.stop();
    const at = new THREE.Vector2(x, y);
    const waiting = this.fingers.size > 0;
    const finger: Finger = { at, start: at.clone(), waiting, tap: null };
    this.fingers.set(id, finger);
    const [first, second] = this.fingers.values();
    if (this.fingers.size === 2 && first && second) this.pinch.begin(first.at, second.at);
    if (!waiting) this.touch(finger);
  }

  pointerMove(id: number, x: number, y: number): void {
    const finger = this.fingers.get(id);
    if (this.mode !== 'play' || !finger) return;
    const { width, height } = this.stage.size;
    const [first, second] = this.fingers.values();
    if (this.fingers.size === 2 && first && second) {
      this.noticeTouch();
      finger.at.set(x, y);
      this.pinch.move(first.at, second.at, width, height);
      if (!this.pinch.pinching) return;
      for (const other of this.fingers.values()) {
        other.waiting = false;
        other.tap = null;
      }
      return;
    }
    if (finger.waiting) return;
    if (finger.start.distanceTo(new THREE.Vector2(x, y)) < SWIPE_DISTANCE) return;
    finger.tap = null;
    this.noticeTouch();
    // On a guided ride the camera follows the train and nobody gets lost behind the planet.
    if (!this.guide) this.spin.drag((x - finger.at.x) / width / this.pinch.view.zoom);
    finger.at.set(x, y);
    this.leaveTrail(x, y);
  }

  pointerUp(id: number): void {
    const finger = this.fingers.get(id);
    this.fingers.delete(id);
    if (this.fingers.size < 2) this.pinch.end();
    if (this.fingers.size === 0) this.spin.release();
    if (!finger || this.mode !== 'play') return;
    if (finger.waiting) this.touch(finger);
    finger.tap?.run();
  }

  /** The big button, or a touch on the engine when it is time to leave. */
  blowWhistle(): void {
    if (this.mode !== 'play' || !this.guide?.whistle()) return;
    this.noticeTouch();
    this.whistle();
    const next = this.passenger(this.guide.stop + 1);
    if (next) this.popUp(next);
  }

  /** What is on the planet right now, for tests and for tuning. */
  inspect(): {
    mode: Mode;
    world: string;
    riders: readonly string[];
    waiting: { id: string; x: number; y: number; behind: boolean }[];
    balloon: { x: number; y: number };
    zoom: number;
    orbit: number;
    hinting: boolean;
    step: GuideStep | null;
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
        .map((actor) => ({
          id: actor.id,
          ...spot(actor.center()),
          behind: !this.inFront(actor),
        })),
      balloon: spot(this.balloon.center()),
      zoom: this.pinch.view.zoom,
      orbit: this.spin.angle,
      hinting: this.hint.visible,
      step: this.guide?.step ?? null,
    };
  }

  private get world(): World {
    return WORLDS[this.worldIndex] ?? (WORLDS[0] as World);
  }

  private pan(point: THREE.Vector3): number {
    return THREE.MathUtils.clamp(point.clone().project(this.stage.camera).x * 0.7, -0.8, 0.8);
  }

  // Touches

  private noticeTouch(): void {
    this.idle = 0;
    this.nextCall = HINT_AFTER;
    // On a guided ride the circle stays until its step is done.
    if (!this.guide) this.hint.hide();
  }

  private touch(touching: Finger): void {
    const finger = touching.at.clone();
    const { x, y } = finger;
    const reach = (point: THREE.Vector3, units: number): number => {
      const radius = Math.max(MIN_TOUCH_RADIUS, this.stage.unitAt(point) * units);
      return this.stage.toScreen(point).distanceTo(finger) / radius;
    };

    const targets: { distance: number; run: () => void }[] = [];
    if (this.guide && !this.travel) {
      targets.push(...this.guidedTargets(this.guide, reach));
    } else if (!this.travel) {
      for (const actor of this.actors.values()) {
        if (actor.hopping || this.justLanded(actor)) continue;
        targets.push({ distance: reach(actor.center(), 1.3), run: () => this.toggle(actor) });
      }
      const size = this.balloon.group.scale.x;
      targets.push({
        distance: reach(this.balloon.center(), 1.5 * size),
        run: () => this.startTravel(),
      });
    }
    // The engine is bigger than it is important, so animals next to it win.
    targets.push({
      distance: reach(this.train.enginePosition(), 1.15) + 0.12,
      run: () => this.whistle(),
    });

    targets.sort((a, b) => a.distance - b.distance);
    const [closest] = targets;
    if (closest && closest.distance < 1) {
      this.misses = 0;
      // Heard and seen at once; it happens as soon as this is surely not a swipe.
      this.orchestra.playTouch(1 - y / this.stage.size.height, 0);
      touching.tap = { run: closest.run, due: this.time + TAP_SECONDS };
      return;
    }
    this.paint(x, y, 9);
    if (this.guide) {
      this.hint.bump();
      return;
    }
    this.misses++;
    if (this.misses >= MISSES_UNTIL_HELP) this.callNearest(finger);
  }

  /** The next step reacts from far away; whoever is on board only says hello. */
  private guidedTargets(
    guide: Guide,
    reach: (point: THREE.Vector3, units: number) => number,
  ): { distance: number; run: () => void }[] {
    const targets = this.seats.riders.flatMap((id) => {
      const actor = this.actors.get(id);
      if (!actor || actor.hopping) return [];
      const run = () => {
        this.greet(actor);
        actor.callAttention();
        this.hint.bump();
      };
      return [{ distance: reach(actor.center(), 1), run }];
    });
    const next = this.nextPassenger();
    if (next) targets.push({ distance: reach(next.center(), 1.9), run: () => this.getOn(next) });
    if (guide.step === 'whistle') {
      const distance = reach(this.train.enginePosition(), 1.15);
      targets.push({ distance, run: () => this.blowWhistle() });
    }
    if (guide.step === 'balloon') {
      const size = this.balloon.group.scale.x;
      const distance = reach(this.balloon.center(), 1.9 * size);
      targets.push({ distance, run: () => this.startTravel() });
    }
    return targets;
  }

  /** Helps fingers that keep landing beside the animals. */
  private callNearest(finger: THREE.Vector2): void {
    if (this.travel || this.seats.full) return;
    const nearest = this.waitingActors()
      .map((actor) => ({ actor, far: this.stage.toScreen(actor.center()).distanceTo(finger) }))
      .sort((a, b) => a.far - b.far)[0];
    if (!nearest) return;
    this.misses = 0;
    this.getOn(nearest.actor);
  }

  /** A swipe spins the planet and paints a rainbow behind the finger. */
  private leaveTrail(x: number, y: number): void {
    const { width, height } = this.stage.size;
    this.trail++;
    if (this.trail % 5 === 0) {
      this.orchestra.playTouch(1 - y / height, (x / width) * 1.4 - 0.7);
    }
    this.particles.burst({
      kind: this.trail % 4 === 0 ? 'star' : 'puff',
      at: this.stage.pointAt(x / width, y / height, this.stage.distance - 8),
      color: RAINBOW_TRAIL[Math.floor(this.trail / 2) % RAINBOW_TRAIL.length] ?? '#ffffff',
      speed: 0.15,
      size: 0.95 / this.pinch.view.zoom,
      growth: 0.5,
      life: 1.1,
    });
  }

  private runDueTaps(): void {
    for (const finger of this.fingers.values()) {
      if (!finger.tap || this.time < finger.tap.due) continue;
      const { run } = finger.tap;
      finger.tap = null;
      run();
    }
  }

  /** False for animals on the far side, who only peek over the horizon. */
  private inFront(actor: AnimalActor): boolean {
    if (this.seats.indexOf(actor.id) >= 0) return true;
    const { x, z } = actor.group.position;
    const { facing } = this.stage;
    return Math.hypot(x, z) < 3 || (x * facing.x + z * facing.z) / Math.hypot(x, z) > -0.45;
  }

  private waitingActors(): AnimalActor[] {
    return [...this.actors.values()].filter(
      (actor) => this.seats.indexOf(actor.id) < 0 && !actor.hopping,
    );
  }

  private justLanded(actor: AnimalActor): boolean {
    return this.time - (this.settledAt.get(actor.id) ?? Number.NEGATIVE_INFINITY) < SETTLE_SECONDS;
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
        this.settledAt.set(actor.id, this.time);
        this.train.joltWagon(seat);
        this.dust(actor.group.position);
        this.particles.burst({
          kind: ['star', 'note', 'pair'],
          at: actor.top(),
          color: CONFETTI,
          count: 14,
          speed: 2.8,
          gravity: 2,
          size: 0.55,
        });
        this.updatePlayers(actor.id);
        this.guide?.boarded();
        this.idle = 0;
        this.nextCall = HINT_AFTER;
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
        if (!spot) {
          this.remove(actor);
          return;
        }
        this.dust(actor.group.position);
        if (this.mode === 'play') this.audio.playEffect('land', { gain: 0.25 });
      },
    });
  }

  /** A ring of dust under heavy feet. */
  private dust(at: THREE.Vector3): void {
    this.particles.burst({
      kind: 'puff',
      at: at.clone().add(new THREE.Vector3(0, 0.15, 0.3)),
      color: [this.world.ground, '#ffffff'],
      count: 8,
      speed: 1.7,
      size: 0.5,
      growth: 1.8,
      life: 0.7,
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
    const [hit] = this.stage.rayAt(x, y).intersectObject(this.planet.surface);
    if (hit) {
      const { point } = hit;
      const normal = hit.face?.normal ?? new THREE.Vector3(0, 1, 0);
      this.sprouts.grow(point, normal);
      this.particles.burst({
        kind: 'ring',
        at: point.clone().addScaledVector(normal, 0.2),
        color: '#ffffff',
        speed: 0,
        size: 0.7,
        growth: 3,
        life: 0.55,
      });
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
    this.emptyTrain();
    this.audio.playEffect('whoosh', { gain: 0.5 });
    this.audio.playEffect('twinkle', { gain: 0.3 });
    this.balloon.flyAway();
  }

  /** Everyone hops off, so the next world starts with an empty train. */
  private emptyTrain(): void {
    const riders = [...this.seats.riders];
    this.seats.clear();
    this.settledAt.clear();
    this.parade = 0;
    for (const id of riders) {
      const actor = this.actors.get(id);
      if (actor) this.sendHome(actor);
    }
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
      // In case a tap that was already under way put someone back on.
      this.seats.clear();
      if (this.guide) this.spin.reset();
      const next = (this.worldIndex + 1) % WORLDS.length;
      this.showWorld(next, next === 0);
      this.orchestra.start();
    }
    if (t >= 1) {
      this.travel = null;
      this.planet.group.rotation.y = 0;
    }
  }

  /** Builds a world around whoever is on the train; nobody is, after a balloon trip. */
  private showWorld(index: number, guided = false): void {
    this.worldIndex = index;
    this.guide = guided ? new Guide(STATIONS.length) : null;
    const { world } = this;
    this.planet.setWorld(world, guided ? STATIONS.map((spot) => WAITING_SPOTS[spot]) : undefined);
    this.sprouts.setWorld(world);
    this.flyers.setWorld(world);
    this.sprouts.mesh.scale.setScalar(1);
    this.sky.setWorld(world);
    this.balloon.setNextWorld(WORLDS[(index + 1) % WORLDS.length] ?? world);

    const riders = new Set(this.seats.riders);
    for (const actor of [...this.actors.values()]) {
      if (!riders.has(actor.id)) this.remove(actor);
    }
    if (guided) {
      this.prepareStations();
      return;
    }
    this.assignSpots();
    for (const animal of ALL_ANIMALS) {
      const home = this.homeSpot(animal);
      if (!riders.has(animal.id) && home) this.add(animal, home);
    }
    this.orchestra.load(world.id, this.onStage());
    this.updatePlayers();
  }

  // The guided ride

  /** The train stands at the first station, where one animal waits. */
  private prepareStations(): void {
    this.spots.clear();
    PASSENGERS.forEach((id, stop) => {
      this.spots.set(id, STATIONS[stop] ?? 0);
    });
    this.spin.reset();
    this.train.angle = parkedAngle(0);
    this.speed = 0;
    this.nextWave = 0;
    this.nextCall = HINT_AFTER;
    const first = this.passenger(0);
    const home = first && this.homeSpot(first);
    if (home) this.add(first, home);
    this.orchestra.load(
      this.world.id,
      PASSENGERS.flatMap((_, stop) => this.passenger(stop) ?? []),
    );
    this.updatePlayers();
  }

  private passenger(stop: number): Animal | undefined {
    return ALL_ANIMALS.find((animal) => animal.id === PASSENGERS[stop]);
  }

  /** The animal whose turn it is, until it jumps on. */
  private nextPassenger(): AnimalActor | null {
    if (this.guide?.step !== 'board') return null;
    const actor = this.actors.get(PASSENGERS[this.guide.stop] ?? '');
    return actor && this.seats.indexOf(actor.id) < 0 ? actor : null;
  }

  /** Jumps out of the ground at the next station while the train is on its way. */
  private popUp(animal: Animal): void {
    const home = this.homeSpot(animal);
    if (!home) return;
    const actor = this.add(animal, () => ({ ...home(), scale: 0.01 }));
    actor.update(0, this.time, 0, this.stage.facing, 0);
    actor.hopTo(home, { onLand: () => undefined });
  }

  /** Drives to the next station with the camera alongside, and stops there by itself. */
  private drive(guide: Guide, seconds: number): number {
    const ease = (to: number, rate: number) => THREE.MathUtils.damp(this.speed, to, rate, seconds);
    if (guide.step === 'concert') return ease(PARADE_SPEED, 2);
    if (guide.step === 'balloon') return ease(TRAIN_SPEED, 2);
    if (guide.step !== 'ride') return 0;

    const from = parkedAngle(guide.stop);
    const to = parkedAngle(guide.stop + 1);
    const left = to - this.train.angle;
    const speed = ease(Math.min(RIDE_SPEED, 0.05 + left * 1.3), 4);
    const arrived = left <= speed * seconds;
    const share = arrived ? 1 : THREE.MathUtils.smoothstep(1 - left / (to - from), 0, 1);
    this.spin.angle = THREE.MathUtils.lerp(
      stationAngle(guide.stop),
      stationAngle(guide.stop + 1),
      share,
    );
    if (!arrived) return speed;
    this.train.angle = to;
    this.train.joltEngine();
    this.audio.playEffect('land', { gain: 0.3 });
    guide.arrived();
    this.idle = 0;
    this.nextWave = 0;
    this.nextCall = HINT_AFTER;
    return 0;
  }

  /** Keeps the circle on the one thing to do now, and calls louder when nothing happens. */
  private updateGuide(guide: Guide, seconds: number): void {
    if (guide.step === 'concert' && this.parade <= 0) {
      guide.concertOver();
      this.idle = 0;
      this.balloon.callAttention();
    }
    this.idle += seconds;
    if (this.idle > ZOOM_BACK_AFTER) this.pinch.relax(1 - Math.exp(-2.2 * seconds));
    this.whistleButton.show(guide.step === 'whistle');
    this.hint.insist(this.idle > HINT_AFTER);

    const passenger = this.nextPassenger();
    if (this.travel) {
      this.hint.hide();
    } else if (passenger) {
      this.hint.pointAt(
        () => ({ center: passenger.center(), size: passenger.group.scale.y * 2.1 }),
        true,
      );
    } else if (guide.step === 'whistle') {
      this.hint.pointAt(() => this.whistleSpot(), true);
    } else if (guide.step === 'balloon') {
      this.hint.pointAt(
        () => ({ center: this.balloon.center(), size: this.balloon.group.scale.x * 2.4 }),
        true,
      );
    } else {
      this.hint.hide();
    }

    this.nextWave -= seconds;
    if (passenger && this.nextWave <= 0) {
      this.nextWave = WAVE_EVERY;
      passenger.callAttention();
    }
    if (this.idle < this.nextCall || this.travel) return;
    this.nextCall = this.idle + CALL_EVERY;
    if (passenger) {
      const pan = this.pan(passenger.center());
      this.audio.playCall(passenger.id, passenger.animal.call, pan);
    } else if (guide.step === 'whistle') {
      this.audio.playEffect('twinkle', { gain: 0.16 });
      this.train.joltEngine();
    } else if (guide.step === 'balloon') {
      this.audio.playEffect('twinkle', { gain: 0.16 });
      this.balloon.callAttention();
    }
  }

  /** The place in the scene behind the whistle button. */
  private whistleSpot(): { center: THREE.Vector3; size: number } {
    const { x, y, radius } = this.whistleButton.spot();
    const { width, height } = this.stage.size;
    const center = this.stage.pointAt(x / width, y / height, this.stage.distance - 4);
    // The ring itself is drawn at 0.68 of the size.
    return { center, size: (radius * 1.22) / 0.68 / this.stage.unitAt(center) };
  }

  // Animals

  /** The animals of this world in front, and a few visitors from elsewhere behind the planet. */
  private assignSpots(): void {
    const locals = ROSTERS[this.world.id];
    const visitors = ALL_ANIMALS.filter(
      (animal) => !locals.includes(animal) && this.seats.indexOf(animal.id) < 0,
    );
    this.spots.clear();
    for (const [i, animal] of locals.entries()) this.spots.set(animal.id, i);
    for (let i = 0; i < GUESTS; i++) {
      const [guest] = visitors.splice(Math.floor(Math.random() * visitors.length), 1);
      if (guest) this.spots.set(guest.id, locals.length + i);
    }
  }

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
    const spot = WAITING_SPOTS[this.spots.get(animal.id) ?? -1];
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
    this.time = time;
    sceneTime.value = time % 3600;
    const playing = this.mode === 'play';
    const beat = playing ? this.orchestra.beatPosition : time * 1.5;
    if (playing) {
      this.updateParade(seconds);
      if (this.guide) this.updateGuide(this.guide, seconds);
      else this.updateHints(seconds);
      this.updateTravel(seconds);
      this.showBeats();
      this.stage.look(this.pinch.view);
      this.runDueTaps();
    } else {
      this.spin.angle += seconds * 0.12;
    }
    this.spin.update(seconds);
    if (playing && this.guide) {
      this.speed = this.drive(this.guide, seconds);
    } else {
      const wanted = this.parade > 0 ? PARADE_SPEED : TRAIN_SPEED;
      this.speed = THREE.MathUtils.damp(this.speed, wanted, 2, seconds);
    }
    const orbit = this.spin.angle;
    this.stage.turnTo(orbit);
    this.train.update(seconds, this.speed, beat);
    this.updateSteam(seconds);
    this.updateWeather(seconds);
    this.planet.update(seconds, beat, playing ? this.seats.riders.length / SEAT_COUNT : 0, orbit);
    this.flyers.update(time, this.planet.group.scale.x);
    this.rainbow.update(seconds, this.parade > 0 && !this.travel, orbit);
    this.hint.update(seconds, this.stage.camera);
    this.sky.update(seconds, orbit);
    this.clouds.update(time, this.sky.night, orbit);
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
    this.balloon.group.visible =
      this.mode !== 'attract' && (!this.guide || this.guide.step === 'balloon');
    this.balloon.update(seconds, time, anchor, size);
  }

  private showBeats(): void {
    for (const { playerId, strength, solo } of this.orchestra.takeBeats()) {
      const actor = this.actors.get(playerId);
      if (!actor) continue;
      actor.play(strength, solo);
      const seat = this.seats.indexOf(playerId);
      if (seat >= 0) this.train.pulseWagon(seat, strength);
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

  /** After three quiet seconds a flashing circle shows what to touch, until something is touched. */
  private updateHints(seconds: number): void {
    this.idle += seconds;
    this.hint.insist(false);
    if (this.idle > ZOOM_BACK_AFTER) this.pinch.relax(1 - Math.exp(-2.2 * seconds));
    if (this.travel) {
      this.hint.hide();
      return;
    }
    if (this.idle < HINT_AFTER) return;
    this.hintLeft -= seconds;
    if (this.hint.visible && this.hintLeft > 0) return;
    this.hintLeft = HINT_LASTS;

    const { width, height } = this.stage.size;
    const waiting = this.waitingActors();
    const visible = waiting.filter((actor) => {
      const { x, y } = this.stage.toScreen(actor.center());
      return this.inFront(actor) && x > 20 && x < width - 20 && y > 20 && y < height - 20;
    });
    // Now and then the planet turns by itself to show who waits behind it.
    const choice = visible.length > 0 && Math.random() < 0.65 ? visible : waiting;
    const actor = choice[Math.floor(Math.random() * choice.length)];
    if (!actor || this.seats.full) {
      this.balloon.callAttention();
      this.audio.playEffect('twinkle', { gain: 0.16 });
      this.hint.pointAt(() => ({
        center: this.balloon.center(),
        size: this.balloon.group.scale.x * 2.4,
      }));
      return;
    }
    if (!visible.includes(actor)) {
      const { x, z } = actor.group.position;
      this.spin.turnTo(Math.atan2(x, z));
    }
    actor.callAttention();
    this.audio.playCall(actor.id, actor.animal.call, this.pan(actor.center()));
    this.hint.pointAt(() => ({ center: actor.center(), size: actor.group.scale.y * 2.1 }));
  }

  private updateParade(seconds: number): void {
    if (this.parade <= 0) return;
    this.parade -= seconds;
    if (Math.random() < seconds * 26) {
      this.particles.burst({
        kind: ['petal', 'dot', 'star'],
        at: this.stage.pointAt(Math.random(), -0.03, this.stage.distance - 7),
        color: CONFETTI,
        speed: 0.8,
        drift: new THREE.Vector3(0, -2.4, 0),
        gravity: 0.6,
        size: 0.34,
        life: 3.6,
      });
    }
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
      count: 44,
      speed: 6.2,
      gravity: 1.8,
      size: 0.42,
      life: 1.5,
    });
    this.particles.burst({
      kind: 'puff',
      at,
      color: '#fff6d0',
      speed: 0,
      size: 1.5,
      growth: 3,
      life: 0.4,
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
    const bubbling = scenery === 'ocean';
    this.nextWeather = snowing ? 0.07 : bubbling ? 0.16 : 0.35;
    const night = this.sky.night > 0.5;
    const at = new THREE.Vector3(
      (Math.random() - 0.5) * 12,
      snowing ? 9 + Math.random() * 2 : 2 + Math.random() * 5,
      (Math.random() - 0.4) * 9,
    );
    this.particles.burst({
      kind: bubbling ? 'ring' : 'dot',
      at,
      color: snowing || bubbling ? '#ffffff' : night ? '#ffe76a' : '#fff7d6',
      speed: 0.35,
      drift: new THREE.Vector3(0.2, snowing ? -2.6 : bubbling ? 1.1 : 0.15, 0),
      size: snowing ? 0.17 : bubbling ? 0.3 : 0.13,
      life: snowing ? 3.4 : 2.6,
    });
  }
}
