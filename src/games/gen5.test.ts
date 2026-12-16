import { describe, expect, it } from 'vitest';
import type { Level } from '../lib/learning';
import { mulberry32 } from '../lib/rng';
import { SPRITE_KINDS } from '../art/Sprites';
import { EN2 } from '../lib/strings2';
import { NUMBER_WORDS, PICTURE_WORDS, SIGHT_WORDS, gapWord, genLetter, genRead, genSight } from './gen5';

const LEVELS: Level[] = [1, 2, 3];
const each = (fn: (level: Level, seed: number) => void, n = 300) => {
  for (const level of LEVELS) for (let s = 1; s <= n; s++) fn(level, s * 7919 + level);
};

describe('Word Garden content', () => {
  it('every picture word has a sprite', () => {
    for (const w of PICTURE_WORDS) expect(SPRITE_KINDS).toContain(w.sprite);
  });
  it('every prompt has text', () => {
    for (const k of ['p_rd_first', 'p_rd_last', 'p_rd_middle', 'p_rd_read', 'p_rd_sight', 'rd_hint_first', 'rd_hint_last', 'rd_hint_middle', 'rd_hint_sight']) expect(EN2[k]).toBeTruthy();
  });
});

describe('Letter Sounds', () => {
  it('the answer is the right letter of the word and is offered once', () => each((l, s) => {
    const q = genLetter(l, mulberry32(s));
    const want = q.mode === 'first' ? q.word[0] : q.mode === 'last' ? q.word[q.word.length - 1] : gapWord(q.word).indexOf('_') >= 0 ? q.word[gapWord(q.word).indexOf('_')] : '';
    expect(q.answer).toBe(want);
    expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
    expect(new Set(q.options).size).toBe(4);
    if (q.mode === 'middle') expect('aeiou').toContain(q.answer);
  }));
});

describe('Read and Match', () => {
  it('exactly one card matches the text', () => each((l, s) => {
    const q = genRead(l, mulberry32(s));
    const keys = q.cards.map((c) => `${c.sprite}${c.count}${c.sprite2 ?? ''}${c.count2 ?? ''}`);
    expect(new Set(keys).size).toBe(q.cards.length);
    const c = q.cards[q.answer];
    const word = (sprite: string) => PICTURE_WORDS.find((w) => w.sprite === sprite)!.word;
    expect(q.text).toContain(l === 1 ? word(c.sprite) : NUMBER_WORDS[c.count]);
    if (l === 3) expect(q.text).toContain(`and ${NUMBER_WORDS[c.count2!]}`);
  }));
});

describe('Sight Word Pop', () => {
  it('the word is offered once among 4 words from the same level', () => each((l, s) => {
    const q = genSight(l, mulberry32(s));
    expect(q.options.filter((o) => o === q.word)).toHaveLength(1);
    expect(new Set(q.options).size).toBe(4);
    for (const o of q.options) expect(SIGHT_WORDS[l]).toContain(o);
  }));
});
