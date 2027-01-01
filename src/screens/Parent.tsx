import { useEffect, useMemo, useState } from 'react';
import { SKILLS, TRACKS, WORLDS, gameById } from '../data/curriculum';
import { useChild } from '../lib/hooks';
import { stopMusic } from '../lib/audio';
import { accuracyOf, type Status } from '../lib/learning';
import { actions, sessionsFor, settingsFor, useDB, type Child, type Settings } from '../lib/store';
import { hashSecret, newSalt } from '../lib/content';
import { account, syncNow, useSync } from '../lib/sync';
import { isWorldComplete, isWorldUnlocked, worldStars } from '../lib/rewards';
import { parentInsights, recommendNext } from '../lib/recommend';
import { openLanguages, useLanguageName } from '../lib/btLang';
import { Companion } from '../components/Companion';
import { Btn, Icon, IconBtn, Sheet, StarIcon, go } from '../components/ui';

const GATE_KEY = 'mathverse:parent-until';
const parentOk = () => {
  try {
    return Number(sessionStorage.getItem(GATE_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
};

/* ───────── Parental gate ───────── */
let pinFails = 0;
let pinLockedUntil = 0;
const passGate = (next: string) => {
  try {
    sessionStorage.setItem(GATE_KEY, String(Date.now() + 10 * 60_000));
  } catch {
    /* private mode: gate passes for this view only */
  }
  go(next);
};

export function Gate({ next }: { next: string }) {
  const db = useDB();
  const [forgot, setForgot] = useState(false);
  const usePin = !!db.parentPin && !forgot;
  const [q] = useState(() => ({ a: 6 + Math.floor(Math.random() * 4), b: 12 + Math.floor(Math.random() * 8), c: 13 + Math.floor(Math.random() * 7), d: 7 + Math.floor(Math.random() * 3) }));
  const [v, setV] = useState('');
  const [v2, setV2] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    stopMusic();
    if (parentOk()) go(next);
  }, [next]);
  const submitMath = () => {
    const ok = Number(v) === q.a * q.b && (!forgot || Number(v2) === q.c * q.d);
    if (ok) passGate(next);
    else {
      setErr("That's not right. Try again.");
      setV('');
      setV2('');
    }
  };
  const submitPin = async (pin: string) => {
    if (Date.now() < pinLockedUntil) {
      setErr(`Too many tries. Wait ${Math.ceil((pinLockedUntil - Date.now()) / 1000)} seconds.`);
      return false;
    }
    const ok = (await hashSecret(pin, db.parentPin!.salt)) === db.parentPin!.hash;
    if (ok) {
      pinFails = 0;
      passGate(next);
      return true;
    }
    pinFails++;
    if (pinFails >= 5) {
      pinLockedUntil = Date.now() + 60_000;
      pinFails = 0;
    }
    setErr('That PIN is not right.');
    return false;
  };
  return (
    <main className="screen gate">
      <header className="parent-bar">
        <IconBtn icon="back" label="Back" onClick={() => history.back()} />
        <h1>Grown-ups only</h1>
      </header>
      <div className="gate-card">
        {usePin ? (
          <>
            <p>Enter your parent PIN</p>
            <PinPad onSubmit={submitPin} />
            {err && <p className="help warn">{err}</p>}
            <button type="button" className="link-btn" onClick={() => { setErr(''); setForgot(true); }}>Forgot PIN?</button>
          </>
        ) : (
          <>
            <p>{forgot ? 'Answer both to continue. You can set a new PIN in Settings.' : 'To continue, please answer:'}</p>
            <p className="gate-q">What is {q.a} × {q.b}?</p>
            <input className={`text-input gate-input ${err ? 'wiggle' : ''}`} inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={v} aria-label="Answer" onChange={(e) => { setErr(''); setV(e.target.value.replace(/\D/g, '').slice(0, 3)); }} onKeyDown={(e) => e.key === 'Enter' && submitMath()} />
            {forgot && (
              <>
                <p className="gate-q">What is {q.c} × {q.d}?</p>
                <input className="text-input gate-input" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={v2} aria-label="Second answer" onChange={(e) => setV2(e.target.value.replace(/\D/g, '').slice(0, 3))} onKeyDown={(e) => e.key === 'Enter' && submitMath()} />
              </>
            )}
            {err && <p className="help warn">{err}</p>}
            <Btn size="lg" onClick={submitMath} disabled={!v || (forgot && !v2)}>Continue</Btn>
            <p className="help">This keeps settings and progress reports away from little fingers.</p>
          </>
        )}
      </div>
    </main>
  );
}

function PinPad({ onSubmit }: { onSubmit: (pin: string) => Promise<boolean> | boolean }) {
  const [pin, setPin] = useState('');
  const press = async (d: string) => {
    const p = (pin + d).slice(0, 4);
    setPin(p);
    if (p.length === 4) {
      const ok = await onSubmit(p);
      if (!ok) setPin('');
    }
  };
  return (
    <div className="pad">
      <div className="pin-dots" aria-label={`${pin.length} of 4 digits entered`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="pad-keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button type="button" key={d} onClick={() => void press(d)}>{d}</button>)}
        <button type="button" aria-label="Delete" onClick={() => setPin(pin.slice(0, -1))}><Icon name="backspace" /></button>
        <button type="button" onClick={() => void press('0')}>0</button>
        <span />
      </div>
    </div>
  );
}

function PinSettings() {
  const db = useDB();
  const [step, setStep] = useState<'idle' | 'first' | 'confirm'>('idle');
  const [first, setFirst] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <section className="card">
      <h2>Parent PIN</h2>
      <p className="help">{db.parentPin ? 'A 4-digit PIN protects this area instead of the maths question.' : 'Add a 4-digit PIN so older children cannot get in by solving the maths question.'}</p>
      {step === 'idle' && (
        <div className="row-actions">
          <Btn variant="secondary" onClick={() => { setMsg(''); setStep('first'); }}>{db.parentPin ? 'Change PIN' : 'Set a PIN'}</Btn>
          {db.parentPin && <Btn variant="ghost" onClick={() => { actions.setPin(null); setMsg('PIN removed.'); }}>Remove PIN</Btn>}
        </div>
      )}
      {step !== 'idle' && (
        <div className="pin-setup">
          <p><b>{step === 'first' ? 'Choose a 4-digit PIN' : 'Enter it again'}</b></p>
          <PinPad key={step} onSubmit={async (p) => {
            if (step === 'first') {
              setFirst(p);
              setStep('confirm');
              return true;
            }
            if (p !== first) {
              setMsg('The PINs did not match. Start again.');
              setStep('first');
              return false;
            }
            const salt = newSalt();
            actions.setPin({ salt, hash: await hashSecret(p, salt) });
            setStep('idle');
            setMsg('PIN saved.');
            return true;
          }} />
          <Btn variant="ghost" onClick={() => setStep('idle')}>Cancel</Btn>
        </div>
      )}
      {msg && <p className="help" role="status">{msg}</p>}
    </section>
  );
}

function AccountSync() {
  const sync = useSync();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [consent, setConsent] = useState(false);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  if (!sync.configured) {
    return (
      <section className="card">
        <h2>Account and sync</h2>
        <p className="help">This copy of MathVerse keeps everything on this device. Cloud accounts and syncing between devices are switched on when the app is built with a Firebase project.</p>
      </section>
    );
  }
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr(((e as Error).message || 'Something went wrong').replace('Firebase: ', ''));
    }
    setBusy(false);
  };
  if (!sync.user) {
    return (
      <section className="card">
        <h2>Account and sync</h2>
        <p className="help">A parent account backs up progress and keeps it the same on every device. Children never sign in.</p>
        <div className="seg small">
          <button type="button" className={mode === 'in' ? 'is-on' : ''} onClick={() => setMode('in')}>Sign in</button>
          <button type="button" className={mode === 'up' ? 'is-on' : ''} onClick={() => setMode('up')}>Create account</button>
        </div>
        <input className="text-input" type="email" autoComplete="email" placeholder="Parent email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Parent email" />
        <input className="text-input" type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} placeholder="Password (8+ characters)" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Password" />
        {mode === 'up' && (
          <label className="setting toggle"><span>I am this child's parent or guardian and agree to MathVerse storing their nickname, age band and learning progress in my account.<small>You can delete it at any time.</small></span><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /></label>
        )}
        {err && <p className="help warn">{err}</p>}
        <Btn disabled={busy || !email || pass.length < 8 || (mode === 'up' && !consent)} onClick={() => void run(() => (mode === 'up' ? account.signUp(email, pass) : account.signIn(email, pass)))}>
          {busy ? 'Please wait…' : mode === 'up' ? 'Create parent account' : 'Sign in'}
        </Btn>
      </section>
    );
  }
  return (
    <section className="card">
      <h2>Account and sync</h2>
      <div className="setting"><span>Signed in<small>{sync.user.email}</small></span><span className={`status ${sync.status === 'error' ? 'st-support' : 'st-confident'}`}>{sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? 'Sync problem' : 'Synced'}</span></div>
      <p className="help">{sync.lastSync ? `Last synced ${new Date(sync.lastSync).toLocaleString()}.` : 'Not synced yet.'} Progress syncs automatically when the app is online. Finished games are never lost when two devices are used.</p>
      {(err || sync.error) && <p className="help warn">{err || sync.error}</p>}
      <div className="row-actions">
        <Btn variant="secondary" disabled={busy || sync.status === 'syncing'} onClick={() => void run(syncNow)}>Sync now</Btn>
        <Btn variant="ghost" disabled={busy} onClick={() => void run(account.signOut)}>Sign out</Btn>
        <Btn variant="danger" disabled={busy} onClick={() => setConfirm(true)}>Delete cloud copy</Btn>
      </div>
      {confirm && (
        <Sheet title="Delete the cloud copy?" onClose={() => setConfirm(false)}>
          <p className="help">This removes your family's progress from the cloud. Progress on this device stays. It cannot be undone.</p>
          <div className="sheet-actions">
            <Btn variant="danger" size="lg" onClick={() => { setConfirm(false); void run(async () => { await account.deleteCloud(); await account.signOut(); }); }}>Delete and sign out</Btn>
            <Btn variant="ghost" onClick={() => setConfirm(false)}>Cancel</Btn>
          </div>
        </Sheet>
      )}
    </section>
  );
}

