import { useState } from 'react';
import { CANDY_COLORS, Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices } from '../components/ui';
import { Companion } from '../components/Companion';
import { COMPANION_IDS } from '../components/Companion';
import { genAlien, genArray, genGroups, genPizza, genShare, genTables, type AlienQ, type ArrayQ, type GroupsQ, type PizzaQ, type ShareQ, type TablesQ } from './gen2';
import { defineGame, type GameProps } from './kit';

/* ───────────── 15 · Star Groups ───────────── */
function StarGroups({ q, showHint, locked, t, say, onAnswer }: GameProps<GroupsQ>) {
  const [orbits, setOrbits] = useState<number[]>(Array(q.groups).fill(0));
  const [step, setStep] = useState<'place' | 'total'>('place');
  const pile = q.groups * q.each - orbits.reduce((a, b) => a + b, 0);
  const add = (g: number) => {
    if (locked || pile <= 0 || step !== 'place') return;
    sfx('snap');
    const o = orbits.map((v, i) => (i === g ? v + 1 : v));
    setOrbits(o);
    say(String(o[g]));
  };
  const take = (g: number) => {
    if (locked || orbits[g] === 0 || step !== 'place') return;
    setOrbits(orbits.map((v, i) => (i === g ? v - 1 : v)));
  };
  return (
    <div className="scene scene-space">
      <div className="star-pile" aria-label={`${pile} stars left`}>
        {Array.from({ length: pile }, (_, i) => <Sprite key={i} kind="star" size={28} />)}
      </div>
      <div className="orbits">
        {orbits.map((n, g) => (
          <div key={g} className={`orbit ${showHint ? 'glow-soft' : ''}`}>
            <button type="button" className="orbit-ring" disabled={locked} onClick={() => add(g)} aria-label={`Planet ${g + 1} has ${n} stars. Tap to add a star.`}>
              <Sprite kind="planet" color={['#b68cff', '#5bb8ff', '#ff8a4c', '#6fd06b'][g]} size={54} />
              <span className="orbit-stars">
                {Array.from({ length: n }, (_, i) => <span key={i} className="pop-in" onClick={(e) => { e.stopPropagation(); take(g); }}><Sprite kind="star" size={24} /></span>)}
              </span>
            </button>
            <b className="orbit-n">{n}{showHint ? ` / ${q.each}` : ''}</b>
          </div>
        ))}
      </div>
      <div className="dock">
        {step === 'place' ? (
          <>
            <p className="dock-q">{t('groups_of', { g: q.groups, n: q.each })}</p>
            <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
              if (orbits.every((n) => n === q.each)) {
                if (q.askTotal) { sfx('snap'); setStep('total'); } else onAnswer(true);
              } else onAnswer(false, t('not_equal'));
            }}><Icon name="check" /> {t('done')}</Btn>
          </>
        ) : (
          <>
            <p className="equation">{Array(q.groups).fill(q.each).join(' + ')} = ?</p>
            <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.groups * q.each; onAnswer(ok); return ok; }} />
          </>
        )}
      </div>
    </div>
  );
}
export const starGroups = defineGame<GroupsQ>({ id: 'star-groups', generate: genGroups, prompt: (q, t) => t('p_groups', { g: q.groups, n: q.each }), answer: (q) => q.groups * q.each, Scene: StarGroups });

/* ───────────── 16 · Alien Multiplication ───────────── */
function AlienFeed({ q, showHint, locked, t, onAnswer }: GameProps<AlienQ>) {
  const [fed, setFed] = useState(false);
  return (
    <div className="scene scene-space">
      <div className="alien-row">
        {Array.from({ length: q.aliens }, (_, a) => (
          <div key={a} className={`alien ${fed ? 'happy-jump' : ''}`} style={{ animationDelay: `${a * 0.1}s` }}>
            <Sprite kind="alien" color={['#8be07b', '#ff9ec2', '#9fdcff', '#ffd23f', '#b68cff', '#ffb36b'][a]} size={q.aliens > 4 ? 52 : 66} />
            <span className="hunger">{q.each <= 5 ? Array.from({ length: q.each }, (_, i) => <i key={i} />) : <b>{q.each}</b>}</span>
          </div>
        ))}
      </div>
      <p className="equation">{showHint ? `${Array(q.aliens).fill(q.each).join(' + ')} = ?` : `${q.aliens} × ${q.each} = ?`}</p>
      <div className="dock">
        <p className="dock-q">{t('snacks_total')}</p>
        <NumberChoices options={q.options} disabled={locked} onPick={(n) => {
          const ok = n === q.aliens * q.each;
          if (ok) { setFed(true); sfx('pop'); }
          onAnswer(ok);
          return ok;
        }} />
      </div>
    </div>
  );
}
export const alienMultiplication = defineGame<AlienQ>({ id: 'alien-multiplication', generate: genAlien, prompt: (q, t) => t('p_alien', { a: q.aliens, n: q.each }), answer: (q) => q.aliens * q.each, Scene: AlienFeed });

