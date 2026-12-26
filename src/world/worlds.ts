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
  scenery: SongId;
  /** 1 where stars shine also by day. */
  stars?: number;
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
  {
    id: 'desert',
    ground: '#f4cf7f',
    groundShade: '#d99a55',
    path: '#b9774a',
    sky: ['#4ea6e8', '#ffd9a0'],
    balloon: ['#c9523a', '#f7e3b0'],
    scenery: 'desert',
  },
  {
    id: 'jungle',
    ground: '#3f9e57',
    groundShade: '#24733f',
    path: '#a9825a',
    sky: ['#3fc0b8', '#d7f5c0'],
    balloon: ['#2e8b57', '#ffd23f'],
    scenery: 'jungle',
  },
  {
    id: 'farm',
    ground: '#a8cf55',
    groundShade: '#c98f4e',
    path: '#d9b27c',
    sky: ['#6cc0f0', '#fff0c8'],
    balloon: ['#c9342f', '#ffffff'],
    scenery: 'farm',
  },
  {
    id: 'space',
    ground: '#8d86b8',
    groundShade: '#5c5690',
    path: '#4a447a',
    sky: ['#141a4a', '#4b3f8f'],
    balloon: ['#5f6ee0', '#c9f0ff'],
    scenery: 'space',
    stars: 1,
  },
  {
    id: 'ocean',
    ground: '#f2dc9d',
    groundShade: '#1f8fb8',
    path: '#e59a8f',
    sky: ['#0f6fae', '#63d3d8'],
    balloon: ['#ff7f6a', '#ffe0a8'],
    scenery: 'ocean',
  },
  {
    id: 'dino',
    ground: '#8fbf5a',
    groundShade: '#a86a44',
    path: '#8a6a5a',
    sky: ['#f08a5d', '#ffe0a0'],
    balloon: ['#8f4ad6', '#7fe06b'],
    scenery: 'dino',
  },
];

export const SEAT_COUNT = 5;