function RetentionSettings() {
  const db = useDB();
  const days = db.privacy?.retentionDays ?? 0;
  return (
    <section className="card">
      <h2>Data retention</h2>
      <label className="setting">
        <span>Keep game history<small>Older sessions are deleted. Skill levels and rewards stay.</small></span>
        <select value={days} onChange={(e) => actions.setRetention(Number(e.target.value))}>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
          <option value={365}>1 year</option>
          <option value={0}>Until I delete it</option>
        </select>
      </label>
    </section>
  );
}

const STATUS_LABEL: Record<Status, string> = { new: 'Not started', practicing: 'Practising', confident: 'Confident', mastered: 'Mastered', support: 'Needs support' };

/* ───────── Parent dashboard ───────── */
export function ParentDashboard() {
  const { db } = useChild();
  const [tab, setTab] = useState<'overview' | 'settings' | 'profiles'>('overview');
  const [childId, setChildId] = useState<string | null>(db.activeChildId ?? db.children[0]?.id ?? null);
  useEffect(() => {
    stopMusic();
    if (!parentOk()) go('/gate?next=/parent');
  }, []);
  const child = db.children.find((c) => c.id === childId) ?? db.children[0];

  return (
    <main className="screen parent">
      <header className="parent-bar">
        <IconBtn icon="back" label="Back to games" onClick={() => go(db.children.length ? '/home' : '/')} />
        <h1>Parent dashboard</h1>
      </header>
      <div className="seg" role="tablist">
        {(['overview', 'settings', 'profiles'] as const).map((x) => (
          <button type="button" role="tab" key={x} aria-selected={tab === x} className={tab === x ? 'is-on' : ''} onClick={() => setTab(x)}>
            {x === 'overview' ? 'Progress' : x === 'settings' ? 'Settings' : 'Privacy'}
          </button>
        ))}
      </div>
      {db.children.length > 1 && tab !== 'profiles' && (
        <div className="child-chips">
          {db.children.map((c) => (
            <button type="button" key={c.id} className={`child-chip ${child?.id === c.id ? 'is-on' : ''}`} onClick={() => setChildId(c.id)}>
              <Companion kind={c.companion} size={28} /> {c.nickname}
            </button>
          ))}
        </div>
      )}
      {!child && tab !== 'profiles' && (
        <div className="card empty">
          <p>No players yet.</p>
          <Btn onClick={() => go('/setup')}><Icon name="plus" /> Add a player</Btn>
        </div>
      )}
      {child && tab === 'overview' && <Overview child={child} />}
      {child && tab === 'settings' && <SettingsPanel child={child} />}
      {tab === 'profiles' && <ProfilesPanel />}
    </main>
  );
}

