import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { ClockFace, Money } from '../art/Extra';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices } from '../components/ui';
import {
  genChange, genClock, genFill, genLogic, genMaze, genMeasure, genPlanner, genShop, genSudoku, makeAmount, sudokuSolved,
  type ChangeQ, type ClockQ, type FillQ, type LogicQ, type MazeQ, type MeasureQ, type PlannerQ, type ShopQ, type SudokuQ,
} from './gen2';
import { defineGame, type GameProps } from './kit';

/* ═════════ Measurement Island ═════════ */
function MeasuringMission({ q, showHint, locked, t, say, onAnswer }: GameProps<MeasureQ>) {
  const [blocks, setBlocks] = useState(0);
  const [pan, setPan] = useState<number[]>([]);
  if (q.mode === 'compare') {
    const max = Math.max(...q.sizes);
    return (
      <div className="scene scene-island">
        <div className={`compare-row ${q.ask === 'taller' ? 'tall' : ''}`}>
          {q.sizes.map((s, i) => (
            <button type="button" key={i} className={`compare-item ${showHint && i === q.answer ? 'glow' : ''}`} disabled={locked} onClick={() => onAnswer(i === q.answer)} aria-label={`Item ${i + 1}`}>
              {q.ask === 'longer' || q.ask === 'shorter' ? (
                <span className="ribbon-bar" style={{ width: `${(s / max) * 100}%` }} />
              ) : q.ask === 'taller' ? (
                <span style={{ display: 'grid', placeItems: 'end center', height: 170 }}><Sprite kind="tree" size={40 + s * 18} /></span>
              ) : (
                <span className="weight-thing"><Sprite kind={s === max ? 'giftbox' : 'ball'} size={50 + s * 6} /><small>{showHint ? `${s} kg` : ''}</small></span>
              )}
            </button>
          ))}
        </div>
        <div className="dock"><p className="dock-q">{t(`ask_${q.ask}`)}</p></div>
      </div>
    );
  }
  if (q.mode === 'blocks') {
    return (
      <div className="scene scene-island">
        <div className="measure-bench">
          <span className="worm" style={{ width: `${q.length * 10}%` }} aria-label="Caterpillar to measure"><Sprite kind="ladybug" size={34} /></span>
          <span className="block-line">{Array.from({ length: blocks }, (_, i) => <i key={i} className="drop-in">{showHint ? i + 1 : ''}</i>)}</span>
          <span className="tick-row">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</span>
        </div>
        <div className="dock">
          <div className="hop-controls">
            <Btn variant="secondary" size="lg" disabled={locked || blocks === 0} onClick={() => setBlocks(blocks - 1)}>−</Btn>
            <Btn variant="secondary" size="lg" disabled={locked || blocks >= 10} onClick={() => { sfx('snap'); setBlocks(blocks + 1); say(String(blocks + 1)); }}>+ {t('block')}</Btn>
            <Btn variant="sun" size="lg" disabled={locked || !blocks} onClick={() => onAnswer(blocks === q.length, blocks > q.length ? t('too_long') : t('too_short'))}><Icon name="check" /> {t('done')}</Btn>
          </div>
        </div>
      </div>
    );
  }
  const onPan = pan.reduce((a, b) => a + b, 0);
  const tilt = Math.max(-14, Math.min(14, (q.weight - onPan) * 3));
  return (
    <div className="scene scene-island">
      <div className="balance">
        <div className="beam" style={{ transform: `rotate(${-tilt}deg)` }}>
          <span className="pan left"><Sprite kind="giftbox" size={58} /><b>{q.weight} kg</b></span>
          <span className="pan right">{pan.map((w, i) => <button type="button" key={i} className="kg" onClick={() => setPan(pan.filter((_, j) => j !== i))} aria-label={`${w} kilogram weight, tap to remove`}>{w}</button>)}</span>
        </div>
        <span className="post" />
      </div>
      {showHint && <p className="hint-line">{onPan} / {q.weight} kg</p>}
      <div className="dock">
        <div className="hop-controls">
          {[1, 2, 5].map((w) => (
            <button type="button" key={w} className="kg big" disabled={locked} onClick={() => { sfx('snap'); setPan([...pan, w]); }} aria-label={`Add ${w} kilogram`}>{w}<small>kg</small></button>
          ))}
          <Btn variant="sun" size="lg" disabled={locked || !pan.length} onClick={() => onAnswer(onPan === q.weight, onPan > q.weight ? t('too_heavy') : t('too_light'))}><Icon name="check" /> {t('done')}</Btn>
        </div>
      </div>
    </div>
  );
}
export const measuringMission = defineGame<MeasureQ>({
  id: 'measuring-mission', generate: genMeasure,
  prompt: (q, t) => (q.mode === 'compare' ? t(`ask_${q.ask}`) : q.mode === 'blocks' ? t('p_blocks') : t('p_balance', { n: q.weight })),
  answer: (q) => (q.mode === 'compare' ? `item ${q.answer + 1}` : q.mode === 'blocks' ? `${q.length} blocks` : `${q.weight} kg`),
  Scene: MeasuringMission,
});

