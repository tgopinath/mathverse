import { describe, expect, it } from 'vitest';
import type { Level } from '../lib/learning';
import { mulberry32 } from '../lib/rng';
import { EN2 } from '../lib/strings2';
import { STORIES, fracAnswer, genFrac, genStory } from './gen3';

const LEVELS: Level[] = [1, 2, 3];
const each = (fn: (level: Level, seed: number) => void, n = 300) => {
  for (const level of LEVELS) for (let s = 1; s <= n; s++) fn(level, s * 7919 + level);
};

describe('Fraction Wall', () => {
  it('level 1: the bigger unit fraction has the smaller denominator', () => each((l, s) => {
    if (l !== 1) return;
    const q = genFrac(l, mulberry32(s));
    if (q.mode !== 'bigger') throw new Error('mode');
    expect(q.dens[0]).not.toBe(q.dens[1]);
    expect(1 / q.dens[q.answer]).toBeGreaterThan(1 / q.dens[1 - q.answer]);
  }));
  it('level 2: the answer is a true equivalent fraction and is offered', () => each((l, s) => {
    if (l !== 2) return;
    const q = genFrac(l, mulberry32(s));
    if (q.mode !== 'equal') throw new Error('mode');
    const top = q.n * q.m;
    expect(q.k / q.n).toBeCloseTo((q.k * q.m) / top);
    expect(q.options).toContain(q.k * q.m);
    expect(q.k).toBeLessThan(q.n);
  }));
  it('level 3: the decimal option equals k tenths, options are distinct', () => each((l, s) => {
    if (l !== 3) return;
    const q = genFrac(l, mulberry32(s));
    if (q.mode !== 'decimal') throw new Error('mode');
    expect(Number(fracAnswer(q))).toBeCloseTo(q.k / 10);
    expect(q.options).toContain(fracAnswer(q));
    expect(new Set(q.options).size).toBe(q.options.length);
  }));
});

describe('Story Time', () => {
  it('every story has its three lines', () => {
    for (const st of STORIES) for (const part of ['1', '2', 'q']) expect(EN2[`st_${st.id}_${part}`]).toBeTruthy();
  });
  it('answers match the story maths and are offered', () => each((l, s) => {
    const q = genStory(l, mulberry32(s));
    const want = q.kind === 'join' ? q.a + q.b : q.kind === 'leave' ? q.a - q.b : q.kind === 'groups' ? q.a * q.b : q.a / q.b;
    expect(q.answer).toBe(want);
    expect(Number.isInteger(q.answer)).toBe(true);
    expect(q.answer).toBeGreaterThan(0);
    expect(q.options).toContain(q.answer);
    if (l === 1) expect(Math.max(q.a, q.answer)).toBeLessThanOrEqual(10);
  }));
});
