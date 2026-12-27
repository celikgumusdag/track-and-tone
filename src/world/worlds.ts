import type { SongId } from '../music/songs';

export interface World {
  id: SongId;
  ground: string;
  groundShade: string;
  /** Track bed under the rails. */
  path: string;
  /** Sky at midday, top and bottom. */
  sky: readonly [top: string, bottom: string];
  scenery: SongId;
  /** 1 where stars shine also by day. */
  stars?: number;
}

/** The order in which the train visits them. */
export const WORLDS: readonly World[] = [
  {
    id: 'meadow',
    ground: '#7ccb5b',
    groundShade: '#4fa556',
    path: '#d9b27c',
    sky: ['#4db5e4', '#cdf0ea'],
    scenery: 'meadow',
  },
  {
    id: 'savanna',
    ground: '#f0bd58',
    groundShade: '#d98f3e',
    path: '#c9774a',
    sky: ['#35b6c9', '#ffe3a6'],
    scenery: 'savanna',
  },
  {
    id: 'snow',
    ground: '#f4f9ff',
    groundShade: '#b3cfee',
    path: '#c4b2d6',
    sky: ['#6f9fe8', '#e3ecff'],
    scenery: 'snow',
  },
  {
    id: 'beach',
    ground: '#fbe0a0',
    groundShade: '#2fb7c4',
    path: '#e79a6f',
    sky: ['#22b5d8', '#c8f7ee'],
    scenery: 'beach',
  },
  {
    id: 'desert',
    ground: '#f4cf7f',
    groundShade: '#d99a55',
    path: '#b9774a',
    sky: ['#4ea6e8', '#ffd9a0'],
    scenery: 'desert',
  },
  {
    id: 'jungle',
    ground: '#3f9e57',
    groundShade: '#24733f',
    path: '#a9825a',
    sky: ['#3fc0b8', '#d7f5c0'],
    scenery: 'jungle',
  },
  {
    id: 'farm',
    ground: '#a8cf55',
    groundShade: '#c98f4e',
    path: '#d9b27c',
    sky: ['#6cc0f0', '#fff0c8'],
    scenery: 'farm',
  },
  {
    id: 'space',
    ground: '#8d86b8',
    groundShade: '#5c5690',
    path: '#4a447a',
    sky: ['#141a4a', '#4b3f8f'],
    scenery: 'space',
    stars: 1,
  },
  {
    id: 'ocean',
    ground: '#f2dc9d',
    groundShade: '#1f8fb8',
    path: '#e59a8f',
    sky: ['#0f6fae', '#63d3d8'],
    scenery: 'ocean',
  },
  {
    id: 'dino',
    ground: '#8fbf5a',
    groundShade: '#a86a44',
    path: '#8a6a5a',
    sky: ['#f08a5d', '#ffe0a0'],
    scenery: 'dino',
  },
];

export const SEAT_COUNT = 5;