function Jug({ level, cap, marks = 0 }: { level: number; cap?: number; marks?: number }) {
  return (
    <span className="jug" aria-hidden>
      <i className="water" style={{ height: `${Math.min(1, level) * 100}%` }} />
      {cap && Array.from({ length: cap - 1 }, (_, i) => <b key={i} className="mark" style={{ bottom: `${((i + 1) / cap) * 100}%` }} />)}
      {marks > 0 && <b className="mark target" style={{ bottom: `${(marks / (cap ?? 10)) * 100}%` }} />}
    </span>
  );
}
function FillItUp({ q, showHint, locked, t, say, onAnswer }: GameProps<FillQ>) {
  const [cups, setCups] = useState(0);
  if (q.mode === 'which') {
    const ans = q.levels.indexOf(q.ask === 'full' ? 1 : q.ask === 'empty' ? 0 : 0.5);
    return (
      <div className="scene scene-island">
        <div className="compare-row">
          {q.levels.map((l, i) => (
            <button type="button" key={i} className={`compare-item ${showHint && i === ans ? 'glow' : ''}`} disabled={locked} onClick={() => onAnswer(i === ans)} aria-label={`Glass ${i + 1}`}><Jug level={l} /></button>
          ))}
        </div>
        <div className="dock"><p className="dock-q">{t(`ask_${q.ask}`)}</p></div>
      </div>
    );
  }
  if (q.mode === 'pour') {
    return (
      <div className="scene scene-island">
        <div className="pour-row">
          <Jug level={cups / q.cap} cap={q.cap} marks={q.cups} />
        </div>
        <p className="equation">{showHint ? `${cups} / ${q.cups}` : cups ? cups : ''}</p>
        <div className="dock">
          <div className="hop-controls">
            <Btn variant="secondary" size="lg" disabled={locked || !cups} onClick={() => setCups(cups - 1)}>−</Btn>
            <Btn variant="secondary" size="lg" disabled={locked || cups >= q.cap} onClick={() => { sfx('pop'); setCups(cups + 1); say(String(cups + 1)); }}><Sprite kind="cup" size={34} /> {t('pour')}</Btn>
            <Btn variant="sun" size="lg" disabled={locked || !cups} onClick={() => onAnswer(cups === q.cups, cups > q.cups ? t('too_many', { n: q.cups }) : t('too_few', { n: q.cups }))}><Icon name="check" /> {t('done')}</Btn>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="scene scene-island">
      <div className="pour-row"><Jug level={q.has / q.cap} cap={q.cap} /></div>
      <p className="equation">{q.has} + ? = {q.cap}</p>
      <div className="dock">
        <p className="dock-q">{t('how_many_more')}</p>
        <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.cap - q.has; onAnswer(ok); return ok; }} />
      </div>
    </div>
  );
}
export const fillItUp = defineGame<FillQ>({
  id: 'fill-it-up', generate: genFill,
  prompt: (q, t) => (q.mode === 'which' ? t(`ask_${q.ask}`) : q.mode === 'pour' ? t('p_pour', { n: q.cups }) : t('p_more', { c: q.cap, h: q.has })),
  answer: (q) => (q.mode === 'which' ? q.ask : q.mode === 'pour' ? `${q.cups} cups` : q.cap - q.has),
  Scene: FillItUp,
});

