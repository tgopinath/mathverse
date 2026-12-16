import { useEffect, useRef, useState } from 'react';
import { TRACKS, WORLDS, gamesInWorld, skillById, worldById, type WorldId } from '../data/curriculum';
import { useChild } from '../lib/hooks';
import { playMusic, say, sfx } from '../lib/audio';
import { sessionsFor } from '../lib/store';
import { isWorldComplete, starsBefore, starsNeeded, worldStars } from '../lib/rewards';
import { recommendNext } from '../lib/recommend';
import { Companion } from '../components/Companion';
import { Icon, IconBtn, StarIcon, StarRow, go } from '../components/ui';
import { Sprite } from '../art/Sprites';
import { Shell } from './Child';

export const WORLD_ART: Record<WorldId, string> = {
  forest: 'tree', village: 'house', mountain: 'mountain', galaxy: 'rocket', candy: 'candy',
  shape: 'shapes', measure: 'ruler', time: 'clock', money: 'coin', puzzle: 'puzzle', words: 'book',
};

const STEP = 168;
const xFor = (i: number) => [30, 68, 34, 70, 30, 66, 32, 70, 30, 68, 34][i];

/* ───────── World map ───────── */
export function WorldMap() {
  const { child, t, stars, unlocked, settings } = useChild();
  // Free worlds (Word Garden) are always open, so they don't mark how far the child has come.
  const current = WORLDS.reduce((acc, w, i) => (unlocked.has(w.id) && !w.free ? i : acc), 0);
  const [walker, setWalker] = useState(current);
  const [walking, setWalking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    playMusic([60, 62, 64, 67, 69, 67, 64, 62]);
  }, []);
  useEffect(() => {
    document.getElementById(`node-${current}`)?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
  }, [current]);
  if (!child) return null;
  const H = WORLDS.length * STEP + 80;
  const pts = WORLDS.map((_, i) => ({ x: xFor(i), y: 90 + i * STEP }));
  const path = pts.reduce((d, p, i) => (i === 0 ? `M${p.x} ${p.y}` : `${d} C${pts[i - 1].x} ${p.y - STEP / 2}, ${p.x} ${pts[i - 1].y + STEP / 2}, ${p.x} ${p.y}`), '');

  const visit = (i: number) => {
    const w = WORLDS[i];
    if (!w.open) {
      sfx('gentle');
      setNote(`${w.title}: ${t('coming_soon')}`);
      return;
    }
    if (!unlocked.has(w.id)) {
      sfx('gentle');
      const msg = t('locked_any', { n: starsNeeded(w.id, child.ageGroup) - starsBefore(w.id, stars) });
      setNote(msg);
      say(msg);
      return;
    }
    sfx('whoosh');
    setWalking(true);
    setWalker(i);
    window.setTimeout(() => go(`/world/${w.id}`), settings.reducedMotion ? 50 : 950);
  };

  return (
    <Shell tab="map">
      <div className="map" ref={scroller}>
        <div className="map-canvas" style={{ height: H }}>
          <span className="cloud c1" /><span className="cloud c2" /><span className="cloud c3" />
          <span className="bird b1" /><span className="bird b2" />
          <svg className="map-path" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden>
            <path d={path} vectorEffect="non-scaling-stroke" className="path-base" />
            <path d={path} vectorEffect="non-scaling-stroke" className="path-dash" />
          </svg>
          {WORLDS.map((w, i) => {
            const open = unlocked.has(w.id);
            const done = isWorldComplete(w.id, stars);
            return (
              <button
                type="button"
                id={`node-${i}`}
                key={w.id}
                className={`map-node ${open ? 'is-open' : 'is-locked'} ${!w.open ? 'is-soon' : ''} ${done ? 'is-done' : ''}`}
                style={{ left: `${pts[i].x}%`, top: pts[i].y, ['--w' as string]: w.color, ['--w2' as string]: w.color2 }}
                onClick={() => visit(i)}
                aria-label={`${w.title}${open ? '' : w.open ? ', locked' : ', coming soon'}`}
              >
                <span className="node-disc">
                  <Sprite kind={WORLD_ART[w.id]} color={w.color} size={64} />
                  {!open && <span className="node-lock"><Icon name="lock" size={20} /></span>}
                  {done && <span className="node-badge"><StarIcon size={26} /></span>}
                </span>
                <span className="node-label">{w.title}</span>
                {open && <span className="node-stars"><StarIcon size={16} /> {worldStars(stars, w.id)}</span>}
                {!w.open && <span className="node-soon">{t('coming_soon')}</span>}
              </button>
            );
          })}
          <div className={`walker ${walking ? 'is-walking' : ''}`} style={{ left: `${pts[walker].x + (pts[walker].x < 50 ? 25 : -25)}%`, top: pts[walker].y - 60 }} aria-hidden>
            <Companion kind={child.companion} mood={walking ? 'walk' : 'idle'} costume={child.wearing} size={58} />
          </div>
        </div>
      </div>
      {note && (
        <div className="toast map-toast" role="status" onClick={() => setNote(null)}>{note}</div>
      )}
    </Shell>
  );
}

