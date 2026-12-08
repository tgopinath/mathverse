import { useRef, useState } from 'react';
import { BALLOON_COLORS, CANDY_COLORS, Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices, NumberPad } from '../components/ui';
import { Companion } from '../components/Companion';
import { genCandy, genPop, type CandyQ, type PopQ } from './generators';
import { Badge, DragGhost, defineGame, useAutoCount, useDrag, useLayout, type GameProps } from './kit';

/* ───────────── 7 · Balloon Pop ───────────── */
function BalloonPop({ q, showHint, locked, t, say, onAnswer }: GameProps<PopQ>) {
  const [popped, setPopped] = useState<number[]>([]);
  const [step, setStep] = useState<'pop' | 'count'>('pop');
  const spots = useLayout(q.start * 13 + q.pop, q.start);
  const remaining = q.start - popped.length;
  const auto = useAutoCount(showHint && step === 'count' && q.mode === 'pop', remaining, say, 600);
  const left = Array.from({ length: q.start }, (_, i) => i).filter((i) => !popped.includes(i));

  const tap = (i: number) => {
    if (locked || step !== 'pop') return;
    if (q.mode === 'pop' && popped.length >= q.pop) return;
    sfx('pop');
    const p = [...popped, i];
    setPopped(p);
    say(String(p.length));
    if (q.mode === 'pop' && p.length === q.pop) window.setTimeout(() => setStep('count'), 400);
  };

  return (
    <div className="scene scene-peak">
      <div className="pop-counter" aria-live="polite">
        {q.mode === 'pop' ? (
          <span className="pop-dots">{Array.from({ length: q.pop }, (_, i) => <i key={i} className={i < popped.length ? 'on' : ''} />)}</span>
        ) : (
          <span className="target-seq"><b>{q.start}</b><i>−</i><b className="q">?</b><i>=</i><b>{q.remain}</b></span>
        )}
      </div>
      <div className="field sky-field">
        {spots.map((s, i) =>
          popped.includes(i) ? (
            <span key={i} className="burst" style={{ left: `${s.x}%`, top: `${s.y}%` }} aria-hidden />
          ) : (
            <button
              type="button"
              key={i}
              className="balloon"
              style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${(i * 0.41) % 2}s` }}
              disabled={locked || step !== 'pop'}
              aria-label="Balloon. Tap to pop."
              onClick={() => tap(i)}
            >
              <Sprite kind="balloon" color={BALLOON_COLORS[i % BALLOON_COLORS.length]} size={q.start > 10 ? 52 : 64} />
              {showHint && step === 'count' && left.indexOf(i) < auto && <Badge n={left.indexOf(i) + 1} />}
            </button>
          ),
        )}
      </div>
      <div className="dock">
        {step === 'count' ? (
          <>
            <p className="dock-q">{q.mode === 'pop' ? t('how_many_left') : t('how_many_popped')}</p>
            <NumberChoices
              options={q.options}
              disabled={locked}
              onPick={(n) => {
                const ok = n === (q.mode === 'pop' ? q.remain : q.pop);
                onAnswer(ok);
                return ok;
              }}
            />
          </>
        ) : q.mode === 'until' ? (
          <div className="hop-controls">
            <Btn variant="secondary" size="lg" disabled={locked || !popped.length} onClick={() => setPopped((p) => p.slice(0, -1))}>
              <Icon name="restart" /> Undo
            </Btn>
            <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
              if (remaining === q.remain) {
                sfx('snap');
                setStep('count');
              } else onAnswer(false, remaining > q.remain ? t('too_many', { n: q.remain }) : t('too_few', { n: q.remain }));
            }}>
              <Icon name="check" /> {t('done')}
            </Btn>
          </div>
        ) : (
          <p className="dock-q">{t(q.pop === 1 ? 'p_pop_1' : 'p_pop', { b: q.pop })}</p>
        )}
      </div>
    </div>
  );
}

export const balloonPop = defineGame<PopQ>({
  id: 'balloon-pop',
  generate: genPop,
  prompt: (q, t) => (q.mode === 'pop' ? t(q.pop === 1 ? 'p_pop_1' : 'p_pop', { b: q.pop }) : t('p_pop_until', { c: q.remain })),
  answer: (q) => (q.mode === 'pop' ? q.remain : q.pop),
  Scene: BalloonPop,
});

/* ───────────── 8 · Candy Takeaway ───────────── */
function CandyTakeaway({ q, showHint, locked, t, say, onAnswer }: GameProps<CandyQ>) {
  const [given, setGiven] = useState<number[]>([]);
  const plateRef = useRef<HTMLDivElement>(null);
  const jar = Array.from({ length: q.a }, (_, i) => i).filter((i) => !given.includes(i));
  const give = (id: number) => {
    if (locked || given.includes(id)) return;
    sfx('snap');
    setGiven((g) => [...g, id]);
    say(String(given.length + 1));
  };
  const { drag, begin } = useDrag(plateRef, (id, onTarget, tap) => {
    if (tap || onTarget) give(id);
  });
  const ready = given.length === q.b;
  const auto = useAutoCount(showHint && ready, jar.length, say, 550);
  return (
    <div className="scene scene-candy">
      <div className="candy-row">
        <div className="jar" aria-label={`Jar with ${jar.length} candies`}>
          <div className="ten-frame">
            {Array.from({ length: q.a }, (_, i) => i).map((i) =>
              given.includes(i) ? (
                <span key={i} className="candy-slot" aria-hidden />
              ) : (
                <button type="button" key={i} className={`candy ${drag?.id === i ? 'is-dragging' : ''}`} disabled={locked || ready} aria-label="Candy. Tap or drag to Bunny." onPointerDown={(e) => begin(i, e)}>
                  <Sprite kind="candy" color={CANDY_COLORS[i % CANDY_COLORS.length]} size={q.a > 10 ? 30 : 36} />
                  {showHint && ready && jar.indexOf(i) < auto && <Badge n={jar.indexOf(i) + 1} />}
                </button>
              ),
            )}
          </div>
        </div>
        <div className="friend">
          <Companion kind="rabbit" mood={ready ? 'happy' : 'idle'} size={64} />
          <div className="plate" ref={plateRef} aria-label={`Plate with ${given.length} candies`}>
            {given.map((id) => (
              <button type="button" key={id} className="candy" disabled={locked} aria-label="Candy on the plate. Tap to put back." onClick={() => setGiven((g) => g.filter((x) => x !== id))}>
                <Sprite kind="candy" color={CANDY_COLORS[id % CANDY_COLORS.length]} size={28} />
              </button>
            ))}
          </div>
          <span className="want">{given.length}/{q.b}</span>
        </div>
      </div>
      {ready && <p className="equation">{q.a} − {q.b} = ?</p>}
      <div className="dock">
        {ready ? (
          <>
            <p className="dock-q">{t('how_many_left')}</p>
            <NumberPad disabled={locked} max={2} onSubmit={(n) => { const ok = n === q.a - q.b; onAnswer(ok); return ok; }} />
          </>
        ) : (
          <p className="dock-q">{given.length > q.b ? t('too_many', { n: q.b }) : t('give_more', { n: q.b })}</p>
        )}
      </div>
      <DragGhost drag={drag} kind="candy" color={drag ? CANDY_COLORS[drag.id % CANDY_COLORS.length] : undefined} size={48} />
    </div>
  );
}

export const candyTakeaway = defineGame<CandyQ>({
  id: 'candy-takeaway',
  generate: genCandy,
  prompt: (q, t) => t(q.b === 1 ? 'p_candy_1' : 'p_candy', { b: q.b }),
  answer: (q) => q.a - q.b,
  Scene: CandyTakeaway,
});