function Overview({ child }: { child: Child }) {
  const { db } = useChild();
  const sessions = sessionsFor(child.id, db);
  const progress = db.progress[child.id] ?? {};
  const stars = db.gameStars[child.id] ?? {};
  const settings = settingsFor(child.id, db);
  const unlocked = new Set(WORLDS.filter((w) => isWorldUnlocked(w.id, stars, child.ageGroup, settings.unlockAll)).map((w) => w.id));
  const rec = recommendNext(child.ageGroup, progress, sessions, unlocked);
  const insights = parentInsights(child.nickname, progress, rec);

  const minutes = Math.round(sessions.reduce((t, s) => t + (s.end - s.start), 0) / 60000);
  const completed = sessions.filter((s) => s.completed).length;
  const tracked = SKILLS.filter((s) => progress[s.id]);
  const strong = tracked.filter((s) => ['confident', 'mastered'].includes(progress[s.id].status)).length;
  const avgLevel = tracked.length ? tracked.reduce((a, s) => a + progress[s.id].level, 0) / tracked.length : TRACKS[child.ageGroup].startLevel;

  const days = useMemo(() => {
    const out: { label: string; start: number; end: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      out.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), start: d.getTime(), end: d.getTime() + 86_400_000 });
    }
    return out;
  }, []);
  const perDay = days.map((d) => sessions.filter((s) => s.start >= d.start && s.start < d.end));
  const dayMin = perDay.map((ss) => ss.reduce((t, s) => t + (s.end - s.start), 0) / 60000);
  const maxMin = Math.max(5, ...dayMin);

  const heat = tracked.map((s) => ({
    skill: s,
    cells: perDay.map((ss) => {
      const rel = ss.filter((x) => gameById(x.gameId)?.skills.includes(s.id) || Object.values(gameById(x.gameId)?.levelSkills ?? {}).flat().includes(s.id));
      const q = rel.reduce((t, x) => t + x.questions, 0);
      return q ? rel.reduce((t, x) => t + x.firstTry, 0) / q : null;
    }),
  }));

  return (
    <div className="parent-body">
      <div className="stat-grid">
        <div className="stat"><small>Learning time</small><b>{minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} m`}</b></div>
        <div className="stat"><small>Games completed</small><b>{completed}</b></div>
        <div className="stat"><small>Learning stage</small><b>{TRACKS[child.ageGroup].name}</b><span>Average level {avgLevel.toFixed(1)} of 3</span></div>
        <div className="stat"><small>Skills confident</small><b>{strong} / {SKILLS.filter((s) => s.ages.includes(child.ageGroup)).length}</b></div>
      </div>

      <section className="card">
        <h2>Insights</h2>
        <ul className="insights">
          {insights.map((i, k) => <li key={k} className={`insight ${i.tone}`}>{i.text}</li>)}
        </ul>
        {rec && <Btn variant="secondary" onClick={() => { actions.setActive(child.id); go(`/play/${rec.game.id}`); }}><Icon name="play" /> Play {rec.game.title} now</Btn>}
      </section>

      <section className="card">
        <h2>This week</h2>
        <div className="bars" role="img" aria-label={`Minutes played per day: ${days.map((d, i) => `${d.label} ${Math.round(dayMin[i])}`).join(', ')}`}>
          {days.map((d, i) => (
            <div key={d.start} className="bar-col">
              <span className="bar-val">{dayMin[i] ? Math.max(1, Math.round(dayMin[i])) : ''}</span>
              <span className="bar" style={{ height: `${(dayMin[i] / maxMin) * 100}%` }} />
              <span className="bar-label">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="help">Minutes of play per day.</p>
      </section>

      <section className="card">
        <h2>Skills</h2>
        <div className="skill-table">
          {SKILLS.filter((s) => s.ages.includes(child.ageGroup) || progress[s.id]).map((s) => {
            const p = progress[s.id];
            const st: Status = p?.status ?? 'new';
            return (
              <div key={s.id} className="skill-row">
                <div className="skill-name">
                  <b>{s.title}</b>
                  <small>{s.objective}</small>
                </div>
                <span className={`status st-${st}`}>{STATUS_LABEL[st]}</span>
                <span className="meter" title={`Mastery ${p?.mastery ?? 0}`}><i style={{ width: `${p?.mastery ?? 0}%` }} /></span>
                <span className="skill-nums">{p ? `${Math.round(accuracyOf(p) * 100)}% first try · level ${p.level} · ${p.attempts} tries` : '—'}</span>
              </div>
            );
          })}
        </div>
      </section>

      {heat.length > 0 && (
        <section className="card">
          <h2>Accuracy by day</h2>
          <div className="heatmap" style={{ gridTemplateColumns: `minmax(110px, 1.4fr) repeat(7, 1fr)` }}>
            <span />
            {days.map((d) => <span key={d.start} className="hm-head">{d.label}</span>)}
            {heat.map((r) => (
              <div className="hm-row" key={r.skill.id} style={{ display: 'contents' }}>
                <span className="hm-skill">{r.skill.title}</span>
                {r.cells.map((c, i) => (
                  <span key={i} className="hm-cell" title={c === null ? 'Not played' : `${Math.round(c * 100)}% first try`} style={{ background: c === null ? 'var(--hm-empty)' : `color-mix(in srgb, var(--ok) ${Math.round(25 + c * 75)}%, white)` }} />
                ))}
              </div>
            ))}
          </div>
          <p className="help">Darker green means more first-try answers. Empty means not played that day.</p>
        </section>
      )}

      <section className="card">
        <h2>Worlds</h2>
        <div className="world-list">
          {WORLDS.map((w) => (
            <div key={w.id} className="world-row" style={{ ['--w' as string]: w.color }}>
              <i className="dot" />
              <b>{w.title}</b>
              <span>{!w.open ? 'In development' : !unlocked.has(w.id) ? 'Locked' : isWorldComplete(w.id, stars) ? 'Complete' : 'Open'}</span>
              {w.open && <span className="ws"><StarIcon size={16} /> {worldStars(stars, w.id)}</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Recent activity</h2>
        {sessions.length === 0 ? <p className="help">No games played yet.</p> : (
          <ul className="activity">
            {sessions.slice(-10).reverse().map((s) => (
              <li key={s.id}>
                <b>{gameById(s.gameId)?.title ?? s.gameId}</b>
                <span>{new Date(s.start).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                <span>{s.questions ? `${s.firstTry}/${s.questions} first try` : ''}{s.hints ? ` · ${s.hints} hints` : ''}</span>
                <span>{s.completed ? '★'.repeat(s.stars) : 'Left early'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SettingsPanel({ child }: { child: Child }) {
  const { db } = useChild();
  const s = settingsFor(child.id, db);
  const languageName = useLanguageName();
  const set = (p: Partial<Settings>) => actions.updateSettings(child.id, p);
  const slider = (key: 'music' | 'sfx' | 'voice', label: string) => (
    <label className="setting">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={s[key]} onChange={(e) => set({ [key]: Number(e.target.value) } as Partial<Settings>)} />
    </label>
  );
  const toggle = (key: 'reducedMotion' | 'highContrast' | 'unlockAll', label: string, help?: string) => (
    <label className="setting toggle">
      <span>{label}{help && <small>{help}</small>}</span>
      <input type="checkbox" checked={s[key]} onChange={(e) => set({ [key]: e.target.checked } as Partial<Settings>)} />
    </label>
  );
  return (
    <div className="parent-body">
      <section className="card">
        <h2>Language</h2>
        <div className="seg small">
          <button type="button" className="is-on" onClick={openLanguages} translate="no">🌐 {languageName}</button>
        </div>
        <p className="help">Narration uses this device's voices. It reads in Tamil or Hindi when that language is picked, and in English for the others.</p>
      </section>
      <section className="card">
        <h2>Sound</h2>
        {slider('music', 'Background music')}
        {slider('sfx', 'Sound effects')}
        {slider('voice', 'Voice narration')}
      </section>
      <section className="card">
        <h2>Play time</h2>
        <label className="setting">
          <span>Daily limit</span>
          <select value={s.dailyLimitMin} onChange={(e) => set({ dailyLimitMin: Number(e.target.value) })}>
            {[0, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m ? `${m} minutes` : 'No limit'}</option>)}
          </select>
        </label>
        <label className="setting toggle">
          <span>Quiet hours<small>Games rest during these hours</small></span>
          <input type="checkbox" checked={s.quiet.on} onChange={(e) => set({ quiet: { ...s.quiet, on: e.target.checked } })} />
        </label>
        {s.quiet.on && (
          <div className="time-row">
            <label>From <input type="time" value={s.quiet.start} onChange={(e) => set({ quiet: { ...s.quiet, start: e.target.value } })} /></label>
            <label>To <input type="time" value={s.quiet.end} onChange={(e) => set({ quiet: { ...s.quiet, end: e.target.value } })} /></label>
          </div>
        )}
      </section>
      <section className="card">
        <h2>Accessibility and progress</h2>
        {toggle('reducedMotion', 'Reduced motion', 'Turns off bouncing, confetti and moving backgrounds')}
        {toggle('highContrast', 'High contrast', 'Stronger outlines and darker text')}
        {toggle('unlockAll', 'Open all worlds', 'Skip the star requirement between worlds')}
      </section>
    </div>
  );
}

function ProfilesPanel() {
  const { db } = useChild();
  const [confirm, setConfirm] = useState<{ kind: 'child'; child: Child } | { kind: 'all' } | null>(null);
  const exportData = () => {
    const blob = new Blob([actions.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mathverse-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="parent-body">
      <section className="card">
        <h2>Players</h2>
        <div className="profile-list">
          {db.children.map((c) => (
            <div key={c.id} className="profile-row">
              <span className="me-avatar" style={{ background: c.color }}><Companion kind={c.companion} size={40} /></span>
              <span className="pr-name"><b>{c.nickname}</b><small>{TRACKS[c.ageGroup].name} · ages {TRACKS[c.ageGroup].ages}</small></span>
              <Btn variant="ghost" onClick={() => go(`/setup?edit=${c.id}`)}>Edit</Btn>
              <Btn variant="danger" onClick={() => setConfirm({ kind: 'child', child: c })}><Icon name="trash" size={20} /></Btn>
            </div>
          ))}
        </div>
        <Btn variant="secondary" onClick={() => go('/setup')}><Icon name="plus" /> Add a player</Btn>
      </section>

      <AccountSync />
      <PinSettings />
      <RetentionSettings />
      <section className="card">
        <h2>Privacy</h2>
        <ul className="privacy">
          <li>Everything stays on this device unless you sign in to a parent account, which keeps a private copy for your family only.</li>
          <li>We only keep a nickname and an age band for each child.</li>
          <li>No ads, no chat, no location, no third-party tracking.</li>
          <li>{db.privacy?.retentionDays ? `Game history older than ${db.privacy.retentionDays} days is deleted automatically.` : 'Game history is kept until you delete it (up to the latest 1,000 sessions).'}</li>
          <li>Problem reports sent from games hold only the game, level and age band.</li>
        </ul>
        <div className="row-actions">
          <Btn variant="secondary" onClick={exportData}><Icon name="download" /> Export data</Btn>
          <Btn variant="danger" onClick={() => setConfirm({ kind: 'all' })}><Icon name="trash" /> Delete all data</Btn>
        </div>
      </section>

      <section className="card">
        <h2>For educators</h2>
        <p className="help">Add your own questions, edit worlds and games, and review reports. Needs a separate admin passcode.</p>
        <Btn variant="secondary" onClick={() => go('/admin')}>Open content admin</Btn>
      </section>

      {confirm && (
        <Sheet title={confirm.kind === 'all' ? 'Delete all data?' : `Delete ${confirm.child.nickname}?`} onClose={() => setConfirm(null)}>
          <p className="help">
            {confirm.kind === 'all'
              ? 'This permanently removes every player, all progress, stickers and settings from this device. It cannot be undone.'
              : `This permanently removes ${confirm.child.nickname}'s progress, stickers and settings from this device. It cannot be undone.`}
          </p>
          <div className="sheet-actions">
            <Btn variant="danger" size="lg" onClick={() => {
              if (confirm.kind === 'all') {
                actions.wipe();
                setConfirm(null);
                go('/');
              } else {
                actions.deleteChild(confirm.child.id);
                setConfirm(null);
              }
            }}>Delete permanently</Btn>
            <Btn variant="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
          </div>
        </Sheet>
      )}
    </div>
  );
}

