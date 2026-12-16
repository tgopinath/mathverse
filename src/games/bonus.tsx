import { useEffect, useMemo, useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { answerText as answerOf, assetUrl, getContent, publishedFor, type Question } from '../lib/content';
import type { Level } from '../lib/learning';
import { shuffle, type Rng } from '../lib/rng';
import { NumberChoices, NumberPad } from '../components/ui';
import { Quantity } from './core2';
import { defineGame, useLayout, type GameDef, type GameProps } from './kit';
import type { WorldId } from '../data/curriculum';

/** Picks a published question for the world, closest to the child's level, avoiding recent repeats. */
const recent: Record<string, string[]> = {};
export function pickQuestion(worldId: string, level: Level, rng: Rng, pool: Question[] = publishedFor(worldId)): Question | null {
  if (!pool.length) return null;
  const seen = recent[worldId] ?? [];
  const byGap = (q: Question) => Math.abs(q.difficulty - level) * 10 + (seen.includes(q.id) ? 5 : 0);
  const best = Math.min(...pool.map(byGap));
  const options = pool.filter((q) => byGap(q) === best);
  const q = options[Math.floor(rng() * options.length)];
  recent[worldId] = [...seen, q.id].slice(-Math.max(1, Math.min(4, pool.length - 1)));
  return q;
}

export function AssetImage({ id, alt = '' }: { id?: string; alt?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (id) void assetUrl(id).then((u) => live && setUrl(u));
    return () => void (live = false);
  }, [id]);
  return url ? <img className="q-image" src={url} alt={alt} /> : null;
}

/** Renders any question-bank question. Used by Bonus Challenges and by the admin preview. */
export function QuestionScene({ q, showHint, locked, say, onAnswer }: Pick<GameProps<Question>, 'q' | 'showHint' | 'locked' | 'say' | 'onAnswer'>) {
  const c = q.config;
  return (
    <div className="scene scene-bonus">
      {q.imageAsset && <AssetImage id={q.imageAsset} alt={q.instructions} />}
      {showHint && q.hint && <p className="hint-line">{q.hint}</p>}
      {q.type === 'choice' && <Choice q={q} locked={locked} onAnswer={onAnswer} say={say} />}
      {q.type === 'fill' && (
        <>
          <p className="equation big">{(c.template ?? '').split('_').map((part, i) => (i === 0 ? part : <span key={i}><b className="blank">?</b>{part}</span>))}</p>
          <div className="dock"><NumberPad disabled={locked} onSubmit={(n) => { const ok = n === c.answer; onAnswer(ok); return ok; }} /></div>
        </>
      )}
      {q.type === 'count' && <Count q={q} locked={locked} onAnswer={onAnswer} />}
      {q.type === 'order' && <Order q={q} locked={locked} onAnswer={onAnswer} say={say} showHint={showHint} />}
      {q.type === 'compare' && <Compare q={q} locked={locked} onAnswer={onAnswer} showHint={showHint} />}
      {q.type === 'match' && <Match q={q} locked={locked} onAnswer={onAnswer} />}
      {q.type === 'numberline' && <Line q={q} locked={locked} onAnswer={onAnswer} showHint={showHint} />}
    </div>
  );
}

type P = { q: Question; locked: boolean; onAnswer: (ok: boolean, msg?: string) => void; say?: (s: string) => void; showHint?: boolean };

function Choice({ q, locked, onAnswer, say }: P) {
  const c = q.config;
  const [wrong, setWrong] = useState<number[]>([]);
  return (
    <>
      {c.sprite && <div className="q-picture">{Array.from({ length: Math.min(c.count ?? 1, 20) }, (_, i) => <Sprite key={i} kind={c.sprite!} size={44} />)}</div>}
      <div className="dock">
        <div className="word-choices">
          {(c.options ?? []).map((o, i) => (
            <button type="button" key={i} className={`word-choice ${wrong.includes(i) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(i)} onClick={() => {
              say?.(o);
              const ok = i === c.answer;
              if (!ok) setWrong((w) => [...w, i]);
              onAnswer(ok);
            }}>{o}</button>
          ))}
        </div>
      </div>
    </>
  );
}

function Count({ q, locked, onAnswer }: P) {
  const c = q.config;
  const spots = useLayout((c.count ?? 1) * 31 + q.id.length, c.count ?? 1);
  return (
    <>
      <div className="field">
        {spots.map((s, i) => <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%` }}><Sprite kind={c.sprite || 'apple'} size={(c.count ?? 1) > 10 ? 44 : 60} /></span>)}
      </div>
      <div className="dock">
        <NumberChoices options={(c.options ?? []).map(Number).sort((a, b) => a - b)} disabled={locked} onPick={(n) => { const ok = n === c.count; onAnswer(ok); return ok; }} />
      </div>
    </>
  );
}