/* ───────── World landing ───────── */
export function WorldScreen({ id }: { id: string }) {
  const { db, child, t, stars, progress, unlocked } = useChild();
  const w = worldById(id);
  useEffect(() => {
    if (w?.music.length) playMusic(w.music);
  }, [w]);
  if (!child || !w || !unlocked.has(w.id)) {
    go('/map');
    return null;
  }
  const games = gamesInWorld(w.id);
  const rec = recommendNext(child.ageGroup, progress, sessionsFor(child.id, db), new Set([w.id]));
  const skills = [...new Set(games.flatMap((g) => [...g.skills, ...Object.values(g.levelSkills ?? {}).flat()]))].filter((s) => skillById(s).ages.includes(child.ageGroup));
  const sum = worldStars(stars, w.id);

  return (
    <Shell tab="world">
      <section className="world-hero" style={{ ['--w' as string]: w.color, ['--w2' as string]: w.color2, ['--sky' as string]: w.sky }}>
        <IconBtn icon="back" label="Back to map" className="hero-back" onClick={() => go('/map')} />
        <Sprite kind={WORLD_ART[w.id]} color={w.color} size={96} className="hero-emblem" />
        <h1>{w.title}</h1>
        <p>{w.tagline}</p>
        <span className="chip"><StarIcon size={20} /> {sum} / {games.length * 3}</span>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>{t('learn_here')}</h2>
          <IconBtn icon="speaker" label="Read aloud" onClick={() => say(w.objectives.join('. '))} />
        </div>
        <ul className="objectives">
          {w.objectives.map((o) => <li key={o}>{o}</li>)}
        </ul>
        <div className="skill-meters">
          {skills.map((s) => {
            const p = progress[s];
            const m = p?.mastery ?? 0;
            return (
              <div key={s} className="skill-meter">
                <span>{skillById(s).title}</span>
                <span className="meter"><i style={{ width: `${Math.max(m, 4)}%` }} /></span>
              </div>
            );
          })}
        </div>
      </section>

      <h2 className="section-title">{t('games')}</h2>
      <div className="game-grid">
        {games.map((g) => {
          const lvl = progress[g.skills[0]]?.level ?? TRACKS[child.ageGroup].startLevel;
          const best = stars[g.id] ?? 0;
          return (
            <button type="button" key={g.id} className="game-card" style={{ ['--w' as string]: w.color, ['--w2' as string]: w.color2 }} onClick={() => { sfx('tap'); go(`/play/${g.id}`); }}>
              {rec?.game.id === g.id && <span className="ribbon">{t('recommended')}</span>}
              <span className="game-thumb"><Sprite kind={g.sprite} size={78} /></span>
              <b>{g.title}</b>
              <span className="game-blurb">{g.blurb}</span>
              <span className="game-meta">
                <span className="level-pill small" aria-label={`Level ${lvl}`}>{[1, 2, 3].map((i) => <i key={i} className={i <= lvl ? 'on' : ''} />)}</span>
                <StarRow n={best} size={18} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="world-friends" aria-hidden>
        <Companion kind={child.companion} mood="idle" costume={child.wearing} size={80} />
      </div>
    </Shell>
  );
}
