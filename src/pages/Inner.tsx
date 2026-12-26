// Journal, faith and wellness.
import React, { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { all, byId, Item, remove, save } from '../store';
import { addDays, catName, fmt, goalProgress, pct, range, today, weekStart } from '../lib';
import { Bar, Card, Columns, Delete, Empty, Field, Form, go, Page, Tabs, Tick, toast } from '../ui';
import { goalFields, journalFields, PROMPTS } from '../forms';
import { BOOKS } from '../bible';

function Entries({ types, q = '', onEdit }: { types: string[]; q?: string; onEdit: (j: Item) => void }) {
  const list = all('journal').filter((j) => types.includes(j.type) && `${j.title} ${j.body}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date!.localeCompare(a.date!));
  if (!list.length) return <Empty>No entries here yet.</Empty>;
  return <div className="space-y-3">{list.map((j) => <article key={j.id} className="paper rounded-2xl border border-mauve/20 p-4">
    <header className="flex items-start justify-between gap-2"><div><p className="text-xs text-brown/60">{j.type} · {fmt(j.date!, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}{j.categoryId ? ` · ${catName(j.categoryId)}` : ''}</p>{j.title && <h3 className="font-serif text-2xl">{j.title}</h3>}</div>
      <span className="flex"><button className="icon" aria-label="Edit entry" onClick={() => onEdit(j)}><Pencil size={14} /></button><Delete onConfirm={() => remove('journal', j.id)} /></span></header>
    <p className="whitespace-pre-wrap leading-7">{j.body}</p>
  </article>)}</div>;
}
const EntryForm = ({ entry, onClose }: { entry: any; onClose: () => void }) => <Form title={entry.id ? 'Edit entry' : `${entry.type} journal`} fields={journalFields} initial={entry} onClose={onClose} onSave={(v) => save('journal', v)} />;

export function JournalPage() {
  const types = ['Daily', 'Gratitude', 'Prayer', 'Self-reflection', 'Weekly', 'Monthly'];
  const [tab, setTab] = useState('All');
  const [q, setQ] = useState('');
  const [entry, setEntry] = useState<any>(null);
  const type = tab === 'All' ? 'Daily' : tab;
  const fresh = (prompt?: string) => setEntry({ type, date: today(), body: prompt ? prompt + '\n\n' : '' });
  return (
    <Page title="Journal" intro="A private notebook. Prompts are there if you want them." action={<button className="btn" onClick={() => fresh()}><Plus size={16} />Write</button>}>
      <Tabs tabs={['All', ...types]} value={tab} onChange={setTab} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_280px]">
        <div><input aria-label="Search journal" className="input mb-3" placeholder="Search your entries" value={q} onChange={(e) => setQ(e.target.value)} />
          <Entries types={tab === 'All' ? Object.keys(PROMPTS) : [tab]} q={q} onEdit={setEntry} /></div>
        <Card title="Prompts" className="paper">{PROMPTS[type].map((p) => <button key={p} className="mb-2 block text-left font-script text-2xl leading-tight text-accent hover:underline" onClick={() => fresh(p)}>{p}</button>)}</Card>
      </div>
      {entry && <EntryForm entry={entry} onClose={() => setEntry(null)} />}
    </Page>
  );
}

const ROUTINE = ['Pray before checking my phone', 'Read a Bible chapter', 'Write down what I am praying for', 'Reflect on scripture', 'Practise gratitude'];
const prayerFields: Field[] = [
  { k: 'request', label: 'Prayer request', required: true },
  { k: 'category', label: 'Category', type: 'select', required: true, options: ['Personal', 'Family', 'Friends', 'Health', 'Work and study', 'Finances', 'Church and community', 'Other'] },
  { k: 'created', label: 'Date created', type: 'date', required: true },
  { k: 'status', label: 'Status', type: 'select', required: true, options: ['Praying', 'Waiting', 'Answered'] },
  { k: 'answered', label: 'Answered on', type: 'date', show: (v) => v.status === 'Answered' },
  { k: 'notes', label: 'Notes', type: 'textarea' },
];

export function FaithPage() {
  const [tab, setTab] = useState('Today');
  const [edit, setEdit] = useState<{ kind: string; v: any } | null>(null);
  const [entry, setEntry] = useState<any>(null);
  const [filter, setFilter] = useState('Open');
  const [q, setQ] = useState('');
  const t = today();
  const day = byId('days', t) ?? { id: t, date: t };
  const settings = byId('settings', 'me');
  const routine: string[] = settings?.routine ?? ROUTINE;
  const ticked: string[] = day.routine ?? [];
  const prayers = all('prayers').filter((p) => (filter === 'All' || (filter === 'Answered') === (p.status === 'Answered')) && `${p.request} ${p.notes} ${p.category}`.toLowerCase().includes(q.toLowerCase()));
  const goals = all('goals').filter((g) => g.categoryId === 'faith' && !g.archived);
  return (
    <Page title="Faith" intro="A quiet place for prayer, scripture and gratitude.">
      <Tabs tabs={['Today', 'Prayer list', 'Reading plans', 'Journals']} value={tab} onChange={setTab} />
      {tab === 'Today' && <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Daily routine" action={<button className="link" onClick={() => setEdit({ kind: 'routine', v: { text: routine.join('\n') } })}>Edit list</button>}>
          {routine.map((r) => <p key={r} className="flex items-center gap-3 py-1.5"><Tick on={ticked.includes(r)} label={r} onClick={() => save('days', { id: t, date: t, routine: ticked.includes(r) ? ticked.filter((x) => x !== r) : [...ticked, r] })} />{r}</p>)}
        </Card>
        <Card title="Today's scripture" className="paper" action={<button className="link" onClick={() => setEdit({ kind: 'scripture', v: day })}>{day.verseRef ? 'Edit' : 'Add'}</button>}>
          {day.verseRef ? <><p className="whitespace-pre-wrap font-serif text-2xl italic">{day.verseText}</p><p className="mt-2 text-right">{day.verseRef}{day.version ? `, ${day.version}` : ''}</p></>
            : <Empty>Copy today's passage from your own Bible. The app never writes or guesses scripture.</Empty>}
        </Card>
        <Card title="Spiritual goals" action={<button className="link" onClick={() => setEdit({ kind: 'goal', v: { categoryId: 'faith', year: settings?.year ?? 2027, start: t, priority: 'Medium' } })}>New goal</button>}>
          {goals.length ? goals.map((g) => <button key={g.id} className="mb-3 block w-full text-left" onClick={() => go(`goal-${g.id}`)}><span className="flex justify-between"><span>{g.title}</span><span>{goalProgress(g)}%</span></span><Bar value={goalProgress(g)} /></button>) : <Empty>No faith goals yet.</Empty>}
        </Card>
        <Card title="Weekly spiritual reflection" action={<button className="link" onClick={() => setEntry({ type: 'Spiritual', date: t, categoryId: 'faith' })}>Write</button>}>
          <Entries types={['Spiritual']} onEdit={setEntry} />
        </Card>
      </div>}
      {tab === 'Prayer list' && <>
        <div className="mb-3 flex flex-wrap gap-2">
          <select aria-label="Show prayers" className="input !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option>Open</option><option>Answered</option><option>All</option></select>
          <input aria-label="Search prayers" className="input !w-52" placeholder="Search prayers" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={() => setEdit({ kind: 'prayer', v: { created: t, status: 'Praying', category: 'Personal' } })}><Plus size={15} />Add request</button>
        </div>
        {prayers.length ? <div className="grid gap-3 md:grid-cols-2">{prayers.map((p) => <Card key={p.id} className="paper">
          <p className="text-xs text-brown/60">{p.category} · added {fmt(p.created)} · {p.status}{p.status === 'Answered' && p.answered ? ` ${fmt(p.answered)}` : ''}</p>
          <p className="font-serif text-2xl">{p.request}</p>{p.notes && <p className="whitespace-pre-wrap">{p.notes}</p>}
          <div className="mt-2 flex items-center gap-1">{p.status !== 'Answered' && <button className="btn-ghost" onClick={() => { save('prayers', { id: p.id, status: 'Answered', answered: t }); toast('Marked as answered'); }}>Mark answered</button>}<button className="icon" aria-label="Edit prayer" onClick={() => setEdit({ kind: 'prayer', v: p })}><Pencil size={14} /></button><Delete onConfirm={() => remove('prayers', p.id)} /></div>
        </Card>)}</div> : <Empty>No prayer requests in this view.</Empty>}
      </>}
      {tab === 'Reading plans' && <>
        <button className="btn mb-3" onClick={() => setEdit({ kind: 'plan', v: { books: [] } })}><Plus size={15} />Create plan</button>
        {!all('plans').length && <Empty>Create a plan by choosing the books you want to read.</Empty>}
        <div className="space-y-4">{all('plans').map((plan) => {
          const chapters = BOOKS.filter(([b]) => plan.books.includes(b));
          const total = chapters.reduce((n, [, c]) => n + c, 0);
          const read: any[] = (plan.read ?? []).filter((r: any) => plan.books.includes(r.ref.slice(0, r.ref.lastIndexOf(' '))));
          return <Card key={plan.id} title={plan.name} action={<span className="flex"><button className="icon" aria-label="Edit plan" onClick={() => setEdit({ kind: 'plan', v: plan })}><Pencil size={14} /></button><Delete onConfirm={() => remove('plans', plan.id)} /></span>}>
            <p className="text-sm">{read.length} of {total} chapters</p><Bar value={pct(read.length, total)} color="#C6A66B" />
            {chapters.map(([book, n]) => <details key={book} className="mt-2"><summary className="cursor-pointer">{book} <span className="text-xs text-brown/60">{read.filter((r) => r.ref.startsWith(book + ' ')).length}/{n}</span></summary>
              <div className="mt-2 flex flex-wrap gap-1.5">{Array.from({ length: n }, (_, i) => { const ref = `${book} ${i + 1}`, on = (plan.read ?? []).some((r: any) => r.ref === ref);
                return <button key={ref} aria-pressed={on} aria-label={ref} className={`h-9 w-9 rounded-full border text-sm ${on ? 'border-olive bg-olive text-onshell' : 'border-mauve/40 hover:bg-blush/40'}`} onClick={() => save('plans', { id: plan.id, read: on ? plan.read.filter((r: any) => r.ref !== ref) : [...(plan.read ?? []), { ref, on: t }] })}>{i + 1}</button>; })}</div></details>)}
          </Card>;
        })}</div>
      </>}
      {tab === 'Journals' && <>
        <div className="mb-3 flex flex-wrap gap-2">{['Prayer', 'Gratitude', 'Spiritual'].map((type) => <button key={type} className="btn" onClick={() => setEntry({ type, date: t, categoryId: 'faith' })}><Plus size={15} />{type} entry</button>)}</div>
        <Entries types={['Prayer', 'Gratitude', 'Spiritual']} onEdit={setEntry} />
      </>}
      {edit?.kind === 'prayer' && <Form title="Prayer request" fields={prayerFields} initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('prayers', { ...v, answered: v.status === 'Answered' ? v.answered || t : undefined })} />}
      {edit?.kind === 'scripture' && <Form title="Today's scripture" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('days', v)} fields={[{ k: 'verseRef', label: 'Reference', required: true }, { k: 'verseText', label: 'Passage', type: 'textarea', required: true }, { k: 'version', label: 'Translation' }]} />}
      {edit?.kind === 'routine' && <Form title="Spiritual routine" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('settings', { id: 'me', routine: String(v.text).split('\n').map((s) => s.trim()).filter(Boolean) })} fields={[{ k: 'text', label: 'One practice per line', type: 'textarea', rows: 7, required: true }]} />}
      {edit?.kind === 'goal' && <Form title="Spiritual goal" fields={goalFields()} initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('goals', { ...v, year: Number(v.year) })} />}
      {edit?.kind === 'plan' && <Form title="Reading plan" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => { if (!v.books?.length) return toast('Plan not saved: choose at least one book.'); save('plans', v); }}
        fields={[{ k: 'name', label: 'Plan name', required: true }, { k: 'books', label: 'Books (choose at least one)', type: 'checks', options: BOOKS.map(([b]) => b) }]} />}
      {entry && <EntryForm entry={entry} onClose={() => setEntry(null)} />}
    </Page>
  );
}

const workoutFields: Field[] = [
  { k: 'title', label: 'Workout or routine', required: true },
  { k: 'date', label: 'Date', type: 'date', required: true },
  { k: 'minutes', label: 'Minutes', type: 'number' },
  { k: 'exercises', label: 'Exercises', type: 'textarea', hint: 'One per line, for example: Squats 3 x 12' },
  { k: 'repeat', label: 'Also schedule weekly for this many more weeks', type: 'number' },
];
const CARE = ['Skincare', 'Time outdoors', 'Stretching', 'Quiet time', 'Screen-free wind down'];

export function WellnessPage() {
  const t = today();
  const [edit, setEdit] = useState<any>(null);
  const [goal, setGoal] = useState<any>(null);
  const [entry, setEntry] = useState<any>(null);
  const [date, setDate] = useState(t);
  const log = byId('logs', date) ?? { id: date, date, water: 0, care: [] };
  const put = (p: object) => save('logs', { ...log, ...p });
  const week = range(weekStart(date), 7);
  const workouts = [...all('workouts')].sort((a, b) => a.date!.localeCompare(b.date!));
  const upcoming = workouts.filter((w) => w.date! >= addDays(t, -7)).slice(0, 12);
  const goals = all('goals').filter((g) => g.categoryId === 'health' && !g.archived);
  const n = (d: string, k: string) => Number(byId('logs', d)?.[k]) || 0;
  const slept = week.filter((d) => n(d, 'sleep'));
  return (
    <Page title="Wellness" intro="Movement, water, rest and care. A personal record, not medical advice." action={<input type="date" aria-label="Log date" className="input !w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title={date === t ? 'Today' : fmt(date)}>
          <span className="label">Water (glasses)</span>
          <div className="mb-3 flex items-center gap-3"><button className="btn-ghost" aria-label="Remove a glass" onClick={() => put({ water: Math.max(0, (log.water || 0) - 1) })}>−</button><b className="font-serif text-3xl tabular-nums">{log.water || 0}</b><button className="btn" aria-label="Add a glass" onClick={() => put({ water: (log.water || 0) + 1 })}>+</button></div>
          <label className="label">Sleep (hours)<input key={date} type="number" min={0} max={24} step={0.5} className="input mt-1 !w-32" defaultValue={log.sleep} onBlur={(e) => { const v = e.target.value; if (v === String(log.sleep ?? '')) return; if (Number(v) < 0 || Number(v) > 24) return toast('Sleep must be between 0 and 24 hours.'); put({ sleep: v }); toast('Sleep saved'); }} /></label>
          <span className="label mt-3">Self-care</span>
          <div className="flex flex-wrap gap-2">{CARE.map((c) => { const on = (log.care ?? []).includes(c); return <button key={c} aria-pressed={on} className={on ? 'chip chip-on' : 'chip'} onClick={() => put({ care: on ? log.care.filter((x: string) => x !== c) : [...(log.care ?? []), c] })}>{c}</button>; })}</div>
        </Card>
        <Card title="Weekly overview">
          <p className="mb-2 text-sm">{workouts.filter((w) => week.includes(w.date!) && w.done).length} workouts done · {week.reduce((s, d) => s + n(d, 'water'), 0)} glasses · {slept.length ? (slept.reduce((s, d) => s + n(d, 'sleep'), 0) / slept.length).toFixed(1) + ' h average sleep' : 'no sleep logged'}</p>
          <Columns height={90} series={[{ name: 'Water glasses', color: '#A8606F' }]} data={week.map((d) => ({ label: fmt(d, { weekday: 'short' }), values: [n(d, 'water')] }))} />
          <div className="mt-3"><Columns height={90} series={[{ name: 'Sleep hours', color: '#A5AD91' }]} data={week.map((d) => ({ label: fmt(d, { weekday: 'short' }), values: [n(d, 'sleep')] }))} /></div>
        </Card>
        <Card title="Workout schedule" action={<button className="btn" onClick={() => setEdit({ date })}><Plus size={15} />Plan workout</button>}>
          {upcoming.length ? upcoming.map((w) => <div key={w.id} className="flex items-start gap-3 border-t border-mauve/15 py-2"><Tick on={!!w.done} label={`${w.title} completed`} onClick={() => save('workouts', { id: w.id, done: !w.done })} /><div className="min-w-0 flex-1"><p>{w.title} <span className="text-xs text-brown/60">{fmt(w.date!, { weekday: 'short', day: 'numeric', month: 'short' })}{w.minutes ? ` · ${w.minutes} min` : ''}</span></p>{w.exercises && <p className="whitespace-pre-wrap text-sm text-brown/70">{w.exercises}</p>}</div><button className="icon" aria-label="Edit workout" onClick={() => setEdit(w)}><Pencil size={14} /></button><Delete onConfirm={() => remove('workouts', w.id)} /></div>) : <Empty>No workouts planned.</Empty>}
        </Card>
        <Card title="Fitness goals" action={<button className="link" onClick={() => setGoal({ categoryId: 'health', start: t, year: byId('settings', 'me')?.year ?? 2027, priority: 'Medium' })}>New goal</button>}>
          {goals.length ? goals.map((g) => <button key={g.id} className="mb-3 block w-full text-left" onClick={() => go(`goal-${g.id}`)}><span className="flex justify-between"><span>{g.title}</span><span>{goalProgress(g)}%</span></span><Bar value={goalProgress(g)} color="#A5AD91" /></button>) : <Empty>No fitness goals yet.</Empty>}
        </Card>
        <Card className="lg:col-span-2" title="Body wellness reflections" action={<button className="link" onClick={() => setEntry({ type: 'Wellness', date, categoryId: 'health' })}>Write</button>}><Entries types={['Wellness']} onEdit={setEntry} /></Card>
      </div>
      {edit && <Form title={edit.id ? 'Edit workout' : 'Plan workout'} fields={edit.id ? workoutFields.slice(0, 4) : workoutFields} initial={edit} onClose={() => setEdit(null)} onSave={({ repeat, ...v }) => { save('workouts', v); for (let i = 1; i <= Math.min(52, Number(repeat) || 0); i++) save('workouts', { ...v, id: undefined, date: addDays(v.date, 7 * i) }); }} />}
      {goal && <Form title="Fitness goal" fields={goalFields()} initial={goal} onClose={() => setGoal(null)} onSave={(v) => save('goals', { ...v, year: Number(v.year) })} />}
      {entry && <EntryForm entry={entry} onClose={() => setEntry(null)} />}
    </Page>
  );
}