/* ═════════ Time Town ═════════ */
export const timeWords = (h: number, m: number) =>
  m === 0 ? `${h} o'clock` : m === 30 ? `half past ${h}` : m === 15 ? `quarter past ${h}` : m === 45 ? `quarter to ${h % 12 + 1}` : `${h}:${String(m).padStart(2, '0')}`;

function ClockAdventure({ q, level, showHint, locked, t, onAnswer }: GameProps<ClockQ>) {
  const [h, setH] = useState(q.h === 12 ? 6 : 12);
  const [m, setM] = useState(0);
  const snap = (v: number) => (Math.round(v / q.snap) * q.snap) % 60;
  return (
    <div className="scene scene-town">
      <div className="time-card">
        <b>{timeWords(q.h, q.m)}</b>
        {level > 1 && <span className="digital">{q.h}:{String(q.m).padStart(2, '0')}</span>}
      </div>
      <div className="clock-wrap">
        <ClockFace h={h} m={m} size={230} showMinutes={level === 3} onChange={(nh, nm) => { if (locked) return; if (nh !== h) sfx('tap'); setH(nh); setM(q.snap === 60 ? 0 : snap(nm)); }} />
      </div>
      {showHint && <p className="hint-line">{t('hint_clock', { h: q.h, m: q.m })}</p>}
      <div className="dock">
        <div className="hop-controls">
          <Btn variant="secondary" disabled={locked} onClick={() => setH(h % 12 + 1)}>{t('hour')} +</Btn>
          {q.snap < 60 && <Btn variant="secondary" disabled={locked} onClick={() => { const nm = (m + q.snap) % 60; setM(nm); }}>{t('minutes')} +{q.snap}</Btn>}
          <Btn variant="sun" size="lg" disabled={locked} onClick={() => onAnswer(h === q.h && m === q.m, h !== q.h ? t('short_hand') : t('long_hand'))}><Icon name="check" /> {t('done')}</Btn>
        </div>
      </div>
    </div>
  );
}
export const clockAdventure = defineGame<ClockQ>({ id: 'clock-adventure', generate: genClock, prompt: (q, t) => t('p_clock', { w: timeWords(q.h, q.m) }), answer: (q) => timeWords(q.h, q.m), Scene: ClockAdventure });

