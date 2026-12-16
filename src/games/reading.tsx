import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { IconBtn } from '../components/ui';
import { gapWord, genLetter, genRead, genSight, type LetterQ, type PicCard, type ReadQ, type SightQ } from './gen5';
import { defineGame, type GameProps } from './kit';

/* ───────────── 38 · Letter Sounds ───────────── */
function LetterSounds({ q, showHint, locked, t, say, onAnswer }: GameProps<LetterQ>) {
  const [wrong, setWrong] = useState<string[]>([]);
  const shown = q.mode === 'middle' ? gapWord(q.word) : showHint ? q.word : '';
  return (
    <div className="scene scene-read">
      <div className="read-picture">
        <Sprite kind={q.sprite} size={120} />
        <IconBtn icon="speaker" label={t('rd_hear_word')} onClick={() => say(q.word)} />
      </div>
      {shown && <p className="read-word" aria-label={q.mode === 'middle' ? q.word.replace(q.answer, ' blank ') : q.word}>{shown}</p>}
      {showHint && <p className="hint-line">{t(`rd_hint_${q.mode}`, { w: q.word, l: q.answer })}</p>}
      <div className="letter-row" role="group" aria-label="Letters">
        {q.options.map((l) => (
          <button type="button" key={l} className={`letter-tile ${wrong.includes(l) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(l)}
            onClick={() => { const ok = l === q.answer; if (ok) sfx('snap'); else { sfx('gentle'); setWrong((w) => [...w, l]); } onAnswer(ok, ok ? undefined : t('rd_listen_again', { w: q.word })); }}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
export const letterSounds = defineGame<LetterQ>({
  id: 'letter-sounds', generate: genLetter,
  prompt: (q, t) => t(`p_rd_${q.mode}`, { w: q.word }),
  answer: (q) => q.answer,
  Scene: LetterSounds,
});

/* ───────────── 39 · Read and Match ───────────── */
function Card({ c }: { c: PicCard }) {
  const row = (n: number, kind: string) => <span className="read-group">{Array.from({ length: n }, (_, i) => <Sprite key={i} kind={kind} size={n > 3 ? 30 : 44} />)}</span>;
  return <>{row(c.count, c.sprite)}{c.sprite2 && c.count2 ? row(c.count2, c.sprite2) : null}</>;
}
function ReadMatch({ q, showHint, locked, t, say, onAnswer }: GameProps<ReadQ>) {
  const [wrong, setWrong] = useState<number[]>([]);
  return (
    <div className="scene scene-read">
      <p className="read-sentence">{q.text}</p>
      {showHint && (
        <div className="hint-line read-hint">
          {t('rd_hint_read')} <IconBtn icon="speaker" label={t('rd_hear_word')} onClick={() => say(q.text)} />
        </div>
      )}
      <div className="read-cards">
        {q.cards.map((c, i) => (
          <button type="button" key={i} className={`object-card read-card ${wrong.includes(i) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(i)}
            onClick={() => { const ok = i === q.answer; if (ok) sfx('snap'); else setWrong((w) => [...w, i]); onAnswer(ok, ok ? undefined : t('rd_read_again')); }}>
            <Card c={c} />
          </button>
        ))}
      </div>
    </div>
  );
}
export const readMatch = defineGame<ReadQ>({
  id: 'read-match', generate: genRead,
  // The prompt never reads the words aloud: reading them is the game.
  prompt: (_q, t) => t('p_rd_read'),
  answer: (q) => q.text,
  Scene: ReadMatch,
});

/* ───────────── 40 · Sight Word Pop ───────────── */
function SightPop({ q, showHint, locked, t, say, onAnswer }: GameProps<SightQ>) {
  const [wrong, setWrong] = useState<string[]>([]);
  return (
    <div className="scene scene-read">
      <div className="read-picture">
        <IconBtn icon="speaker" size="lg" label={t('rd_hear_word')} onClick={() => say(q.word)} />
      </div>
      {showHint && <p className="hint-line">{t('rd_hint_sight', { l: q.word[0] })}</p>}
      <div className="sight-bubbles">
        {q.options.map((w) => (
          <button type="button" key={w} className={`sight-bubble ${wrong.includes(w) ? 'is-wrong' : ''} ${showHint && w === q.word ? 'glow' : ''}`} disabled={locked || wrong.includes(w)}
            onClick={() => { const ok = w === q.word; if (ok) sfx('pop'); else { setWrong((x) => [...x, w]); say(w); } onAnswer(ok, ok ? undefined : t('rd_that_says', { w })); }}>
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}
export const sightPop = defineGame<SightQ>({
  id: 'sight-pop', generate: genSight,
  prompt: (q, t) => t('p_rd_sight', { w: q.word }),
  answer: (q) => q.word,
  Scene: SightPop,
});
