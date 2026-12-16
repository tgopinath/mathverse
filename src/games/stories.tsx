import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices } from '../components/ui';
import { fracAnswer, genFrac, genStory, type FracQ, type StoryQ } from './gen3';
import { defineGame, type GameProps, type T } from './kit';

/* ───────────── 34 · Fraction Wall ───────────── */
export function Bar({ parts, shade, label, hint }: { parts: number; shade: number; label?: string; hint?: boolean }) {
  return (
    <div className={`frac-bar ${hint ? 'glow' : ''}`} role="img" aria-label={label ?? `${shade} of ${parts} parts shaded`}>
      {Array.from({ length: parts }, (_, i) => <i key={i} className={i < shade ? 'on' : ''} />)}
    </div>
  );
}

function FractionWall({ q, showHint, locked, t, onAnswer }: GameProps<FracQ>) {
  const [wrong, setWrong] = useState<number[]>([]);
  const choose = (i: number, ok: boolean) => {
    if (ok) sfx('snap'); else setWrong((w) => [...w, i]);
    onAnswer(ok, ok ? undefined : t(q.mode === 'bigger' ? 'frac_more_parts' : 'try_again_short'));
  };
  if (q.mode === 'bigger') {
    return (
      <div className="scene scene-frac">
        <div className="frac-choices">
          {q.dens.map((d, i) => (
            <button type="button" key={i} className={`frac-pick ${wrong.includes(i) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(i)}
              onClick={() => choose(i, i === q.answer)} aria-label={`One ${d === 2 ? 'half' : `out of ${d}`}`}>
              <span className="frac-card"><b>1</b><i /><b>{d}</b></span>
              <Bar parts={d} shade={1} hint={showHint && i === q.answer} />
            </button>
          ))}
        </div>
        {showHint && <p className="hint-line">{t('frac_hint_bigger')}</p>}
      </div>
    );
  }
  if (q.mode === 'equal') {
    const top = q.n * q.m;
    return (
      <div className="scene scene-frac">
        <div className="frac-stack">
          <div className="frac-row"><span className="frac-card"><b>{q.k}</b><i /><b>{q.n}</b></span><Bar parts={q.n} shade={q.k} /></div>
          <p className="equation">=</p>
          <div className="frac-row"><span className="frac-card"><b>?</b><i /><b>{top}</b></span><Bar parts={top} shade={showHint ? q.k * q.m : 0} /></div>
        </div>
        <div className="dock">
          <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.k * q.m; onAnswer(ok, ok ? undefined : t('frac_same_amount')); return ok; }} />
        </div>
      </div>
    );
  }
  return (
    <div className="scene scene-frac">
      <div className="frac-row"><span className="frac-card"><b>{q.k}</b><i /><b>10</b></span><Bar parts={10} shade={q.k} label={`${q.k} tenths shaded`} /></div>
      {showHint && <p className="hint-line">{t('frac_hint_tenths', { k: q.k })}</p>}
      <div className="object-grid four">
        {q.options.map((v, i) => (
          <button type="button" key={v} className={`object-card num ${wrong.includes(i) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(i)} onClick={() => choose(i, v === `0.${q.k}`)}>{v}</button>
        ))}
      </div>
    </div>
  );
}
export const fractionWall = defineGame<FracQ>({
  id: 'fraction-wall', generate: genFrac,
  prompt: (q, t) => (q.mode === 'bigger' ? t('p_frac_bigger') : q.mode === 'equal' ? t('p_frac_equal', { k: q.k, n: q.n, d: q.n * q.m }) : t('p_frac_decimal', { k: q.k })),
  answer: fracAnswer,
  Scene: FractionWall,
});

/* ───────────── 35 · Story Time ───────────── */
const storyVars = (q: StoryQ) => ({ who: q.who, a: q.a, b: q.b });
export const storyLines = (q: StoryQ, t: T) => [t(`st_${q.id}_1`, storyVars(q)), t(`st_${q.id}_2`, storyVars(q)), t(`st_${q.id}_q`, storyVars(q))];

function Items({ n, kind, faded = 0 }: { n: number; kind: string; faded?: number }) {
  return (
    <div className="story-items" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <span key={i} className={i >= n - faded ? 'gone' : ''}><Sprite kind={kind} size={30} /></span>)}
    </div>
  );
}

function StoryTime({ q, showHint, locked, t, say, onAnswer }: GameProps<StoryQ>) {
  const [page, setPage] = useState(0);
  const lines = storyLines(q, t);
  const next = () => { sfx('tap'); const p = page + 1; setPage(p); say(lines[p]); };
  const pictures = [
    q.kind === 'share' ? <Items key="p" n={q.a} kind={q.item} /> : q.kind === 'groups' ? null : <Items key="p" n={q.a} kind={q.item} />,
    q.kind === 'join' ? <Items key="p" n={q.b} kind={q.item} />
      : q.kind === 'leave' ? <Items key="p" n={q.a} kind={q.item} faded={q.b} />
      : q.kind === 'groups' ? (
        <div key="p" className="story-groups">{Array.from({ length: q.a }, (_, g) => <div key={g} className="story-plate"><Items n={q.b} kind={q.item} /></div>)}</div>
      ) : (
        <div key="p" className="story-groups">{Array.from({ length: q.b }, (_, g) => <div key={g} className="story-plate"><Sprite kind="plate" size={36} /></div>)}</div>
      ),
  ];
  return (
    <div className="scene scene-story">
      <div className="story-book" aria-live="polite">
        {lines.slice(0, page + 1).map((l, i) => (
          <div key={i} className="story-page pop-in">
            <p>{l}</p>
            {i < 2 && pictures[i]}
          </div>
        ))}
      </div>
      <div className="dock">
        {page < 2 ? (
          <Btn variant="sun" size="lg" disabled={locked} onClick={next}><Icon name="play" /> {t('story_next')}</Btn>
        ) : (
          <>
            {showHint && <p className="hint-line">{t(`story_hint_${q.kind}`)}</p>}
            <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.answer; onAnswer(ok); return ok; }} />
          </>
        )}
      </div>
    </div>
  );
}
export const storyTime = defineGame<StoryQ>({
  id: 'story-time', generate: genStory,
  prompt: (q, t) => storyLines(q, t)[0],
  answer: (q) => q.answer,
  Scene: StoryTime,
});
