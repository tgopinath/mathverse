import { GAMES, WORLDS, gamesInWorld, type AgeGroup, type WorldId } from '../data/curriculum';
import type { SkillProgress } from './learning';

export interface RoundStat {
  solved: boolean;
  firstTry: boolean;
  hinted: boolean;
}

/** Stars reward finishing first, then demonstrated accuracy. Never zero for a finished game. */
export function starsFor(rounds: RoundStat[]): number {
  if (!rounds.length) return 0;
  const clean = rounds.filter((r) => r.solved && r.firstTry && !r.hinted).length / rounds.length;
  if (clean >= 0.8) return 3;
  if (clean >= 0.5) return 2;
  return 1;
}

export function coinsFor(rounds: RoundStat[]): number {
  return 2 + rounds.filter((r) => r.solved).length + rounds.filter((r) => r.firstTry && !r.hinted).length;
}

export const xpFor = (rounds: RoundStat[]) =>
  rounds.length * 10 + rounds.filter((r) => r.firstTry && !r.hinted).length * 5;

export function worldStars(gameStars: Record<string, number>, world: WorldId): number {
  return gamesInWorld(world).reduce((s, g) => s + (gameStars[g.id] ?? 0), 0);
}

/** Stars per world step needed to open the next world, per track. Cumulative, so no single world blocks progress. */
export const STARS_PER_WORLD: Record<AgeGroup, number> = { little: 4, curious: 3, champion: 2 };

export const starsNeeded = (world: WorldId, age: AgeGroup) => WORLDS.findIndex((w) => w.id === world) * STARS_PER_WORLD[age];

export function starsBefore(world: WorldId, gameStars: Record<string, number>): number {
  const i = WORLDS.findIndex((w) => w.id === world);
  return WORLDS.slice(0, i).reduce((s, w) => s + worldStars(gameStars, w.id), 0);
}

export function isWorldUnlocked(
  world: WorldId,
  gameStars: Record<string, number>,
  age: AgeGroup,
  unlockAll: boolean,
): boolean {
  const w = WORLDS.find((x) => x.id === world)!;
  if (!w.open) return false;
  if (unlockAll || world === WORLDS[0].id || w.free) return true;
  return starsBefore(world, gameStars) >= starsNeeded(world, age);
}

export const isWorldComplete = (world: WorldId, gameStars: Record<string, number>) => {
  const gs = gamesInWorld(world).filter((g) => !g.bonus);
  return gs.length > 0 && gs.every((g) => (gameStars[g.id] ?? 0) >= 2);
};

export interface Sticker {
  id: string;
  name: string;
  art: string;
  color: string;
  how: string;
}

export const STICKERS: Sticker[] = [
  { id: 'first-steps', name: 'First Steps', art: 'star', color: '#ffd23f', how: 'Finish your first game' },
  { id: 'never-give-up', name: 'Never Give Up', art: 'heart', color: '#ff7a8a', how: 'Keep trying and solve a tricky one' },
  { id: 'three-stars', name: 'Shining Star', art: 'star3', color: '#ffb340', how: 'Get 3 stars in a game' },
  { id: 'daily-explorer', name: 'Daily Explorer', art: 'sun', color: '#ffcf3a', how: 'Finish a daily mission' },
  { id: 'ten-games', name: 'Super Player', art: 'trophy', color: '#8b6cf6', how: 'Finish 10 games' },
  { id: 'coin-collector', name: 'Coin Collector', art: 'coin', color: '#f5b400', how: 'Earn 50 coins' },
  { id: 'forest-friend', name: 'Forest Friend', art: 'tree', color: '#3fa35b', how: 'Collect 5 stars in Number Forest' },
  { id: 'village-helper', name: 'Village Helper', art: 'house', color: '#f08a24', how: 'Collect 5 stars in Addition Village' },
  { id: 'mountain-climber', name: 'Mountain Climber', art: 'mountain', color: '#5b6be0', how: 'Collect 5 stars in Subtraction Mountain' },
  { id: 'counting-champ', name: 'Counting Champ', art: 'abacus', color: '#29b6f6', how: 'Become confident at counting' },
  { id: 'adding-ace', name: 'Adding Ace', art: 'plus', color: '#ff9f43', how: 'Become confident at adding' },
  { id: 'take-away-pro', name: 'Take-away Pro', art: 'minus', color: '#7c8cf8', how: 'Become confident at taking away' },
  { id: 'star-captain', name: 'Star Captain', art: 'rocket', color: '#5b4bd6', how: 'Collect 5 stars in Multiplication Galaxy' },
  { id: 'sweet-sharer', name: 'Sweet Sharer', art: 'candy', color: '#e2569b', how: 'Collect 5 stars in Candy Kingdom' },
  { id: 'shape-architect', name: 'Shape Architect', art: 'shapes', color: '#1f9fd8', how: 'Collect 5 stars in Shape City' },
  { id: 'island-explorer', name: 'Island Explorer', art: 'ruler', color: '#1fae94', how: 'Collect 5 stars in Measurement Island' },
  { id: 'time-keeper', name: 'Time Keeper', art: 'clock', color: '#e6a800', how: 'Collect 5 stars in Time Town' },
  { id: 'market-star', name: 'Market Star', art: 'coin', color: '#4f9d3a', how: 'Collect 5 stars in Money Market' },
  { id: 'puzzle-master', name: 'Puzzle Master', art: 'puzzle', color: '#9b45b8', how: 'Collect 5 stars in Brain Puzzle Kingdom' },
  { id: 'world-traveller', name: 'World Traveller', art: 'planet', color: '#ff9f43', how: 'Play a game in all 10 worlds' },
  { id: 'level-up', name: 'Level Up', art: 'rocket', color: '#e2569b', how: 'Reach a trickier level' },
  ...GAMES.filter((g) => !g.bonus).map((g) => ({ id: `gold-${g.id}`, name: `${g.title} Gold`, art: g.sprite, color: '#ffd23f', how: `Get 3 stars in ${g.title}` })),
];

