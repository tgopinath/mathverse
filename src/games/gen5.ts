import type { Level } from '../lib/learning';
import { pick, randInt, shuffle, type Rng } from '../lib/rng';

/** Question engine, Word Garden: early reading in English (letters, short words, sight words, number sentences). */

/** Picture words drawn with the app's own sprites. `cvc` words have the consonant-vowel-consonant shape. */
export const PICTURE_WORDS: { word: string; sprite: string; cvc?: boolean }[] = [
  { word: 'apple', sprite: 'apple' }, { word: 'bag', sprite: 'bag', cvc: true }, { word: 'ball', sprite: 'ball' },
  { word: 'bed', sprite: 'bed', cvc: true }, { word: 'book', sprite: 'book' }, { word: 'bowl', sprite: 'bowl' },
  { word: 'can', sprite: 'can', cvc: true }, { word: 'coin', sprite: 'coin' }, { word: 'cup', sprite: 'cup', cvc: true },
  { word: 'dice', sprite: 'dice' }, { word: 'door', sprite: 'door' }, { word: 'drum', sprite: 'drum' },
  { word: 'frog', sprite: 'frog' }, { word: 'globe', sprite: 'globe' }, { word: 'heart', sprite: 'heart' },
  { word: 'house', sprite: 'house' }, { word: 'jug', sprite: 'jug', cvc: true }, { word: 'moon', sprite: 'moon' },
  { word: 'pear', sprite: 'pear' }, { word: 'rocket', sprite: 'rocket' }, { word: 'star', sprite: 'star' },
  { word: 'sun', sprite: 'sun', cvc: true }, { word: 'tent', sprite: 'tent' }, { word: 'tree', sprite: 'tree' },
  { word: 'window', sprite: 'window' },
];
const LETTERS = 'abcdefghijklmnoprstuvwy'.split('');
const VOWELS = ['a', 'e', 'i', 'o', 'u'];

/* ─────────── Letter Sounds ─────────── */
export type LetterQ =
  /** Which letter does the picture word start with? */
  | { mode: 'first'; word: string; sprite: string; answer: string; options: string[] }
  /** Which letter does it end with? */
  | { mode: 'last'; word: string; sprite: string; answer: string; options: string[] }
  /** Fill the missing middle vowel: c_p. */
  | { mode: 'middle'; word: string; sprite: string; answer: string; options: string[] };

const letterOptions = (rng: Rng, right: string, pool: string[]) => shuffle(rng, [right, ...shuffle(rng, pool.filter((l) => l !== right)).slice(0, 3)]);

export function genLetter(level: Level, rng: Rng): LetterQ {
  if (level === 1) {
    const w = pick(rng, PICTURE_WORDS);
    return { mode: 'first', word: w.word, sprite: w.sprite, answer: w.word[0], options: letterOptions(rng, w.word[0], LETTERS) };
  }
  if (level === 2) {
    const w = pick(rng, PICTURE_WORDS.filter((x) => !/[aeiouy]$/.test(x.word))); // ends in a consonant sound
    const last = w.word[w.word.length - 1];
    return { mode: 'last', word: w.word, sprite: w.sprite, answer: last, options: letterOptions(rng, last, LETTERS) };
  }
  const w = pick(rng, PICTURE_WORDS.filter((x) => x.cvc || ['drum', 'frog', 'tent'].includes(x.word)));
  const vi = [...w.word].findIndex((c) => VOWELS.includes(c));
  return { mode: 'middle', word: w.word, sprite: w.sprite, answer: w.word[vi], options: letterOptions(rng, w.word[vi], VOWELS) };
}
/** The word with its vowel hidden: "c_p". */
export const gapWord = (word: string) => { const i = [...word].findIndex((c) => VOWELS.includes(c)); return word.slice(0, i) + '_' + word.slice(i + 1); };

/* ─────────── Read and Match ─────────── */
export const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export interface PicCard { sprite: string; count: number; sprite2?: string; count2?: number }
export interface ReadQ {
  /** The written text to read: a word (level 1), a number phrase (level 2) or a sentence (level 3). */
  text: string;
  cards: PicCard[];
  answer: number;
}
const plural = (word: string, n: number) => (n === 1 ? word : word === 'dice' ? 'dice' : `${word}s`);

export function genRead(level: Level, rng: Rng): ReadQ {
  if (level === 1) {
    const pool = shuffle(rng, PICTURE_WORDS.filter((w) => w.word.length <= 4)).slice(0, 3);
    const answer = randInt(rng, 0, 2);
    return { text: pool[answer].word, cards: pool.map((w) => ({ sprite: w.sprite, count: 1 })), answer };
  }
  if (level === 2) {
    const [w1, w2] = shuffle(rng, PICTURE_WORDS.filter((w) => w.word.length <= 5)).slice(0, 2);
    const n = randInt(rng, 2, 6);
    const other = n === 2 ? 3 : n - 1;
    const cards = shuffle(rng, [
      { sprite: w1.sprite, count: n },
      { sprite: w1.sprite, count: other },
      { sprite: w2.sprite, count: n },
    ]);
    const answer = cards.findIndex((c) => c.sprite === w1.sprite && c.count === n);
    return { text: `${NUMBER_WORDS[n]} ${plural(w1.word, n)}`, cards, answer };
  }
  const [w1, w2] = shuffle(rng, PICTURE_WORDS.filter((w) => w.word.length <= 5)).slice(0, 2);
  const a = randInt(rng, 1, 4);
  const b = randInt(rng, 1, 4);
  const cards = shuffle(rng, [
    { sprite: w1.sprite, count: a, sprite2: w2.sprite, count2: b },
    a === b ? { sprite: w1.sprite, count: a + 1, sprite2: w2.sprite, count2: b } : { sprite: w1.sprite, count: b, sprite2: w2.sprite, count2: a },
    { sprite: w1.sprite, count: a, sprite2: w2.sprite, count2: b + 1 },
  ]);
  const answer = cards.findIndex((c) => c.count === a && c.count2 === b);
  return { text: `I see ${NUMBER_WORDS[a]} ${plural(w1.word, a)} and ${NUMBER_WORDS[b]} ${plural(w2.word, b)}.`, cards, answer };
}

/* ─────────── Sight Words ─────────── */
/** Common high-frequency words, grouped by how early children usually meet them. */
export const SIGHT_WORDS: Record<Level, string[]> = {
  1: ['a', 'I', 'is', 'it', 'in', 'to', 'the', 'and', 'me', 'my', 'we', 'go', 'no', 'up', 'see', 'can'],
  2: ['was', 'said', 'you', 'they', 'are', 'here', 'have', 'like', 'come', 'look', 'play', 'what', 'she', 'he', 'all', 'down'],
  3: ['where', 'there', 'because', 'could', 'would', 'people', 'little', 'friend', 'again', 'every', 'their', 'after', 'many', 'some', 'when', 'very'],
};
export interface SightQ { word: string; options: string[] }

/** Distractors that look alike come first (same first letter or same length). */
export function genSight(level: Level, rng: Rng): SightQ {
  const list = SIGHT_WORDS[level];
  const word = pick(rng, list);
  const alike = list.filter((w) => w !== word && (w[0].toLowerCase() === word[0].toLowerCase() || w.length === word.length));
  const others = list.filter((w) => w !== word && !alike.includes(w));
  const distract = [...shuffle(rng, alike), ...shuffle(rng, others)].slice(0, 3);
  return { word, options: shuffle(rng, [word, ...distract]) };
}
