import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { GAMES, SKILLS, WORLDS, TRACKS, gameById, skillById, type AgeGroup, type WorldId } from '../data/curriculum';
import { useDB } from '../lib/store';
import { stopMusic } from '../lib/audio';
import {
  ASSET_RULES, QTYPES, QTYPE_LABEL, addAsset, adminOk, answerText, baseOf, blankQuestion, cms, deleteAsset, endAdminSession, exportPack,
  listAssets, parsePack, startAdminSession, useContent, validateQuestion, type AssetMeta, type ContentPack, type Question, type QType, type Report,
} from '../lib/content';
import { SPRITE_KINDS } from '../art/Sprites';
import { QuestionScene } from '../games/bonus';
import { Btn, Icon, IconBtn, Sheet, go } from '../components/ui';
import { account, useSync } from '../lib/sync';
import type { Level } from '../lib/learning';

const AGES = Object.keys(TRACKS) as AgeGroup[];
const csvNums = (s: string) => s.split(/[,\s]+/).filter(Boolean).map(Number).filter((n) => Number.isFinite(n));
const download = (name: string, text: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

/* ───────── Admin gate ───────── */
let failures = 0;
let lockedUntil = 0;

export function AdminGate({ onOk }: { onOk: () => void }) {
  const content = useContent();
  const setup = !content.admin;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState('');
  const submit = async () => {
    if (Date.now() < lockedUntil) return setErr(`Too many tries. Wait ${Math.ceil((lockedUntil - Date.now()) / 1000)} seconds.`);
    if (setup) {
      if (a.length < 8) return setErr('Use at least 8 characters.');
      if (a !== b) return setErr('The two passcodes do not match.');
      await cms.setAdminPasscode(a);
      startAdminSession();
      return onOk();
    }
    if (await cms.checkAdmin(a)) {
      failures = 0;
      startAdminSession();
      onOk();
    } else {
      failures++;
      if (failures >= 5) {
        lockedUntil = Date.now() + 60_000;
        failures = 0;
      }
      setErr('That passcode is not right.');
      setA('');
    }
  };
  return (
    <main className="screen gate">
      <header className="parent-bar">
        <IconBtn icon="back" label="Back" onClick={() => go('/')} />
        <h1>Content admin</h1>
      </header>
      <div className="gate-card">
        <p>{setup ? 'Create an admin passcode for this device. Keep it away from children and share it only with people who edit content.' : 'Enter the admin passcode.'}</p>
        <input className="text-input" type="password" autoComplete={setup ? 'new-password' : 'current-password'} placeholder="Passcode" value={a} onChange={(e) => { setErr(''); setA(e.target.value); }} onKeyDown={(e) => e.key === 'Enter' && !setup && void submit()} aria-label="Passcode" />
        {setup && <input className="text-input" type="password" autoComplete="new-password" placeholder="Repeat passcode" value={b} onChange={(e) => setB(e.target.value)} aria-label="Repeat passcode" />}
        {err && <p className="help warn">{err}</p>}
        <Btn size="lg" disabled={!a} onClick={() => void submit()}>{setup ? 'Create passcode' : 'Open admin'}</Btn>
        <p className="help">The passcode is stored only as a salted hash on this device. Online admin accounts arrive with the cloud backend.</p>
      </div>
    </main>
  );
}

type Tab = 'questions' | 'worlds' | 'skills' | 'assets' | 'insights' | 'reports' | 'publish';
const TABS: [Tab, string][] = [['questions', 'Questions'], ['worlds', 'Worlds & games'], ['skills', 'Skills'], ['assets', 'Assets'], ['insights', 'Performance'], ['reports', 'Reports'], ['publish', 'Publish']];

export function Admin() {
  const [ok, setOk] = useState(adminOk());
  const [tab, setTab] = useState<Tab>('questions');
  const content = useContent();
  useEffect(() => stopMusic(), []);
  if (!ok) return <AdminGate onOk={() => setOk(true)} />;
  const open = content.reports.filter((r) => r.status === 'open').length;
  return (
    <main className="screen parent admin">
      <header className="parent-bar">
        <IconBtn icon="back" label="Leave admin" onClick={() => { endAdminSession(); go('/'); }} />
        <h1>Content admin</h1>
      </header>
      <div className="seg" role="tablist">
        {TABS.map(([id, label]) => (
          <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>
            {label}{id === 'reports' && open ? ` (${open})` : ''}
          </button>
        ))}
      </div>
      <div className="parent-body">
        {tab === 'questions' && <Questions />}
        {tab === 'worlds' && <WorldsGames />}
        {tab === 'skills' && <Skills />}
        {tab === 'assets' && <Assets />}
        {tab === 'insights' && <Insights />}
        {tab === 'reports' && <Reports />}
        {tab === 'publish' && <Publish />}
      </div>
    </main>
  );
}

/* ───────── Question bank ───────── */
function Questions() {
  const content = useContent();
  const [world, setWorld] = useState<WorldId | 'all'>('all');
  const [editing, setEditing] = useState<Question | null>(null);
  const list = content.questions.filter((q) => world === 'all' || q.worldId === world);
  if (editing) return <QuestionEditor initial={editing} onClose={() => setEditing(null)} />;
  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>Question bank</h2>
          <Btn onClick={() => setEditing(blankQuestion(world === 'all' ? 'forest' : world))}><Icon name="plus" /> New question</Btn>
        </div>
        <p className="help">Published questions appear in each world as a <b>Bonus Challenges</b> game, matched to the child's level.</p>
        <label className="setting">
          <span>World</span>
          <select value={world} onChange={(e) => setWorld(e.target.value as WorldId | 'all')}>
            <option value="all">All worlds</option>
            {WORLDS.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}
          </select>
        </label>
      </section>
      <section className="card">
        {list.length === 0 ? <p className="help">No questions yet. Create one to get started.</p> : (
          <ul className="q-list">
            {list.map((q) => {
              const errs = validateQuestion(q);
              return (
                <li key={q.id}>
                  <button type="button" className="q-row" onClick={() => setEditing(q)}>
                    <b>{q.instructions || 'Untitled question'}</b>
                    <small>{QTYPE_LABEL[q.type]} · {WORLDS.find((w) => w.id === q.worldId)?.title} · {skillById(q.skillId)?.title} · level {q.difficulty}</small>
                  </button>
                  <span className={`status ${q.published ? 'st-confident' : errs.length ? 'st-support' : 'st-new'}`}>{q.published ? 'Published' : errs.length ? 'Needs fixes' : 'Draft'}</span>
                  <Btn variant="ghost" disabled={!q.published && errs.length > 0} onClick={() => cms.setPublished(q.id, !q.published)}>{q.published ? 'Unpublish' : 'Publish'}</Btn>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function Field({ label, children, help }: { label: string; children: ReactNode; help?: string }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}

function QuestionEditor({ initial, onClose }: { initial: Question; onClose: () => void }) {
  const [q, setQ] = useState<Question>(structuredClone(initial));
  const [assets, setAssets] = useState<AssetMeta[]>([]);
  const [preview, setPreview] = useState<{ key: number; result: string }>({ key: 0, result: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => void listAssets().then(setAssets).catch(() => setAssets([])), []);
  const errs = validateQuestion(q);
  const set = (p: Partial<Question>) => setQ((x) => ({ ...x, ...p }));
  const cfg = (p: Partial<Question['config']>) => setQ((x) => ({ ...x, config: { ...x.config, ...p } }));
  const changeType = (type: QType) => {
    const defaults: Record<QType, Question['config']> = {
      choice: { options: ['', ''], answer: 0 },
      fill: { template: '3 + _ = 7', answer: 4 },
      count: { sprite: 'apple', count: 4, options: ['3', '4', '5'] },
      order: { numbers: [4, 1, 3, 2], descending: false },
      compare: { left: 3, right: 6, sprite: 'star', ask: 'more' },
      match: { pairs: [1, 2, 3] },
      numberline: { min: 0, max: 10, answer: 6 },
    };
    set({ type, config: defaults[type] });
  };
  const c = q.config;
  const skillsInWorld = useMemo(() => new Set(GAMES.filter((g) => g.worldId === q.worldId && !g.bonus).flatMap((g) => [...g.skills, ...Object.values(g.levelSkills ?? {}).flat()])), [q.worldId]);

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>{initial.instructions ? 'Edit question' : 'New question'}</h2>
          <IconBtn icon="close" label="Close editor" onClick={onClose} />
        </div>
        <div className="form-grid">
          <Field label="World">
            <select value={q.worldId} onChange={(e) => set({ worldId: e.target.value as WorldId })}>
              {WORLDS.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}
            </select>
          </Field>
          <Field label="Skill (topic)">
            <select value={q.skillId} onChange={(e) => set({ skillId: e.target.value })}>
              <optgroup label="Taught in this world">{SKILLS.filter((s) => skillsInWorld.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</optgroup>
              <optgroup label="Other skills">{SKILLS.filter((s) => !skillsInWorld.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</optgroup>
            </select>
          </Field>
          <Field label="Difficulty">
            <select value={q.difficulty} onChange={(e) => set({ difficulty: Number(e.target.value) as Level })}>
              <option value={1}>1 · Easy</option><option value={2}>2 · Medium</option><option value={3}>3 · Challenging</option>
            </select>
          </Field>
          <Field label="Answer type">
            <select value={q.type} onChange={(e) => changeType(e.target.value as QType)}>
              {QTYPES.map((t) => <option key={t} value={t}>{QTYPE_LABEL[t]}</option>)}
            </select>
          </Field>
        </div>
        <fieldset className="checks">
          <legend>Age groups</legend>
          {AGES.map((a) => (
            <label key={a}><input type="checkbox" checked={q.ageGroups.includes(a)} onChange={(e) => set({ ageGroups: e.target.checked ? [...q.ageGroups, a] : q.ageGroups.filter((x) => x !== a) })} /> {TRACKS[a].name} ({TRACKS[a].ages})</label>
          ))}
        </fieldset>
        <Field label="Learning objective"><input className="text-input" value={q.objective} maxLength={200} onChange={(e) => set({ objective: e.target.value })} placeholder="e.g. Add two numbers within 10" /></Field>
        <Field label="Instructions (read aloud)" help="Keep it short and friendly. This is spoken to the child."><input className="text-input" value={q.instructions} maxLength={200} onChange={(e) => set({ instructions: e.target.value })} placeholder="e.g. How many apples are there?" /></Field>

        <h3 className="sub">Answer configuration</h3>
        {q.type === 'choice' && (
          <>
            {(c.options ?? []).map((o, i) => (
              <div className="option-row" key={i}>
                <input type="radio" name="correct" checked={c.answer === i} onChange={() => cfg({ answer: i })} aria-label={`Option ${i + 1} is correct`} />
                <input className="text-input" value={o} maxLength={40} placeholder={`Option ${i + 1}`} onChange={(e) => cfg({ options: c.options!.map((x, j) => (j === i ? e.target.value : x)) })} />
                <IconBtn icon="trash" label="Remove option" disabled={(c.options ?? []).length <= 2} onClick={() => cfg({ options: c.options!.filter((_, j) => j !== i), answer: Math.min(c.answer ?? 0, c.options!.length - 2) })} />
              </div>
            ))}
            <Btn variant="ghost" disabled={(c.options ?? []).length >= 5} onClick={() => cfg({ options: [...(c.options ?? []), ''] })}><Icon name="plus" /> Add option</Btn>
            <div className="form-grid">
              <Field label="Picture (optional)"><SpriteSelect value={c.sprite} onChange={(v) => cfg({ sprite: v })} allowNone /></Field>
              <Field label="How many pictures"><input className="text-input" type="number" min={1} max={20} value={c.count ?? 1} onChange={(e) => cfg({ count: Number(e.target.value) })} /></Field>
            </div>
          </>
        )}
        {q.type === 'fill' && (
          <div className="form-grid">
            <Field label="Template" help="Use _ for the blank."><input className="text-input" value={c.template ?? ''} onChange={(e) => cfg({ template: e.target.value })} /></Field>
            <Field label="Answer"><input className="text-input" type="number" value={c.answer ?? ''} onChange={(e) => cfg({ answer: Number(e.target.value) })} /></Field>
          </div>
        )}
        {q.type === 'count' && (
          <div className="form-grid">
            <Field label="Object"><SpriteSelect value={c.sprite} onChange={(v) => cfg({ sprite: v })} /></Field>
            <Field label="How many"><input className="text-input" type="number" min={1} max={20} value={c.count ?? 1} onChange={(e) => cfg({ count: Number(e.target.value) })} /></Field>
            <Field label="Answer choices" help="Comma separated"><input className="text-input" value={(c.options ?? []).join(', ')} onChange={(e) => cfg({ options: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></Field>
          </div>
        )}
        {q.type === 'order' && (
          <div className="form-grid">
            <Field label="Numbers" help="Comma separated, 3 to 6"><input className="text-input" value={(c.numbers ?? []).join(', ')} onChange={(e) => cfg({ numbers: csvNums(e.target.value) })} /></Field>
            <Field label="Order"><select value={c.descending ? 'desc' : 'asc'} onChange={(e) => cfg({ descending: e.target.value === 'desc' })}><option value="asc">Smallest first</option><option value="desc">Biggest first</option></select></Field>
          </div>
        )}
        {q.type === 'compare' && (
          <div className="form-grid">
            <Field label="Left group"><input className="text-input" type="number" min={0} max={20} value={c.left ?? 0} onChange={(e) => cfg({ left: Number(e.target.value) })} /></Field>
            <Field label="Right group"><input className="text-input" type="number" min={0} max={20} value={c.right ?? 0} onChange={(e) => cfg({ right: Number(e.target.value) })} /></Field>
            <Field label="Object"><SpriteSelect value={c.sprite} onChange={(v) => cfg({ sprite: v })} /></Field>
            <Field label="Ask for"><select value={c.ask ?? 'more'} onChange={(e) => cfg({ ask: e.target.value as 'more' | 'fewer' })}><option value="more">More</option><option value="fewer">Fewer</option></select></Field>
          </div>
        )}
        {q.type === 'match' && (
          <Field label="Numbers to match with dots" help="Comma separated, 2 to 5 numbers from 1 to 10"><input className="text-input" value={(c.pairs ?? []).join(', ')} onChange={(e) => cfg({ pairs: csvNums(e.target.value) })} /></Field>
        )}
        {q.type === 'numberline' && (
          <div className="form-grid">
            <Field label="From"><input className="text-input" type="number" value={c.min ?? 0} onChange={(e) => cfg({ min: Number(e.target.value) })} /></Field>
            <Field label="To"><input className="text-input" type="number" value={c.max ?? 10} onChange={(e) => cfg({ max: Number(e.target.value) })} /></Field>
            <Field label="Answer"><input className="text-input" type="number" value={c.answer ?? 0} onChange={(e) => cfg({ answer: Number(e.target.value) })} /></Field>
          </div>
        )}

        <h3 className="sub">Support</h3>
        <Field label="Hint" help="Shown after two tries, or when the child taps the bulb."><input className="text-input" value={q.hint} maxLength={160} onChange={(e) => set({ hint: e.target.value })} /></Field>
        <Field label="Feedback when correct"><input className="text-input" value={q.feedback} maxLength={120} onChange={(e) => set({ feedback: e.target.value })} placeholder="e.g. Yes! 3 and 4 make 7." /></Field>
        <div className="form-grid">
          <Field label="Illustration">
            <select value={q.imageAsset ?? ''} onChange={(e) => set({ imageAsset: e.target.value || undefined })}>
              <option value="">None</option>
              {assets.filter((a) => a.kind === 'image').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Audio instructions" help="Plays instead of the device voice.">
            <select value={q.audioAsset ?? ''} onChange={(e) => set({ audioAsset: e.target.value || undefined })}>
              <option value="">Device voice</option>
              {assets.filter((a) => a.kind === 'audio').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
        </div>

        {errs.length > 0 && <ul className="errors">{errs.map((e) => <li key={e}>{e}</li>)}</ul>}
        <div className="row-actions">
          <Btn variant="secondary" onClick={() => { cms.saveQuestion({ ...q, published: false }); onClose(); }}>Save draft</Btn>
          <Btn disabled={errs.length > 0} onClick={() => { cms.saveQuestion({ ...q, published: true }); onClose(); }}><Icon name="check" /> Save and publish</Btn>
          {initial.createdAt !== initial.updatedAt || initial.instructions ? <Btn variant="danger" onClick={() => setConfirmDelete(true)}><Icon name="trash" /> Delete</Btn> : null}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Preview</h2>
          <Btn variant="ghost" onClick={() => setPreview((p) => ({ key: p.key + 1, result: '' }))}><Icon name="restart" /> Reset</Btn>
        </div>
        {errs.length ? <p className="help">Fix the problems above to preview.</p> : (
          <div className="preview-frame">
            <p className="guide-bubble">{q.instructions}</p>
            <QuestionScene key={preview.key} q={q} showHint={false} locked={!!preview.result.startsWith('✓')} say={() => undefined} onAnswer={(ok) => setPreview((p) => ({ ...p, result: ok ? `✓ ${q.feedback || 'Correct'}` : '✗ Try again' }))} />
            {preview.result && <p className={`preview-result ${preview.result.startsWith('✓') ? 'ok' : ''}`}>{preview.result}</p>}
            <p className="help">Answer: {answerText(q)}</p>
          </div>
        )}
      </section>

      {confirmDelete && (
        <Sheet title="Delete this question?" onClose={() => setConfirmDelete(false)}>
          <p className="help">It will be removed from Bonus Challenges and cannot be undone. Children's past results are kept.</p>
          <div className="sheet-actions">
            <Btn variant="danger" size="lg" onClick={() => { cms.deleteQuestion(q.id); onClose(); }}>Delete question</Btn>
            <Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Btn>
          </div>
        </Sheet>
      )}
    </>
  );
}

const PICTURE_SPRITES = SPRITE_KINDS.filter((k) => !['lock', 'shapes', 'puzzle'].includes(k));
function SpriteSelect({ value, onChange, allowNone }: { value?: string; onChange: (v: string | undefined) => void; allowNone?: boolean }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      {allowNone && <option value="">None</option>}
      {PICTURE_SPRITES.map((k) => <option key={k} value={k}>{k}</option>)}
    </select>
  );
}

/* ───────── Worlds & games ───────── */
function WorldsGames() {
  const content = useContent();
  return (
    <>
      <p className="help">Edits go live straight away on this device. Reset restores the built-in text. Unpublished worlds and games disappear from children's maps.</p>
      {WORLDS.map((w) => {
        const e = content.worlds[w.id] ?? {};
        const b = baseOf.worlds[w.id];
        return (
          <details key={w.id} className="card fold">
            <summary><b>{w.title}</b><span className={`status ${w.open ? 'st-confident' : 'st-new'}`}>{w.open ? 'Published' : 'Hidden'}</span></summary>
            <EditText label="Title" value={e.title ?? ''} placeholder={b.title} onSave={(v) => cms.editWorld(w.id, { title: v || undefined })} />
            <EditText label="Tagline" value={e.tagline ?? ''} placeholder={b.tagline} onSave={(v) => cms.editWorld(w.id, { tagline: v || undefined })} />
            <EditText label="Learning objectives (one per line)" multiline value={(e.objectives ?? []).join('\n')} placeholder={b.objectives.join('\n')} onSave={(v) => cms.editWorld(w.id, { objectives: v.split('\n').map((x) => x.trim()).filter(Boolean) })} />
            <label className="setting toggle"><span>Published</span><input type="checkbox" checked={e.published !== false} disabled={w.id === 'forest'} onChange={(ev) => cms.editWorld(w.id, { published: ev.target.checked })} /></label>
            {w.id === 'forest' && <p className="help">The first world always stays published.</p>}
            <h3 className="sub">Games</h3>
            {GAMES.filter((g) => g.worldId === w.id && !g.bonus).map((g) => {
              const ge = content.games[g.id] ?? {};
              const gb = baseOf.games[g.id];
              return (
                <details key={g.id} className="fold inner">
                  <summary>{g.title}<span className={`status ${g.hidden ? 'st-new' : 'st-confident'}`}>{g.hidden ? 'Hidden' : 'Live'}</span></summary>
                  <EditText label="Title" value={ge.title ?? ''} placeholder={gb.title} onSave={(v) => cms.editGame(g.id, { title: v || undefined })} />
                  <EditText label="Description" value={ge.blurb ?? ''} placeholder={gb.blurb} onSave={(v) => cms.editGame(g.id, { blurb: v || undefined })} />
                  <EditText label="How to play (read aloud)" multiline value={ge.howTo ?? ''} placeholder={gb.howTo} onSave={(v) => cms.editGame(g.id, { howTo: v || undefined })} />
                  <label className="setting toggle"><span>Published</span><input type="checkbox" checked={ge.published !== false} onChange={(ev) => cms.editGame(g.id, { published: ev.target.checked })} /></label>
                  <Btn variant="ghost" onClick={() => cms.resetGame(g.id)}>Reset game to default</Btn>
                </details>
              );
            })}
            <Btn variant="ghost" onClick={() => cms.resetWorld(w.id)}>Reset world to default</Btn>
          </details>
        );
      })}
    </>
  );
}

function EditText({ label, value, placeholder, onSave, multiline }: { label: string; value: string; placeholder: string; onSave: (v: string) => void; multiline?: boolean }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const dirty = v !== value;
  return (
    <div className="form-field">
      <span>{label}</span>
      {multiline ? (
        <textarea className="text-input" rows={3} value={v} placeholder={placeholder} maxLength={600} onChange={(e) => setV(e.target.value)} />
      ) : (
        <input className="text-input" value={v} placeholder={placeholder} maxLength={120} onChange={(e) => setV(e.target.value)} />
      )}
      {dirty && <div className="row-actions"><Btn onClick={() => onSave(v.trim())}>Save</Btn><Btn variant="ghost" onClick={() => setV(value)}>Cancel</Btn></div>}
    </div>
  );
}

/* ───────── Skills, objectives and prerequisites ───────── */
/** True when making `skill` depend on `pre` would create a loop. */
export function createsCycle(skill: string, pre: string, prereqs: (id: string) => string[]): boolean {
  const stack = [pre];
  const seen = new Set<string>();
  while (stack.length) {
    const s = stack.pop()!;
    if (s === skill) return true;
    if (seen.has(s)) continue;
    seen.add(s);
    stack.push(...prereqs(s));
  }
  return false;
}

function Skills() {
  useContent();
  return (
    <>
      <p className="help">Prerequisites decide when a skill is recommended. A skill cannot depend on itself, directly or through other skills.</p>
      {SKILLS.map((s) => {
        const b = baseOf.skills[s.id];
        return (
          <details key={s.id} className="card fold">
            <summary><b>{s.title}</b><small>{s.category}</small></summary>
            <EditText label="Title" value={s.title === b.title ? '' : s.title} placeholder={b.title} onSave={(v) => cms.editSkill(s.id, { title: v || undefined })} />
            <EditText label="Learning objective" multiline value={s.objective === b.objective ? '' : s.objective} placeholder={b.objective} onSave={(v) => cms.editSkill(s.id, { objective: v || undefined })} />
            <fieldset className="checks">
              <legend>Age groups</legend>
              {AGES.map((a) => (
                <label key={a}><input type="checkbox" checked={s.ages.includes(a)} onChange={(e) => {
                  const ages = e.target.checked ? [...s.ages, a] : s.ages.filter((x) => x !== a);
                  if (ages.length) cms.editSkill(s.id, { ages });
                }} /> {TRACKS[a].name}</label>
              ))}
            </fieldset>
            <fieldset className="checks cols">
              <legend>Prerequisites</legend>
              {SKILLS.filter((x) => x.id !== s.id).map((x) => {
                const on = s.prerequisites.includes(x.id);
                const loop = !on && createsCycle(s.id, x.id, (id) => skillById(id).prerequisites);
                return (
                  <label key={x.id} className={loop ? 'is-disabled' : ''} title={loop ? 'This would create a loop' : ''}>
                    <input type="checkbox" checked={on} disabled={loop} onChange={(e) => cms.editSkill(s.id, { prerequisites: e.target.checked ? [...s.prerequisites, x.id] : s.prerequisites.filter((p) => p !== x.id) })} /> {x.title}
                  </label>
                );
              })}
            </fieldset>
            <Btn variant="ghost" onClick={() => cms.resetSkill(s.id)}>Reset skill to default</Btn>
          </details>
        );
      })}
    </>
  );
}

/* ───────── Assets ───────── */
function Assets() {
  const content = useContent();
  const [assets, setAssets] = useState<AssetMeta[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<AssetMeta | null>(null);
  const refresh = async () => {
    const list = await listAssets().catch(() => []);
    setAssets(list);
    const { assetUrl } = await import('../lib/content');
    const map: Record<string, string> = {};
    for (const a of list) map[a.id] = (await assetUrl(a.id)) ?? '';
    setUrls(map);
  };
  useEffect(() => void refresh(), []);
  const usedBy = (id: string) => content.questions.filter((q) => q.imageAsset === id || q.audioAsset === id).length;
  return (
    <>
      <section className="card">
        <h2>Upload illustrations and audio</h2>
        <p className="help">Images: PNG, JPEG, WebP or GIF up to {ASSET_RULES.image.max / 1_000_000} MB. Audio: MP3, OGG, WAV or M4A up to {ASSET_RULES.audio.max / 1_000_000} MB. Files are checked by their contents; SVG and other formats that can carry scripts are refused.</p>
        <label className="btn btn-primary btn-md upload">
          <Icon name="plus" /> {busy ? 'Uploading…' : 'Choose files'}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,audio/*" multiple hidden disabled={busy} onChange={async (e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            setBusy(true);
            const out: string[] = [];
            for (const f of files) {
              try {
                await addAsset(f);
                out.push(`Added ${f.name}.`);
              } catch (err) {
                out.push(`${f.name}: ${(err as Error).message}`);
              }
            }
            setMsg(out.join(' '));
            setBusy(false);
            void refresh();
          }} />
        </label>
        {msg && <p className="help" role="status">{msg}</p>}
      </section>
      <section className="card">
        <h2>Library</h2>
        {assets.length === 0 ? <p className="help">No assets yet.</p> : (
          <ul className="asset-list">
            {assets.map((a) => (
              <li key={a.id}>
                {a.kind === 'image' ? <img src={urls[a.id]} alt="" /> : <audio controls src={urls[a.id]} />}
                <span className="pr-name"><b>{a.name}</b><small>{a.type} · {Math.round(a.size / 1024)} KB · {`used by ${usedBy(a.id)} ${usedBy(a.id) === 1 ? 'question' : 'questions'}`}</small></span>
                <IconBtn icon="trash" label={`Delete ${a.name}`} onClick={() => setConfirm(a)} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {confirm && (
        <Sheet title={`Delete ${confirm.name}?`} onClose={() => setConfirm(null)}>
          <p className="help">{usedBy(confirm.id) ? `${usedBy(confirm.id)} question(s) use it; they will show no picture or fall back to the device voice.` : 'Nothing uses it.'} This cannot be undone.</p>
          <div className="sheet-actions">
            <Btn variant="danger" size="lg" onClick={async () => { await deleteAsset(confirm.id); setConfirm(null); void refresh(); }}>Delete file</Btn>
            <Btn variant="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
          </div>
        </Sheet>
      )}
    </>
  );
}

/* ───────── Performance ───────── */
export interface GameStat { id: string; plays: number; completed: number; accuracy: number; hintRate: number; minutes: number; flag: '' | 'hard' | 'easy' | 'leaving' }
export function gameStats(sessions: { gameId: string; completed: boolean; questions: number; firstTry: number; hints: number; start: number; end: number }[]): GameStat[] {
  const by = new Map<string, typeof sessions>();
  for (const s of sessions) by.set(s.gameId, [...(by.get(s.gameId) ?? []), s]);
  return [...by.entries()].map(([id, ss]) => {
    const q = ss.reduce((t, s) => t + s.questions, 0);
    const completed = ss.filter((s) => s.completed).length;
    const accuracy = q ? ss.reduce((t, s) => t + s.firstTry, 0) / q : 0;
    const hintRate = q ? ss.reduce((t, s) => t + s.hints, 0) / q : 0;
    const flag: GameStat['flag'] = ss.length < 5 ? '' : accuracy < 0.4 ? 'hard' : accuracy > 0.95 ? 'easy' : completed / ss.length < 0.5 ? 'leaving' : '';
    return { id, plays: ss.length, completed, accuracy, hintRate, minutes: ss.reduce((t, s) => t + (s.end - s.start), 0) / 60000 / ss.length, flag };
  }).sort((a, b) => b.plays - a.plays);
}

function Insights() {
  const db = useDB();
  const content = useContent();
  const stats = gameStats(db.sessions);
  const [fps, setFps] = useState<number | null>(null);
  const [storage, setStorage] = useState<string>('');
  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => setStorage(`${((e.usage ?? 0) / 1_048_576).toFixed(1)} MB used`));
  }, []);
  const measure = () => {
    let frames = 0;
    const t0 = performance.now();
    const tick = () => {
      frames++;
      if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
      else setFps(Math.round(frames / ((performance.now() - t0) / 1000)));
    };
    requestAnimationFrame(tick);
  };
  const FLAG = { hard: 'May be too hard', easy: 'May be too easy', leaving: 'Children leave early', '': '' };
  return (
    <>
      <div className="stat-grid">
        <div className="stat"><small>Game sessions</small><b>{db.sessions.length}</b></div>
        <div className="stat"><small>Players on device</small><b>{db.children.length}</b></div>
        <div className="stat"><small>Published questions</small><b>{content.questions.filter((q) => q.published).length}</b></div>
        <div className="stat"><small>Open reports</small><b>{content.reports.filter((r) => r.status === 'open').length}</b></div>
      </div>
      <section className="card">
        <h2>Games</h2>
        <p className="help">Combined across every player on this device. No names are shown. Flags appear after 5 plays.</p>
        {stats.length === 0 ? <p className="help">No games played yet.</p> : (
          <div className="table-wrap">
            <table className="stats-table">
              <thead><tr><th>Game</th><th>Plays</th><th>Finished</th><th>First try</th><th>Hints</th><th>Avg min</th><th /></tr></thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.id}>
                    <td>{gameById(s.id)?.title ?? s.id}</td>
                    <td>{s.plays}</td>
                    <td>{Math.round((s.completed / s.plays) * 100)}%</td>
                    <td>{Math.round(s.accuracy * 100)}%</td>
                    <td>{Math.round(s.hintRate * 100)}%</td>
                    <td>{s.minutes.toFixed(1)}</td>
                    <td>{s.flag && <span className="status st-support">{FLAG[s.flag]}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <h2>This device</h2>
        <div className="setting"><span>Frame rate</span><span>{fps === null ? <Btn variant="ghost" onClick={measure}>Measure for 2 seconds</Btn> : `${fps} fps`}</span></div>
        <div className="setting"><span>Storage</span><span>{storage || 'Not available'}</span></div>
        <div className="setting"><span>Offline ready</span><span>{'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Yes' : 'After the first visit to the built app'}</span></div>
      </section>
    </>
  );
}

/* ───────── Reports ───────── */
const REASON: Record<Report['reason'], string> = { 'too-hard': 'Too hard', broken: 'Something is broken', confusing: 'Confusing', other: 'Other' };
function Reports() {
  const content = useContent();
  const [show, setShow] = useState<'open' | 'all'>('open');
  const list = [...content.reports].reverse().filter((r) => show === 'all' || r.status === 'open');
  return (
    <section className="card">
      <div className="card-head">
        <h2>Reported content</h2>
        <select value={show} onChange={(e) => setShow(e.target.value as 'open' | 'all')}><option value="open">Open</option><option value="all">All</option></select>
      </div>
      <p className="help">Sent from the pause menu during a game. Reports hold only the game, level, reason and age band, never the child's name.</p>
      {list.length === 0 ? <p className="help">Nothing to review.</p> : (
        <ul className="report-list">
          {list.map((r) => <ReportRow key={r.id} r={r} />)}
        </ul>
      )}
    </section>
  );
}
function ReportRow({ r }: { r: Report }) {
  const [note, setNote] = useState(r.note);
  return (
    <li>
      <div className="pr-name">
        <b>{gameById(r.gameId)?.title ?? r.gameId} · {REASON[r.reason]}</b>
        <small>Level {r.level} · {TRACKS[r.ageGroup].name} · {new Date(r.createdAt).toLocaleString()}</small>
      </div>
      <input className="text-input" placeholder="Note (optional)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
      <div className="row-actions">
        <Btn variant={r.status === 'resolved' ? 'primary' : 'secondary'} onClick={() => cms.reviewReport(r.id, 'resolved', note)}>Resolved</Btn>
        <Btn variant={r.status === 'dismissed' ? 'primary' : 'ghost'} onClick={() => cms.reviewReport(r.id, 'dismissed', note)}>Dismiss</Btn>
        {r.status !== 'open' && <Btn variant="ghost" onClick={() => cms.reviewReport(r.id, 'open', note)}>Reopen</Btn>}
      </div>
    </li>
  );
}

/* ───────── Publish: content packs ───────── */
function Publish() {
  const content = useContent();
  const [pending, setPending] = useState<{ pack: ContentPack; notes: string[] } | null>(null);
  const [err, setErr] = useState('');
  const drafts = content.questions.filter((q) => !q.published).length;
  const edits = Object.keys(content.worlds).length + Object.keys(content.games).length + Object.keys(content.skills).length;
  return (
    <>
      <section className="card">
        <h2>Status</h2>
        <div className="setting"><span>Published questions</span><b>{content.questions.length - drafts}</b></div>
        <div className="setting"><span>Drafts</span><b>{drafts}</b></div>
        <div className="setting"><span>Edited worlds, games and skills</span><b>{edits}</b></div>
        <div className="setting"><span>Last content pack exported</span><span>{content.publishedAt ? new Date(content.publishedAt).toLocaleString() : 'Never'}</span></div>
      </section>
      <section className="card">
        <h2>Content packs</h2>
        <p className="help">Export a pack to move content to another device or keep a backup. Importing replaces all editorial content here (worlds, games, skills and questions). Children's progress is never touched. Images and audio are not included; re-attach them on the new device.</p>
        <div className="row-actions">
          <Btn onClick={() => { download(`mathverse-content-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportPack(), null, 2)); cms.markPublished(); }}><Icon name="download" /> Export pack</Btn>
          <label className="btn btn-secondary btn-md upload">
            Import pack
            <input type="file" accept="application/json,.json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              if (f.size > 5_000_000) return setErr('Packs must be under 5 MB.');
              try {
                setErr('');
                setPending(parsePack(await f.text()));
              } catch (x) {
                setErr((x as Error).message || 'Could not read that file.');
              }
            }} />
          </label>
        </div>
        {err && <p className="help warn">{err}</p>}
      </section>
      <CloudPublish />
      {pending && (
        <Sheet title="Replace content with this pack?" onClose={() => setPending(null)}>
          <p className="help">{pending.pack.questions.length} questions, {Object.keys(pending.pack.worlds).length + Object.keys(pending.pack.games).length + Object.keys(pending.pack.skills).length} edits. Exported {new Date(pending.pack.exportedAt).toLocaleString()}.</p>
          {pending.notes.length > 0 && <ul className="errors">{pending.notes.slice(0, 8).map((n) => <li key={n}>{n}</li>)}</ul>}
          <div className="sheet-actions">
            <Btn size="lg" onClick={() => { cms.replaceEditorial(pending.pack); setPending(null); }}>Replace content</Btn>
            <Btn variant="ghost" onClick={() => setPending(null)}>Cancel</Btn>
          </div>
        </Sheet>
      )}
    </>
  );
}

function CloudPublish() {
  const sync = useSync();
  const [msg, setMsg] = useState('');
  if (!sync.configured) return null;
  return (
    <section className="card">
      <h2>Publish to every device</h2>
      {!sync.user?.admin ? (
        <p className="help">Sign in (Parent dashboard → Privacy) with an account that has the admin role to publish this content to every family. The admin role is granted in Firebase, not in the app.</p>
      ) : (
        <>
          <p className="help">Families get the new content the next time their app syncs. Images and audio are not included yet.</p>
          <Btn onClick={async () => {
            try {
              await account.publishContent(JSON.stringify(exportPack()));
              cms.markPublished();
              setMsg('Published.');
            } catch (e) {
              setMsg((e as Error).message);
            }
          }}>Publish now</Btn>
          {msg && <p className="help" role="status">{msg}</p>}
        </>
      )}
    </section>
  );
}
