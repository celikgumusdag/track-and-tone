import type { SongId } from '../music/songs';

export interface World {
  id: SongId;
  ground: string;
  groundShade: string;
  /** Track bed under the rails. */
  path: string;
  /** Sky at midday, top and bottom. */
  sky: readonly [top: string, bottom: string];
  balloon: readonly [string, string];
  scenery: 'meadow' | 'savanna' | 'snow' | 'beach';
}

/** The order in which the balloon visits them. */
export const WORLDS: readonly World[] = [
  {
    id: 'meadow',
    ground: '#7ccb5b',
    groundShade: '#4fa556',
    path: '#d9b27c',
    sky: ['#4db5e4', '#cdf0ea'],
    balloon: ['#e5412d', '#ffd75e'],
    scenery: 'meadow',
  },
  {
    id: 'savanna',
    ground: '#f0bd58',
    groundShade: '#d98f3e',
    path: '#c9774a',
    sky: ['#35b6c9', '#ffe3a6'],
    balloon: ['#f28a1f', '#7a3fa0'],
    scenery: 'savanna',
  },
  {
    id: 'snow',
    ground: '#f4f9ff',
    groundShade: '#b3cfee',
    path: '#c4b2d6',
    sky: ['#6f9fe8', '#e3ecff'],
    balloon: ['#3f7fd9', '#ffffff'],
    scenery: 'snow',
  },
  {
    id: 'beach',
    ground: '#fbe0a0',
    groundShade: '#2fb7c4',
    path: '#e79a6f',
    sky: ['#22b5d8', '#c8f7ee'],
    balloon: ['#14a89c', '#ff8fb1'],
    scenery: 'beach',
  },
];

export const SEAT_COUNT = 5;