/* ───────────── 18 · Space Tables (skip counting on a number chart) ───────────── */
function SpaceTables({ q, showHint, locked, t, say, onAnswer }: GameProps<TablesQ>) {
  const [hit, setHit] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const next = q.step * (hit.length + 1);
  return (
    <div className="scene scene-space">
      <p className="scene-note">{t('count_in', { n: q.step })}: {hit.length ? hit.join(', ') + ', …' : '…'}</p>
      <div className="chart" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
        {Array.from({ length: q.size }, (_, i) => i + 1).map((v) => (
          <button
            type="button"
            key={v}
            className={`chart-cell ${hit.includes(v) ? 'is-hit' : ''} ${shake === v ? 'wiggle' : ''} ${showHint && v === next ? 'glow' : ''}`}
            disabled={locked || hit.includes(v)}
            onClick={() => {
              if (v === next) {
                sfx('snap');
                say(String(v));
                const h = [...hit, v];
                setHit(h);
                if (h.length === q.count) onAnswer(true);
              } else {
                setShake(v);
                window.setTimeout(() => setShake(null), 500);
                onAnswer(false, t('wrong_order'));
              }
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="dock"><p className="dock-q">{hit.length} / {q.count}</p></div>
    </div>
  );
}
export const spaceTables = defineGame<TablesQ>({ id: 'space-tables', generate: genTables, prompt: (q, t) => t('p_tables', { n: q.step, c: q.count }), answer: (q) => Array.from({ length: q.count }, (_, i) => q.step * (i + 1)).join(', '), Scene: SpaceTables });

/* ───────────── 19 · Robot Factory (arrays) ───────────── */
function RobotFactory({ q, showHint, locked, t, onAnswer }: GameProps<ArrayQ>) {
  const [rows, setRows] = useState(1);
  const [cols, setCols] = useState(1);
  const stepper = (label: string, v: number, set: (n: number) => void) => (
    <div className="stepper">
      <span>{label}</span>
      <button type="button" disabled={locked || v <= 1} onClick={() => { sfx('tap'); set(v - 1); }} aria-label={`Fewer ${label}`}>−</button>
      <b>{v}</b>
      <button type="button" disabled={locked || v >= 6} onClick={() => { sfx('tap'); set(v + 1); }} aria-label={`More ${label}`}>+</button>
    </div>
  );
  return (
    <div className="scene scene-factory">
      <div className="order-card">
        <small>{t('order')}</small>
        <b>{q.mode === 'build' ? t('rows_of', { r: q.rows, c: q.cols }) : t('make_total', { n: q.total })}</b>
      </div>
      <div className="array-board" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} aria-label={`${rows} rows of ${cols}`}>
        {Array.from({ length: rows * cols }, (_, i) => <span key={i} className="gear-cell drop-in"><Sprite kind="gear" size={30} /></span>)}
      </div>
      <p className="equation">{rows} × {cols} = {rows * cols}{showHint && q.mode === 'total' ? `  (${t('target')} ${q.total})` : ''}</p>
      <div className="dock">
        <div className="hop-controls">
          {stepper(t('rows'), rows, setRows)}
          {stepper(t('columns'), cols, setCols)}
        </div>
        <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
          const ok = q.mode === 'build' ? rows === q.rows && cols === q.cols : rows * cols === q.total && rows > 1 && cols > 1;
          onAnswer(ok, ok ? undefined : q.mode === 'build' ? t('rows_of', { r: q.rows, c: q.cols }) : t('make_total', { n: q.total }));
        }}><Icon name="check" /> {t('done')}</Btn>
      </div>
    </div>
  );
}
export const robotFactory = defineGame<ArrayQ>({ id: 'robot-factory', generate: genArray, prompt: (q, t) => (q.mode === 'build' ? t('p_array', { r: q.rows, c: q.cols }) : t('p_array_total', { n: q.total })), answer: (q) => (q.mode === 'build' ? `${q.rows} × ${q.cols}` : q.total), Scene: RobotFactory });

/* ───────────── 17 · Candy Sharing ───────────── */
function CandySharing({ q, showHint, locked, t, say, onAnswer }: GameProps<ShareQ>) {
  const total = q.friends * q.each + q.extra;
  const [plates, setPlates] = useState<number[]>(Array(q.friends).fill(0));
  const [step, setStep] = useState<'share' | 'ask'>('share');
  const jar = total - plates.reduce((a, b) => a + b, 0);
  const friends = COMPANION_IDS.slice(0, q.friends);
  return (
    <div className="scene scene-candy">
      <div className="jar small" aria-label={`${jar} candies in the jar`}>
        <div className="ten-frame">{Array.from({ length: jar }, (_, i) => <Sprite key={i} kind="candy" color={CANDY_COLORS[i % 5]} size={30} />)}</div>
      </div>
      <div className="share-row">
        {friends.map((f, i) => (
          <div key={f} className="share-friend">
            <Companion kind={f} mood={step === 'ask' ? 'happy' : 'idle'} size={58} />
            <button type="button" className={`plate small ${showHint ? 'glow-soft' : ''}`} disabled={locked || step !== 'share'} aria-label={`Give a candy to friend ${i + 1}, who has ${plates[i]}`} onClick={() => {
              if (jar <= 0) return;
              sfx('snap');
              const p = plates.map((v, j) => (j === i ? v + 1 : v));
              setPlates(p);
              say(String(p[i]));
            }}>
              {Array.from({ length: plates[i] }, (_, k) => <Sprite key={k} kind="candy" color={CANDY_COLORS[(i + k) % 5]} size={22} />)}
            </button>
            {plates[i] > 0 && step === 'share' && <button type="button" className="link-btn small" onClick={() => setPlates(plates.map((v, j) => (j === i ? v - 1 : v)))}>−1</button>}
          </div>
        ))}
      </div>
      <div className="dock">
        {step === 'share' ? (
          <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
            const fair = plates.every((v) => v === plates[0]);
            if (fair && jar < q.friends) { sfx('snap'); setStep('ask'); } else onAnswer(false, fair ? t('share_more') : t('not_equal'));
          }}><Icon name="check" /> {t('fair')}</Btn>
        ) : (
          <>
            <p className="equation">{total} ÷ {q.friends} = ?{q.extra ? `  r ${q.extra}` : ''}</p>
            <p className="dock-q">{t('each_gets')}</p>
            <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.each; onAnswer(ok); return ok; }} />
          </>
        )}
      </div>
    </div>
  );
}
export const candySharing = defineGame<ShareQ>({ id: 'candy-sharing', generate: genShare, prompt: (q, t) => t('p_share', { n: q.friends * q.each + q.extra, f: q.friends }), answer: (q) => q.each, Scene: CandySharing });

