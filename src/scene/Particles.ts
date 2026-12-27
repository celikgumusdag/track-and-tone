import * as THREE from 'three';

/** Order matters: it is the position in the texture. */
const KINDS = ['note', 'pair', 'star', 'heart', 'petal', 'puff', 'ring', 'dot'] as const;
export type ParticleKind = (typeof KINDS)[number];

const CAPACITY = 900;
const CELL = 128;
/** The pictures are drawn this much larger than their plan, to stay crisp on big screens. */
const FINE = 2;

export interface Burst {
  kind: ParticleKind | readonly ParticleKind[];
  at: THREE.Vector3;
  color: string | readonly string[];
  count?: number;
  /** Starting speed in units per second. */
  speed?: number;
  /** Added to every particle's speed. */
  drift?: THREE.Vector3;
  gravity?: number;
  size?: number;
  /** How much bigger the particle is at the end. */
  growth?: number;
  life?: number;
}

interface Particle {
  velocity: THREE.Vector3;
  gravity: number;
  age: number;
  life: number;
  size: number;
  growth: number;
  spin: number;
}

/** Notes, stars, steam and confetti in one draw call. */
export class Particles {
  readonly points: THREE.Points;
  private readonly items: Particle[] = [];
  private readonly positions = new Float32Array(CAPACITY * 3);
  private readonly colors = new Float32Array(CAPACITY * 3);
  /** Size, opacity, turn and picture of each particle. */
  private readonly looks = new Float32Array(CAPACITY * 4);
  private next = 0;
  private readonly scale = { value: 1 };

