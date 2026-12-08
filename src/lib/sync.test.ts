import { describe, expect, it } from 'vitest';
import { mergeDB, toCloud } from './sync';
import { newProgress } from './learning';
import type { Child, DB, Session } from './store';

const child = (id: string, p: Partial<Child> = {}): Child => ({ id, nickname: id, ageGroup: 'little', companion: 'rabbit', color: '#fff', createdAt: 1, coins: 0, coinsEarned: 0, xp: 0, stickers: [], costumes: [], wearing: null, badges: [], missionClaimed: null, ...p });
const sess = (id: string, childId: string, start: number): Session => ({ id, childId, gameId: 'animal-counter', start, end: start + 60000, questions: 5, firstTry: 4, attempts: 5, hints: 0, stars: 3, level: 1, completed: true });
const db = (p: Partial<DB>): DB => ({ version: 1, children: [], activeChildId: null, progress: {}, sessions: [], settings: {}, gameStars: {}, parentPin: null, privacy: { retentionDays: 0 }, deletedChildren: [], ...p });

describe('sync merge', () => {
  const phone = db({ children: [child('a', { xp: 120, stickers: ['first-steps'] })], activeChildId: 'a', sessions: [sess('s1', 'a', 1), sess('s2', 'a', 3)], gameStars: { a: { 'animal-counter': 2 } } });
  const tablet = db({ children: [child('a', { xp: 80, stickers: ['three-stars'] }), child('b')], sessions: [sess('s1', 'a', 1), sess('s3', 'a', 2), sess('s4', 'b', 4)], gameStars: { a: { 'animal-counter': 3, 'number-train': 1 } } });

  it('never loses a completed session from either device', () => {
    const m = mergeDB(phone, tablet);
    expect(m.sessions.map((s) => s.id)).toEqual(['s1', 's3', 's2', 's4']);
  });
  it('keeps best stars and the union of stickers, without double-counting coins', () => {
    const m = mergeDB(phone, tablet);
    expect(m.gameStars.a).toEqual({ 'animal-counter': 3, 'number-train': 1 });
    const a = m.children.find((c) => c.id === 'a')!;
    expect(a.stickers.sort()).toEqual(['first-steps', 'three-stars']);
    expect(a.xp).toBe(120);
  });
  it('keeps skill progress with more evidence', () => {
    const more = { ...newProgress('count-10'), attempts: 9, level: 2 as const };
    const less = { ...newProgress('count-10'), attempts: 3, level: 3 as const };
    const m = mergeDB(db({ children: [child('a')], progress: { a: { 'count-10': less } } }), db({ children: [child('a')], progress: { a: { 'count-10': more } } }));
    expect(m.progress.a['count-10'].attempts).toBe(9);
  });
  it('respects deletions made on any device', () => {
    const deleted = db({ deletedChildren: ['b'], children: [child('a')] });
    const m = mergeDB(deleted, tablet);
    expect(m.children.map((c) => c.id)).toEqual(['a']);
    expect(m.sessions.some((s) => s.childId === 'b')).toBe(false);
    expect(mergeDB(tablet, deleted).children.map((c) => c.id)).toEqual(['a']);
  });
  it('is stable when merged again (no duplicates, no drift)', () => {
    const m = mergeDB(phone, tablet);
    expect(mergeDB(m, tablet)).toEqual(m);
    expect(mergeDB(m, m)).toEqual(m);
  });
  it('keeps the device PIN out of the cloud', () => {
    expect(toCloud(db({ parentPin: { salt: 's', hash: 'h' } })).parentPin).toBeNull();
  });
});