const ROUTINE_ART: Record<string, string> = { wake: 'sun', brush: 'toothbrush', breakfast: 'bowl', school: 'bag', play: 'ball', dinner: 'plate', sleep: 'bed' };
function DayPlanner({ q, showHint, locked, t, say, onAnswer }: GameProps<PlannerQ>) {
  const [done, setDone] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  if (q.mode === 'routine') {
    const next = q.order[done.length];
    return (
      <div className="scene scene-town">
        <div className="timeline">
          {q.order.map((_, i) => <span key={i} className={`tl-slot ${done[i] ? 'on' : ''}`}>{done[i] ? <Sprite kind={ROUTINE_ART[done[i]]} size={44} /> : i + 1}</span>)}
        </div>
        <div className="routine-grid">
          {q.shuffled.map((r) => (
            <button type="button" key={r} className={`routine-card ${done.includes(r) ? 'is-gone' : ''} ${shake === r ? 'wiggle' : ''} ${showHint && r === next ? 'glow' : ''}`} disabled={locked || done.includes(r)} onClick={() => {
              say(t(`r_${r}`));
              if (r === next) {
                sfx('snap');
                const d = [...done, r];
                setDone(d);
                if (d.length === q.order.length) onAnswer(true);
              } else {
                setShake(r);
                window.setTimeout(() => setShake(null), 500);
                onAnswer(false, t('what_first'));
              }
            }}>
              <Sprite kind={ROUTINE_ART[r]} size={60} />
              <span>{t(`r_${r}`)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="scene scene-town">
      <div className="calendar-card">
        <small>{q.mode === 'days' ? t('days_week') : t('months_year')}</small>
        <p className="equation">{q.dir === 'after' ? <>{q.ref} → <b className="blank">?</b></> : <><b className="blank">?</b> → {q.ref}</>}</p>
      </div>
      <div className="dock">
        <div className="word-choices">
          {q.options.map((o) => (
            <button type="button" key={o} className={`word-choice ${showHint && o === q.answer ? 'glow' : ''}`} disabled={locked} onClick={() => { say(o); onAnswer(o === q.answer); }}>{o}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
export const dayPlanner = defineGame<PlannerQ>({
  id: 'day-planner', generate: genPlanner,
  prompt: (q, t) => (q.mode === 'routine' ? t('p_routine') : t(q.dir === 'after' ? 'p_after' : 'p_before', { x: q.ref })),
  answer: (q) => (q.mode === 'routine' ? q.order.map((r) => r).join(', ') : q.answer),
  Scene: DayPlanner,
});

/* ═════════ Money Market (play rupees only) ═════════ */
function Wallet({ wallet, onPick, disabled }: { wallet: number[]; onPick: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="wallet-row">
      {wallet.map((v) => (
        <button type="button" key={v} className="money-btn" disabled={disabled} onClick={() => { sfx('coin'); onPick(v); }} aria-label={`${v} rupees`}>
          <Money value={v} size={v >= 20 ? 44 : 58} />
        </button>
      ))}
    </div>
  );
}
function Counter({ items, onRemove, show }: { items: number[]; onRemove: (i: number) => void; show: boolean }) {
  return (
    <div className="counter-tray" aria-label={`Counter holds ${items.reduce((a, b) => a + b, 0)} rupees`}>
      {items.map((v, i) => (
        <button type="button" key={i} className="money-btn small drop-in" onClick={() => onRemove(i)} aria-label={`${v} rupees, tap to take back`}><Money value={v} size={v >= 20 ? 32 : 42} /></button>
      ))}
      {show && <b className="tray-sum">₹{items.reduce((a, b) => a + b, 0)}</b>}
    </div>
  );
}
function Supermarket({ q, level, showHint, locked, t, onAnswer }: GameProps<ShopQ>) {
  const [paid, setPaid] = useState<number[]>([]);
  const total = q.items.reduce((s, i) => s + i.price, 0);
  return (
    <div className="scene scene-market">
      <div className="shelf">
        {q.items.map((it) => (
          <div key={it.name} className="price-item"><Sprite kind={it.name} size={64} /><span className="price-tag">₹{it.price}</span></div>
        ))}
      </div>
      {q.items.length > 1 && <p className="equation">₹{q.items[0].price} + ₹{q.items[1].price} = ?</p>}
      <Counter items={paid} onRemove={(i) => setPaid(paid.filter((_, j) => j !== i))} show={level === 1 || showHint} />
      {showHint && <p className="hint-line">{makeAmount(total, q.wallet).map((v) => `₹${v}`).join(' + ')}</p>}
      <div className="dock">
        <Wallet wallet={q.wallet} disabled={locked} onPick={(v) => setPaid((p) => [...p, v])} />
        <Btn variant="sun" size="lg" disabled={locked || !paid.length} onClick={() => {
          const sum = paid.reduce((a, b) => a + b, 0);
          onAnswer(sum === total, sum > total ? t('pay_less') : t('pay_more'));
        }}><Icon name="check" /> {t('pay')}</Btn>
      </div>
    </div>
  );
}
export const supermarket = defineGame<ShopQ>({
  id: 'little-supermarket', generate: genShop,
  prompt: (q, t) => (q.items.length > 1 ? t('p_shop2', { a: q.items[0].price, b: q.items[1].price }) : t('p_shop', { n: q.items[0].price })),
  answer: (q) => `₹${q.items.reduce((s, i) => s + i.price, 0)}`,
  Scene: Supermarket,
});

function ChangeMaker({ q, showHint, locked, t, onAnswer }: GameProps<ChangeQ>) {
  const [given, setGiven] = useState<number[]>([]);
  if (q.mode === 'find') {
    return (
      <div className="scene scene-market">
        <div className="target-sign"><span className="target-word">₹{q.value}</span></div>
        <div className="wallet-row big">
          {q.coins.map((v) => (
            <button type="button" key={v} className={`money-btn ${showHint && v === q.value ? 'glow' : ''}`} disabled={locked} onClick={() => onAnswer(v === q.value)} aria-label={`Coin ${v} rupees`}><Money value={v} size={86} /></button>
          ))}
        </div>
      </div>
    );
  }
  const change = q.paid - q.price;
  return (
    <div className="scene scene-market">
      <div className="shelf">
        <div className="price-item"><Companion2 /><span className="price-tag">₹{q.price}</span></div>
        <div className="price-item"><Money value={q.paid} size={50} /><small>{t('customer_paid')}</small></div>
      </div>
      <p className="equation">₹{q.paid} − ₹{q.price} = ?</p>
      <Counter items={given} onRemove={(i) => setGiven(given.filter((_, j) => j !== i))} show={showHint} />
      <div className="dock">
        <Wallet wallet={q.wallet} disabled={locked} onPick={(v) => setGiven((g) => [...g, v])} />
        <Btn variant="sun" size="lg" disabled={locked || !given.length} onClick={() => {
          const sum = given.reduce((a, b) => a + b, 0);
          onAnswer(sum === change, sum > change ? t('pay_less') : t('pay_more'));
        }}><Icon name="check" /> {t('give_change')}</Btn>
      </div>
    </div>
  );
}
const Companion2 = () => <Sprite kind="bag" size={60} />;
export const changeMaker = defineGame<ChangeQ>({
  id: 'change-maker', generate: genChange,
  prompt: (q, t) => (q.mode === 'find' ? t('p_find_coin', { n: q.value }) : t('p_change', { p: q.price, n: q.paid })),
  answer: (q) => (q.mode === 'find' ? `₹${q.value}` : `₹${q.paid - q.price}`),
  Scene: ChangeMaker,
});

/* ═════════ Brain Puzzle Kingdom ═════════ */
function MathMaze({ q, showHint, locked, t, say, onAnswer }: GameProps<MazeQ>) {
  const [trail, setTrail] = useState<number[]>([q.path[0]]);
  const [shake, setShake] = useState<number | null>(null);
  const cur = trail[trail.length - 1];
  const adj = (a: number, b: number) => {
    const ra = Math.floor(a / q.size), ca = a % q.size, rb = Math.floor(b / q.size), cb = b % q.size;
    return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
  };
  const end = q.path[q.path.length - 1];
  const nextVal = q.start + trail.length * q.step;
  return (
    <div className="scene scene-puzzle">
      <div className="maze" style={{ gridTemplateColumns: `repeat(${q.size}, 1fr)` }}>
        {q.cells.map((v, i) => (
          <button type="button" key={i} className={`maze-cell ${trail.includes(i) ? 'on' : ''} ${i === cur ? 'is-cur' : ''} ${i === end ? 'is-end' : ''} ${shake === i ? 'wiggle' : ''} ${showHint && i === q.path[trail.length] ? 'glow' : ''}`}
            disabled={locked || trail.includes(i)} aria-label={`${v}${i === end ? ', treasure' : ''}`}
            onClick={() => {
              if (!adj(cur, i)) { setShake(i); window.setTimeout(() => setShake(null), 400); return; }
              if (v === nextVal) {
                sfx('snap');
                say(String(v));
                const tr = [...trail, i];
                setTrail(tr);
                if (i === end) onAnswer(true);
              } else {
                setShake(i);
                window.setTimeout(() => setShake(null), 500);
                onAnswer(false, t('maze_next', { n: nextVal }));
              }
            }}>
            {i === cur ? <Sprite kind="bunny" size={36} /> : i === end && !trail.includes(i) ? <span className="maze-end"><Sprite kind="chest" size={30} /><b>{v}</b></span> : v}
          </button>
        ))}
      </div>
    </div>
  );
}
export const mathMaze = defineGame<MazeQ>({ id: 'math-maze', generate: genMaze, prompt: (q, t) => t('maze_rule', { s: q.start, n: q.step }), answer: (q) => q.path.map((_, i) => q.start + i * q.step).join(', '), Scene: MathMaze });

function NumberSudoku({ q, showHint, locked, t, onAnswer }: GameProps<SudokuQ>) {
  const [grid, setGrid] = useState<number[]>(q.solution.map((v, i) => (q.given[i] ? v : 0)));
  const [sel, setSel] = useState<number | null>(q.given.indexOf(false));
  const set = (v: number) => {
    if (sel === null || q.given[sel] || locked) return;
    sfx('tap');
    setGrid(grid.map((x, i) => (i === sel ? v : x)));
    const nextEmpty = grid.findIndex((x, i) => i !== sel && !q.given[i] && x === 0);
    if (nextEmpty >= 0) setSel(nextEmpty);
  };
  return (
    <div className="scene scene-puzzle">
      <p className="scene-note">{t('sudoku_rule', { n: q.n })}</p>
      <div className={`sudoku n${q.n}`} style={{ gridTemplateColumns: `repeat(${q.n}, 1fr)` }}>
        {grid.map((v, i) => (
          <button type="button" key={i} className={`sd-cell ${q.given[i] ? 'given' : ''} ${sel === i ? 'is-sel' : ''}`} disabled={q.given[i] || locked} onClick={() => setSel(i)} aria-label={`Row ${Math.floor(i / q.n) + 1} column ${(i % q.n) + 1}: ${v || 'empty'}`}>
            {v || (showHint && sel === i ? <span className="ghost">{q.solution[i]}</span> : '')}
          </button>
        ))}
      </div>
      <div className="dock">
        <div className="choices">
          {Array.from({ length: q.n }, (_, i) => i + 1).map((v) => (
            <button type="button" key={v} className="choice" disabled={locked || sel === null} onClick={() => set(v)}>{v}</button>
          ))}
        </div>
        <Btn variant="sun" size="lg" disabled={locked || grid.includes(0)} onClick={() => onAnswer(sudokuSolved(q.n, grid), t('sudoku_check'))}><Icon name="check" /> {t('done')}</Btn>
      </div>
    </div>
  );
}
export const numberSudoku = defineGame<SudokuQ>({ id: 'number-sudoku', generate: genSudoku, prompt: (q, t) => t('sudoku_rule', { n: q.n }), answer: () => 'each number once in every row and column', Scene: NumberSudoku });

function TreasureLogic({ q, showHint, locked, t, onAnswer }: GameProps<LogicQ>) {
  const [open, setOpen] = useState(false);
  const [wrong, setWrong] = useState<number[]>([]);
  const pickIdx = (i: number, ok: boolean) => {
    if (ok) { setOpen(true); sfx('unlock'); } else setWrong((w) => [...w, i]);
    onAnswer(ok);
  };
  return (
    <div className="scene scene-puzzle">
      <div className={`treasure ${open ? 'is-open' : ''}`}><Sprite kind="chest" size={90} />{open && <span className="pop-in"><Sprite kind="star3" size={60} /></span>}</div>
      {q.mode === 'riddle' && (
        <div className="riddle-card">
          <p>{t('riddle_more', { n: q.min })}</p>
          <p>{t('riddle_less', { n: q.max })}</p>
          <p>{t(q.parity === 'even' ? 'riddle_even' : 'riddle_odd')}</p>
        </div>
      )}
      {q.mode === 'rule' && showHint && <p className="hint-line">{t(`rule_${q.rule}`)}</p>}
      <div className="object-grid four">
        {q.mode === 'odd' && q.items.map((it, i) => (
          <button type="button" key={i} className={`object-card ${wrong.includes(i) ? 'is-wrong' : ''} ${showHint && i === q.answer ? 'glow' : ''}`} disabled={locked || wrong.includes(i)} onClick={() => pickIdx(i, i === q.answer)} aria-label={it}><Sprite kind={it} size={70} /></button>
        ))}
        {q.mode === 'rule' && q.items.map((v, i) => (
          <button type="button" key={i} className={`object-card num ${wrong.includes(i) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(i)} onClick={() => pickIdx(i, i === q.answer)}>{v}</button>
        ))}
        {q.mode === 'riddle' && q.options.map((v, i) => (
          <button type="button" key={i} className={`object-card num ${wrong.includes(i) ? 'is-wrong' : ''} ${showHint && v === q.answer ? 'glow' : ''}`} disabled={locked || wrong.includes(i)} onClick={() => pickIdx(i, v === q.answer)}>{v}</button>
        ))}
      </div>
    </div>
  );
}
export const treasureLogic = defineGame<LogicQ>({
  id: 'treasure-logic', generate: genLogic,
  prompt: (q, t) => (q.mode === 'riddle' ? t('p_riddle') : t('p_odd')),
  answer: (q) => (q.mode === 'odd' ? q.items[q.answer] : q.mode === 'rule' ? q.items[q.answer] : q.answer),
  Scene: TreasureLogic,
});