  constructor() {
    for (let i = 0; i < CAPACITY; i++) {
      this.items.push({
        velocity: new THREE.Vector3(),
        gravity: 0,
        age: 1,
        life: 0,
        size: 0,
        growth: 1,
        spin: 0,
      });
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.setAttribute('look', new THREE.BufferAttribute(this.looks, 4));
    this.points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { map: { value: createAtlas() }, scale: this.scale },
        vertexShader: `
          attribute vec4 look;
          attribute vec3 color;
          uniform float scale;
          varying vec3 vColor;
          varying vec3 vLook;
          void main() {
            vColor = color;
            vLook = look.yzw;
            vec4 view = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * view;
            gl_PointSize = look.x * scale / -view.z;
          }
        `,
        fragmentShader: `
          uniform sampler2D map;
          varying vec3 vColor;
          varying vec3 vLook;
          void main() {
            vec2 p = gl_PointCoord - 0.5;
            float c = cos(vLook.y);
            float s = sin(vLook.y);
            p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
            if (abs(p.x) > 0.5 || abs(p.y) > 0.5) discard;
            vec2 at = vec2((vLook.z + p.x + 0.5) / ${KINDS.length}.0, 0.5 - p.y);
            vec4 ink = texture2D(map, at);
            gl_FragColor = vec4(mix(vec3(1.0), vColor, ink.r), ink.a * vLook.x);
            if (gl_FragColor.a < 0.01) discard;
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  /** Pixels covered by one scene unit at distance 1. */
  setScale(pixels: number): void {
    this.scale.value = pixels;
  }

  burst({
    kind,
    at,
    color,
    count = 1,
    speed = 1.6,
    drift,
    gravity = 0,
    size = 0.5,
    growth = 1,
    life = 1.4,
  }: Burst): void {
    const kinds = typeof kind === 'string' ? [kind] : kind;
    const colors = typeof color === 'string' ? [color] : color;
    const ink = new THREE.Color();
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (this.next + 1) % CAPACITY;
      const item = this.items[i];
      if (!item) return;
      item.velocity.randomDirection().multiplyScalar(speed * (0.5 + Math.random() * 0.5));
      if (drift) item.velocity.add(drift);
      item.gravity = gravity;
      item.age = 0;
      item.life = life * (0.75 + Math.random() * 0.5);
      item.size = size * (0.8 + Math.random() * 0.4);
      item.growth = growth;
      item.spin = (Math.random() - 0.5) * 2;
      const picked = kinds[Math.floor(Math.random() * kinds.length)] ?? 'dot';
      ink.set(colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff');
      this.positions.set([at.x, at.y, at.z], i * 3);
      this.colors.set([ink.r, ink.g, ink.b], i * 3);
      this.looks.set(
        [0, 1, picked === 'puff' ? Math.random() * 6 : 0, KINDS.indexOf(picked)],
        i * 4,
      );
    }
  }

  /** Goes along when the origin moves. */
  shift(by: THREE.Vector3): void {
    for (let i = 0; i < CAPACITY; i++) {
      this.positions[i * 3] = (this.positions[i * 3] ?? 0) + by.x;
      this.positions[i * 3 + 1] = (this.positions[i * 3 + 1] ?? 0) + by.y;
      this.positions[i * 3 + 2] = (this.positions[i * 3 + 2] ?? 0) + by.z;
    }
  }

  update(seconds: number): void {
    const { positions, looks } = this;
    for (let i = 0; i < CAPACITY; i++) {
      const item = this.items[i];
      if (!item || item.age >= item.life) {
        looks[i * 4] = 0;
        continue;
      }
      item.age += seconds;
      item.velocity.y -= item.gravity * seconds;
      item.velocity.multiplyScalar(Math.exp(-1.1 * seconds));
      positions[i * 3] = (positions[i * 3] ?? 0) + item.velocity.x * seconds;
      positions[i * 3 + 1] = (positions[i * 3 + 1] ?? 0) + item.velocity.y * seconds;
      positions[i * 3 + 2] = (positions[i * 3 + 2] ?? 0) + item.velocity.z * seconds;
      const t = Math.min(1, item.age / item.life);
      const pop = Math.min(1, t * 9);
      looks[i * 4] =
        item.size * (1 + (item.growth - 1) * t) * (pop + Math.sin(pop * Math.PI) * 0.3);
      looks[i * 4 + 1] = 1 - Math.max(0, (t - 0.65) / 0.35);
      looks[i * 4 + 2] = (looks[i * 4 + 2] ?? 0) + item.spin * seconds;
    }
    for (const name of ['position', 'color', 'look']) {
      const attribute = this.points.geometry.getAttribute(name);
      attribute.needsUpdate = true;
    }
  }
}

/** Draws every picture once. Red says where the particle's color goes; the rest stays white. */
function createAtlas(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * KINDS.length * FINE;
  canvas.height = CELL * FINE;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('The browser has no 2D canvas');
  g.scale(FINE, FINE);
  const cell = (kind: ParticleKind, draw: () => void): void => {
    g.save();
    g.translate(CELL * (KINDS.indexOf(kind) + 0.5), CELL / 2);
    draw();
    g.restore();
  };
  /** Fills in color with a white outline, like a sticker. */
  const sticker = (path: () => void): void => {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    path();
    g.strokeStyle = '#00ffff';
    g.lineWidth = 14;
    g.stroke();
    g.fillStyle = '#ff0000';
    g.fill();
  };

  cell('note', () =>
    sticker(() => {
      g.ellipse(-12, 28, 17, 13, -0.4, 0, Math.PI * 2);
      g.moveTo(-2, 26);
      g.lineTo(-2, -42);
      g.quadraticCurveTo(26, -34, 28, -4);
      g.quadraticCurveTo(20, -20, 7, -20);
      g.lineTo(7, 26);
      g.closePath();
    }),
  );
  cell('pair', () =>
    sticker(() => {
      g.ellipse(-26, 28, 14, 11, -0.4, 0, Math.PI * 2);
      g.moveTo(38, 20);
      g.ellipse(24, 20, 14, 11, -0.4, 0, Math.PI * 2);
      g.moveTo(-18, 28);
      g.lineTo(-18, -34);
      g.lineTo(38, -44);
      g.lineTo(38, 20);
      g.lineTo(30, 20);
      g.lineTo(30, -24);
      g.lineTo(-10, -16);
      g.lineTo(-10, 28);
      g.closePath();
    }),
  );
  cell('star', () =>
    sticker(() => {
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const reach = i % 2 ? 22 : 46;
        g.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      }
      g.closePath();
    }),
  );
  cell('heart', () =>
    sticker(() => {
      g.moveTo(0, 38);
      g.bezierCurveTo(-64, -6, -30, -52, 0, -22);
      g.bezierCurveTo(30, -52, 64, -6, 0, 38);
      g.closePath();
    }),
  );
  cell('petal', () => {
    g.fillStyle = '#ff0000';
    g.beginPath();
    g.ellipse(0, 0, 20, 40, 0.4, 0, Math.PI * 2);
    g.fill();
  });
  cell('puff', () => {
    const glow = g.createRadialGradient(0, 0, 4, 0, 0, 56);
    glow.addColorStop(0, 'rgba(255,0,0,0.95)');
    glow.addColorStop(0.7, 'rgba(255,0,0,0.75)');
    glow.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(-60, -60, 120, 120);
  });
  cell('ring', () => {
    g.strokeStyle = '#ff0000';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 0, 48, 0, Math.PI * 2);
    g.stroke();
  });
  cell('dot', () => {
    g.fillStyle = '#ff0000';
    g.beginPath();
    g.arc(0, 0, 40, 0, Math.PI * 2);
    g.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = false;
  return texture;
}
