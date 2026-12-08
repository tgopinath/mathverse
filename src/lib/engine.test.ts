import { describe, expect, it } from 'vitest';
import { newProgress, recordResult, type QuestionResult, type SkillProgress } from './learning';
import { coinsFor, earnedStickers, isWorldUnlocked, starsFor } from './rewards';
import { recommendNext, parentInsights } from './recommend';
import { GAMES } from '../data/curriculum';

const clean: QuestionResult = { solved: true, firstTry: true, hinted: false };
const retry: QuestionResult = { solved: true, firstTry: false, hinted: false };
const hinted: QuestionResult = { solved: true, firstTry: true, hinted: true };
const missed: QuestionResult = { solved: false, firstTry: false, hinted: true };

const run = (p: SkillProgress, rs: QuestionResult[]) => rs.reduce((acc, r, i) => recordResult(acc.progress, r, 1000 + i), { progress: p, change: null as 'up' | 'down' | null });

describe('learning engine', () => {
  it('starts new skills as new with mastery at the level floor', () => {
    expect(newProgress('count-10').status).toBe('new');
    expect(newProgress('count-10', 2).mastery).toBe(45);
  });

  it('does not level up from a single lucky answer', () => {
    const r = run(newProgress('count-10'), [clean]);
    expect(r.progress.level).toBe(1);
    expect(r.change).toBeNull();
  });

  it('levels up after 4 of 5 clean first-try answers at a level', () => {
    const r = run(newProgress('count-10'), [clean, clean, retry, clean, clean]);
    expect(r.change).toBe('up');
    expect(r.progress.level).toBe(2);
  });

  it('does not count hinted answers as demonstrated understanding', () => {
    const r = run(newProgress('count-10'), [hinted, hinted, hinted, hinted, hinted]);
    expect(r.progress.level).toBe(1);
  });

  it('steps down after three struggles in a row and never below level 1', () => {
    const down = run(newProgress('add-objects', 2), [missed, retry, missed]);
    expect(down.change).toBe('down');
    expect(down.progress.level).toBe(1);
    const floor = run(newProgress('add-objects', 1), [missed, missed, missed, missed]);
    expect(floor.progress.level).toBe(1);
  });

  it('never exceeds level 3 and reaches mastered with sustained success', () => {
    const r = run(newProgress('order', 3), Array(12).fill(clean));
    expect(r.progress.level).toBe(3);
    expect(r.progress.mastery).toBe(100);
    expect(r.progress.status).toBe('mastered');
  });

  it('flags skills needing support only after enough evidence', () => {
    const few = run(newProgress('sub-objects'), [missed, missed]);
    expect(few.progress.status).toBe('practicing');
    const many = run(newProgress('sub-objects'), [missed, missed, missed, missed, missed]);
    expect(many.progress.status).toBe('support');
  });

  it('keeps mastery within 0–100 and ignores timing entirely', () => {
    const r = run(newProgress('count-10'), [clean, missed, retry, clean, hinted, clean, clean, clean, clean, clean, clean]);
    expect(r.progress.mastery).toBeGreaterThanOrEqual(0);
    expect(r.progress.mastery).toBeLessThanOrEqual(100);
    expect(Object.keys(r.progress)).not.toContain('responseTime');
  });
});

describe('rewards', () => {
  it('gives at least one star for finishing and three for clean play', () => {
    expect(starsFor(Array(5).fill(missed))).toBe(1);
    expect(starsFor([clean, clean, clean, retry, retry])).toBe(2);
    expect(starsFor([clean, clean, clean, clean, retry])).toBe(3);
    expect(coinsFor([clean, missed])).toBe(2 + 1 + 1);
  });

  it('unlocks worlds in order by stars, per track', () => {
    expect(isWorldUnlocked('forest', {}, 'little', false)).toBe(true);
    expect(isWorldUnlocked('village', {}, 'little', false)).toBe(false);
    expect(isWorldUnlocked('village', { 'animal-counter': 3, 'fruit-basket': 3 }, 'little', false)).toBe(true);
    expect(isWorldUnlocked('village', { 'animal-counter': 2 }, 'champion', false)).toBe(true);
    expect(isWorldUnlocked('mountain', {}, 'little', true)).toBe(true);
    expect(isWorldUnlocked('galaxy', {}, 'little', true)).toBe(true);
    // cumulative: stars from any earlier world count toward the next one
    expect(isWorldUnlocked('mountain', { 'animal-counter': 3, 'number-train': 3, 'fruit-addition': 2 }, 'little', false)).toBe(true);
    expect(isWorldUnlocked('galaxy', { 'animal-counter': 3 }, 'champion', false)).toBe(false);
  });

  it('awards each sticker once', () => {
    const ctx = { gamesCompleted: 1, coinsEarned: 5, gameStars: { 'animal-counter': 3 }, progress: {}, lastStars: 3 };
    const first = earnedStickers(ctx, []);
    expect(first).toEqual(expect.arrayContaining(['first-steps', 'three-stars', 'gold-animal-counter']));
    expect(earnedStickers(ctx, first)).toEqual([]);
  });
});

describe('recommendations', () => {
  it('starts a new child in Number Forest', () => {
    const rec = recommendNext('little', {}, [], new Set(['forest']));
    expect(rec?.game.worldId).toBe('forest');
    expect(rec?.reason).toBe('new');
  });

  it('prioritises a skill that needs support and avoids repeating the last game', () => {
    const support = run(newProgress('order'), Array(5).fill(missed)).progress;
    const rec = recommendNext('curious', { order: support, 'count-10': run(newProgress('count-10'), Array(8).fill(clean)).progress }, [], new Set(['forest']));
    expect(rec?.game.id).toBe('number-train');
    const again = recommendNext('curious', { order: support }, [{ gameId: 'number-train', start: 1 }], new Set(['forest']));
    expect(again?.game.id).not.toBe('number-train');
  });

  it('never recommends a game in a locked world', () => {
    for (let i = 0; i < 5; i++) {
      const rec = recommendNext('champion', {}, [], new Set(['forest']));
      expect(GAMES.find((g) => g.id === rec?.game.id)?.worldId).toBe('forest');
    }
  });

  it('writes encouraging insights without failure language', () => {
    const support = run(newProgress('order'), Array(5).fill(missed)).progress;
    const text = parentInsights('Asha', { order: support }, null).map((i) => i.text).join(' ');
    expect(text).toMatch(/support/);
    expect(text).not.toMatch(/fail|bad|poor|behind/i);
  });
});