/* ───────────── 25 · Pizza Party (fractions) ───────────── */
const fracWord = (k: number, n: number) => (k * 2 === n ? 'half' : k * 4 === n ? 'a quarter' : k * 4 === 3 * n ? 'three quarters' : `${k}/${n}`);
function PizzaParty({ q, showHint, locked, t, onAnswer }: GameProps<PizzaQ>) {
  const [on, setOn] = useState<number[]>([]);
  const R = 90;
  const slice = (i: number) => {
    const a0 = (i / q.slices) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / q.slices) * 2 * Math.PI - Math.PI / 2;
    return `M100 100 L${100 + R * Math.cos(a0)} ${100 + R * Math.sin(a0)} A${R} ${R} 0 0 1 ${100 + R * Math.cos(a1)} ${100 + R * Math.sin(a1)} Z`;
  };
  return (
    <div className="scene scene-pizza">
      <p className="frac-card"><b>{q.shade}</b><i /><b>{q.slices}</b></p>
      <svg viewBox="0 0 200 200" className="pizza" role="group" aria-label={`Pizza with ${q.slices} slices, ${on.length} topped`}>
        <circle cx={100} cy={100} r={96} fill="#e0a868" />
        {Array.from({ length: q.slices }, (_, i) => (
          <path key={i} d={slice(i)} className={`slice ${on.includes(i) ? 'on' : ''} ${showHint && i < q.shade && !on.includes(i) ? 'hint' : ''}`} stroke="#c9853f" strokeWidth={3} role="button" aria-label={`Slice ${i + 1}`} tabIndex={0}
            onClick={() => { if (locked) return; sfx('tap'); setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i]); }} />
        ))}
      </svg>
      <div className="dock">
        <p className="dock-q">{on.length} / {q.slices}</p>
        <Btn variant="sun" size="lg" disabled={locked} onClick={() => onAnswer(on.length === q.shade, on.length > q.shade ? t('too_many', { n: q.shade }) : t('too_few', { n: q.shade }))}>
          <Icon name="check" /> {t('done')}
        </Btn>
      </div>
    </div>
  );
}
export const pizzaParty = defineGame<PizzaQ>({ id: 'pizza-party', generate: genPizza, prompt: (q, t) => t('p_pizza', { f: fracWord(q.shade, q.slices) }), answer: (q) => `${q.shade}/${q.slices}`, Scene: PizzaParty });