export interface StickerContext {
  gamesCompleted: number;
  coinsEarned: number;
  gameStars: Record<string, number>;
  progress: Record<string, SkillProgress>;
  lastGameId?: string;
  lastStars?: number;
  persevered?: boolean;
  levelledUp?: boolean;
  missionDone?: boolean;
}

const confident = (p?: SkillProgress) => !!p && (p.status === 'confident' || p.status === 'mastered');

export function earnedStickers(ctx: StickerContext, owned: string[]): string[] {
  const has = new Set(owned);
  const out: string[] = [];
  const give = (id: string, cond: boolean) => {
    if (cond && !has.has(id)) {
      has.add(id);
      out.push(id);
    }
  };
  give('first-steps', ctx.gamesCompleted >= 1);
  give('never-give-up', !!ctx.persevered);
  give('three-stars', ctx.lastStars === 3);
  give('daily-explorer', !!ctx.missionDone);
  give('ten-games', ctx.gamesCompleted >= 10);
  give('coin-collector', ctx.coinsEarned >= 50);
  give('forest-friend', worldStars(ctx.gameStars, 'forest') >= 5);
  give('village-helper', worldStars(ctx.gameStars, 'village') >= 5);
  give('mountain-climber', worldStars(ctx.gameStars, 'mountain') >= 5);
  give('counting-champ', confident(ctx.progress['count-10']));
  give('adding-ace', confident(ctx.progress['add-objects']));
  give('take-away-pro', confident(ctx.progress['sub-objects']));
  ([['star-captain', 'galaxy'], ['sweet-sharer', 'candy'], ['shape-architect', 'shape'], ['island-explorer', 'measure'], ['time-keeper', 'time'], ['market-star', 'money'], ['puzzle-master', 'puzzle']] as const).forEach(([id, w]) => give(id, worldStars(ctx.gameStars, w) >= 5));
  give('world-traveller', WORLDS.every((w) => gamesInWorld(w.id).some((g) => (ctx.gameStars[g.id] ?? 0) > 0)));
  give('level-up', !!ctx.levelledUp);
  for (const g of GAMES) if (!g.bonus) give(`gold-${g.id}`, (ctx.gameStars[g.id] ?? 0) >= 3);
  return out;
}

export interface Costume {
  id: string;
  name: string;
  price: number;
}

export const COSTUMES: Costume[] = [
  { id: 'flower', name: 'Flower', price: 10 },
  { id: 'bow', name: 'Bow', price: 15 },
  { id: 'party', name: 'Party hat', price: 20 },
  { id: 'scarf', name: 'Scarf', price: 20 },
  { id: 'glasses', name: 'Glasses', price: 25 },
  { id: 'crown', name: 'Crown', price: 40 },
];

export const MISSION_GAMES = 3;
export const MISSION_COINS = 10;

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
