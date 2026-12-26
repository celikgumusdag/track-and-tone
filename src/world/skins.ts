export type Hat = 'party' | 'crown' | 'beanie' | 'flower' | 'bow' | 'topHat' | 'cap';
export type Outfit = 'scarf' | 'bowTie' | 'glasses' | 'sunglasses';

/** What an animal wears this time. It changes on every return to the planet. */
export interface Skin {
  hat: Hat | null;
  outfit: Outfit | null;
  color: string;
  trim: string;
  /** Small shift in fur color, in turns of the color wheel. */
  hue: number;
}

const HATS: readonly Hat[] = ['party', 'crown', 'beanie', 'flower', 'bow', 'topHat', 'cap'];
const OUTFITS: readonly Outfit[] = ['scarf', 'bowTie', 'glasses', 'sunglasses'];
const COLORS = ['#e5412d', '#1f8fd0', '#ffc93c', '#13a08c', '#8b5bd1', '#ff7fa8'] as const;

const choose = <T>(list: readonly T[], random: () => number): T => {
  const item = list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  if (item === undefined) throw new Error('Nothing to choose from');
  return item;
};

export const PLAIN: Skin = { hat: null, outfit: null, color: COLORS[0], trim: COLORS[2], hue: 0 };

/** Picks a new look that differs visibly from the previous one. */
export function nextSkin(previous: Skin, random: () => number = Math.random): Skin {
  const hats = HATS.filter((hat) => hat !== previous.hat);
  const color = choose(
    COLORS.filter((item) => item !== previous.color),
    random,
  );
  return {
    hat: random() < 0.85 ? choose(hats, random) : null,
    outfit: random() < 0.55 ? choose(OUTFITS, random) : null,
    color,
    trim: choose(
      COLORS.filter((item) => item !== color),
      random,
    ),
    hue: (random() - 0.5) * 0.07,
  };
}