function Order({ q, locked, onAnswer, say, showHint }: P) {
  const c = q.config;
  const sorted = useMemo(() => [...(c.numbers ?? [])].sort((a, b) => (c.descending ? b - a : a - b)), [c]);
  const tiles = useMemo(() => {
    let s = shuffle(Math.random, c.numbers ?? []);
    if (s.join() === sorted.join()) s = [...s].reverse();
    return s;
  }, [c, sorted]);
  const [done, setDone] = useState<number[]>([]);
  const next = sorted[done.length];
  return (
    <>
      <div className="path-stones">{sorted.map((_, i) => <span key={i} className={`path-stone ${done[i] === undefined ? 'is-blank' : ''}`}>{done[i] ?? '?'}</span>)}</div>
      <div className="dock">
        <div className="choices">
          {tiles.map((v) => (
            <button type="button" key={v} className={`choice ${showHint && v === next ? 'glow' : ''}`} disabled={locked || done.includes(v)} onClick={() => {
              say?.(String(v));
              if (v === next) {
                sfx('snap');
                const d = [...done, v];
                setDone(d);
                if (d.length === sorted.length) onAnswer(true);
              } else onAnswer(false);
            }}>{v}</button>
          ))}
        </div>
      </div>
    </>
  );
}

function Compare({ q, locked, onAnswer, showHint }: P) {
  const c = q.config;
  const sides = [c.left ?? 0, c.right ?? 0];
  const want = c.ask === 'fewer' ? Math.min(...sides) : Math.max(...sides);
  return (
    <div className="compare-sides">
      {sides.map((n, i) => (
        <button type="button" key={i} className={`compare-item group ${showHint && n === want ? 'glow' : ''}`} disabled={locked} onClick={() => onAnswer(n === want)} aria-label={`Group of ${n}`}>
          <span className="q-picture">{Array.from({ length: n }, (_, k) => <Sprite key={k} kind={c.sprite || 'star'} size={n > 10 ? 26 : 34} />)}</span>
          {showHint && <b>{n}</b>}
        </button>
      ))}
    </div>
  );
}

function Match({ q, locked, onAnswer }: P) {
  const nums = q.config.pairs ?? [];
  const right = useMemo(() => shuffle(Math.random, nums), [nums]);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  return (
    <div className="match-board">
      <div className="match-col">
        {nums.map((n) => (
          <button type="button" key={n} className={`match-btn num ${sel === n ? 'is-sel' : ''} ${done.includes(n) ? 'is-done' : ''}`} disabled={locked || done.includes(n)} onClick={() => { sfx('tap'); setSel(n); }}>{n}</button>
        ))}
      </div>
      <div className="match-col">
        {right.map((n) => (
          <button type="button" key={n} className={`match-btn ${done.includes(n) ? 'is-done' : ''}`} disabled={locked || done.includes(n) || sel === null} aria-label={`${n} dots`} onClick={() => {
            if (sel === n) {
              sfx('snap');
              const d = [...done, n];
              setDone(d);
              setSel(null);
              if (d.length === nums.length) onAnswer(true);
            } else onAnswer(false);
          }}><Quantity n={n} rep="dots" /></button>
        ))}
      </div>
    </div>
  );
}

function Line({ q, locked, onAnswer, showHint }: P) {
  const c = q.config;
  const stones = Array.from({ length: (c.max ?? 0) - (c.min ?? 0) + 1 }, (_, i) => (c.min ?? 0) + i);
  return (
    <div className="numberline">
      <div className="stones" style={{ gridTemplateColumns: `repeat(${stones.length}, 1fr)` }}>
        {stones.map((v) => (
          <button type="button" key={v} className={`stone ${showHint && v === c.answer ? 'glow' : ''}`} disabled={locked} onClick={() => onAnswer(v === c.answer)}><span>{v}</span></button>
        ))}
      </div>
    </div>
  );
}

const WORLD_IDS: WorldId[] = ['forest', 'village', 'mountain', 'galaxy', 'candy', 'shape', 'measure', 'time', 'money', 'puzzle', 'words'];

export const BONUS_DEFS: GameDef[] = WORLD_IDS.map((w) =>
  defineGame<Question>({
    id: `bonus-${w}`,
    generate: (level, rng) => pickQuestion(w, level, rng) ?? getContent().questions[0],
    prompt: (q) => q?.instructions ?? '',
    answer: (q) => (q ? answerOf(q) : ''),
    Scene: (p: GameProps<Question>) => (p.q ? <QuestionScene {...p} /> : null),
    skillsFor: (q) => (q ? [q.skillId] : []),
    audio: (q) => q?.audioAsset,
    praise: (q) => q?.feedback || undefined,
  }),
);

