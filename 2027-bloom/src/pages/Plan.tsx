// Goals, habits, daily planner and calendar.
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import { all, byId, Item, remove, save, uid } from '../store';
import { addDays, addMonths, agenda, average, catName, categories, checkId, fmt, goalProgress, habitRate, habitsOn, isChecked, monthDays, parse, pct, range, scheduled, streaks, today, weekStart, year, yearGoals } from '../lib';
import { Bar, Card, Delete, Empty, Form, go, Page, Ring, Tabs, Tick, toast } from '../ui';
import { goalFields, habitFields, taskFields } from '../forms';

const toggle = (h: Item, date: string) => {
  if (date > today()) return toast('That day has not arrived yet.');
  const id = checkId(h.id, date);
  if (byId('checkins', id)) remove('checkins', id);
  else { save('checkins', { id, habitId: h.id, date }); toast(`${h.name} done`); }
};
const newGoal = () => ({ year: year(), start: today(), priority: 'Medium' });
const newHabit = (x = {}) => ({ freq: 'daily', start: today(), ...x });

export function GoalsPage() {
  const [tab, setTab] = useState('Active');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [edit, setEdit] = useState<any>(null);
  const goals = all('goals').filter((g) => Number(g.year) === year() && (!cat || g.categoryId === cat) && `${g.title} ${g.description}`.toLowerCase().includes(q.toLowerCase()));
  const filtered = goals.filter((g) =>
    tab === 'Archived' ? g.archived : !g.archived && (tab === 'Completed' ? g.done : tab === 'Upcoming' ? !g.done && (g.start > today() || (g.due && g.due >= today() && g.due <= addDays(today(), 60))) : tab === 'Active' ? !g.done : true))
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const groups = tab === 'By category' ? categories().map((c) => [c.name, filtered.filter((g) => g.categoryId === c.id)] as const).concat([['Uncategorised', filtered.filter((g) => !byId('categories', g.categoryId))]]).filter(([, l]) => l.length) : [['', filtered] as const];
  return (
    <Page title="Goals" intro={`What ${year()} is for. Upcoming means starting later or due within 60 days.`} action={<button className="btn" onClick={() => setEdit(newGoal())}><Plus size={16} />New goal</button>}>
      <Tabs tabs={['Active', 'Upcoming', 'Completed', 'By category', 'Archived']} value={tab} onChange={setTab} />
      <div className="mb-4 flex flex-wrap gap-2">
        <input aria-label="Search goals" className="input !w-56" placeholder="Search goals" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by category" className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      {!filtered.length && <Empty>No goals match this view.</Empty>}
      {groups.map(([name, list]) => <div key={name} className="mb-5">{name && <h2 className="mb-2 font-serif text-2xl">{name}</h2>}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map((g) => (
          <button key={g.id} onClick={() => go(`goal-${g.id}`)} className="card text-left transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex justify-between gap-2 text-xs text-brown/60"><span>{catName(g.categoryId)}</span><span>{g.priority} priority</span></span>
            <span className="mt-1 block font-serif text-2xl leading-tight">{g.title}</span>
            <span className="mb-2 block text-sm text-brown/70">{g.done ? 'Completed' : g.due ? `Due ${fmt(g.due)}` : 'No target date'}</span>
            <Bar value={goalProgress(g)} color={byId('categories', g.categoryId)?.color} /><span className="text-sm">{goalProgress(g)}%</span>
          </button>
        ))}</div></div>)}
      {edit && <Form title="New goal" fields={goalFields()} initial={edit} onClose={() => setEdit(null)} onSave={(v) => go(`goal-${save('goals', { ...v, year: Number(v.year) }).id}`)} />}
    </Page>
  );
}

export function GoalPage({ id }: { id: string }) {
  const g = byId('goals', id);
  const [edit, setEdit] = useState(false);
  const [habit, setHabit] = useState<any>(null);
  const [step, setStep] = useState('');
  const [due, setDue] = useState('');
  if (!g) return <Page title="Goal not found"><button className="btn" onClick={() => go('goals')}>Back to goals</button></Page>;
  const ms: any[] = g.milestones ?? [];
  const setMs = (m: any[]) => save('goals', { id, milestones: m });
  const habits = all('habits').filter((h) => h.goalId === id);
  const value = goalProgress(g);
  return (
    <Page title={g.title} intro={`${catName(g.categoryId)} · ${g.priority || 'No'} priority · ${g.archived ? 'Archived' : g.done ? 'Completed' : 'In progress'}`}
      action={<span className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost" onClick={() => go('goals')}>All goals</button>
        <button className="btn-ghost" onClick={() => setEdit(true)}>Edit</button>
        <button className="btn-ghost" onClick={() => { save('goals', { id, archived: !g.archived }); toast(g.archived ? 'Restored' : 'Archived'); }}>{g.archived ? 'Restore' : 'Archive'}</button>
        <button className="btn" onClick={() => { save('goals', { id, done: !g.done, doneOn: g.done ? undefined : today() }); toast(g.done ? 'Reopened' : 'Goal completed. Well done.'); }}>{g.done ? 'Reopen' : 'Mark complete'}</button>
        <Delete onConfirm={() => { habits.forEach((h) => save('habits', { id: h.id, goalId: undefined })); remove('goals', id); go('goals'); }} />
      </span>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Progress">
          <div className="flex items-center gap-4"><Ring value={value} label="Goal progress" />
            <div><p>Started {fmt(g.start)}</p><p>{g.due ? `Target ${fmt(g.due)}` : 'No target date'}</p>{g.measure && <p>{g.target ? `${g.current || 0} of ${g.target} ` : ''}{g.measure}</p>}</div></div>
          {!ms.length && !g.done && (Number(g.target) > 0
            ? <label className="label mt-4">Update current number<input type="number" min={0} className="input mt-1" value={g.current ?? ''} onChange={(e) => save('goals', { id, current: e.target.value })} /></label>
            : <label className="label mt-4">Update progress<input type="range" min={0} max={100} step={5} className="w-full accent-[#A8606F]" value={g.progress ?? 0} onChange={(e) => save('goals', { id, progress: Number(e.target.value) })} /></label>)}
          {g.description && <p className="mt-3 whitespace-pre-wrap">{g.description}</p>}
        </Card>
        <Card title="Milestones">
          {ms.length ? <ul className="space-y-2">{ms.map((m) => <li key={m.id} className="flex items-center gap-3"><Tick on={m.done} label={m.title} onClick={() => setMs(ms.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))} /><span className={`flex-1 ${m.done ? 'line-through text-brown/50' : ''}`}>{m.title}{m.due && <span className="ml-2 text-xs text-brown/60">{fmt(m.due)}</span>}</span><Delete onConfirm={() => setMs(ms.filter((x) => x.id !== m.id))} /></li>)}</ul> : <Empty>Break this goal into steps.</Empty>}
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!step.trim()) return; setMs([...ms, { id: uid(), title: step.trim(), due, done: false }]); setStep(''); setDue(''); }}>
            <input aria-label="New milestone" className="input min-w-0 flex-1 basis-40" placeholder="New milestone" value={step} onChange={(e) => setStep(e.target.value)} />
            <input aria-label="Milestone date" type="date" className="input !w-auto" value={due} onChange={(e) => setDue(e.target.value)} />
            <button className="btn">Add</button>
          </form>
        </Card>
        <Card title="Related habits" action={<button className="link" onClick={() => setHabit(newHabit({ goalId: id, categoryId: g.categoryId }))}>New habit</button>}>
          {habits.length ? habits.map((h) => <p key={h.id} className="flex items-center gap-3 py-1"><Tick on={isChecked(h.id, today())} label={`${h.name} today`} onClick={() => toggle(h, today())} />{h.name}</p>) : <Empty>Link a habit so daily action moves this goal.</Empty>}
        </Card>
        <Card title="Notes">
          <textarea aria-label="Goal notes" className="input" rows={6} defaultValue={g.notes} key={id} onBlur={(e) => e.target.value !== (g.notes ?? '') && (save('goals', { id, notes: e.target.value }), toast('Notes saved'))} />
        </Card>
      </div>
      {edit && <Form title="Edit goal" fields={goalFields()} initial={g} onClose={() => setEdit(false)} onSave={(v) => save('goals', { ...v, year: Number(v.year) })} />}
      {habit && <Form title="New habit" fields={habitFields()} initial={habit} onClose={() => setHabit(null)} onSave={(v) => save('habits', v)} />}
    </Page>
  );
}

const Stepper = ({ label, onPrev, onNext, onNow }: { label: string; onPrev: () => void; onNext: () => void; onNow: () => void }) => (
  <div className="flex items-center gap-1"><button className="icon" aria-label="Previous" onClick={onPrev}><ChevronLeft size={18} /></button><span className="min-w-[9rem] text-center font-serif text-xl">{label}</span><button className="icon" aria-label="Next" onClick={onNext}><ChevronRight size={18} /></button><button className="link ml-1" onClick={onNow}>Today</button></div>
);

export function HabitsPage() {
  const [edit, setEdit] = useState<any>(null);
  const [week, setWeek] = useState(weekStart(today()));
  const [month, setMonth] = useState(today().slice(0, 7));
  const [focus, setFocus] = useState('');
  const habits = all('habits');
  const days = range(week, 7);
  const last30 = range(addDays(today(), -29), 30);
  const due = habitsOn(today());
  const mdays = monthDays(month);
  return (
    <Page title="Habits" intro="Small actions, repeated. A missed day is information, not a verdict." action={<button className="btn" onClick={() => setEdit(newHabit())}><Plus size={16} />New habit</button>}>
      {!habits.length ? <Empty>No habits yet. Start with one you can keep on a hard day.</Empty> : <div className="space-y-4">
        <Card title="Today">
          {due.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{due.map((h) => <div key={h.id} className="flex items-center gap-3 rounded-2xl border border-mauve/20 p-3"><Tick on={isChecked(h.id, today())} label={h.name} onClick={() => toggle(h, today())} /><span>{h.name}{h.reminder && <span className="ml-2 text-xs text-brown/60">{h.reminder}</span>}</span></div>)}</div> : <Empty>Nothing scheduled today.</Empty>}
        </Card>
        <Card title="Week" action={<Stepper label={fmt(week, { day: 'numeric', month: 'short' })} onPrev={() => setWeek(addDays(week, -7))} onNext={() => setWeek(addDays(week, 7))} onNow={() => setWeek(weekStart(today()))} />}>
          <div className="overflow-x-auto"><table className="w-full min-w-[660px] text-left">
            <thead><tr className="text-xs text-brown/60"><th className="font-normal">Habit</th>{days.map((d) => <th key={d} className="text-center font-normal">{fmt(d, { weekday: 'short' })}<br />{parse(d).getDate()}</th>)}<th className="font-normal">Streak</th><th className="font-normal">Best</th><th className="font-normal">30 days</th><th /></tr></thead>
            <tbody>{habits.map((h) => {
              const s = streaks(h), r = habitRate(h, last30);
              return <tr key={h.id} className="border-t border-mauve/15"><th className="py-2 font-medium">{h.name}</th>
                {days.map((d) => <td key={d} className="text-center">{scheduled(h, d) || isChecked(h.id, d) ? <span className="inline-block align-middle"><Tick on={isChecked(h.id, d)} label={`${h.name} ${d}`} onClick={() => toggle(h, d)} /></span> : <span className="text-brown/30">·</span>}</td>)}
                <td className="tabular-nums">{s.current} {s.unit === 'weeks' ? 'wk' : 'd'}</td><td className="tabular-nums">{s.longest}</td><td className="tabular-nums">{pct(r.done, r.due)}%</td>
                <td className="whitespace-nowrap text-right"><button className="icon" aria-label={`Edit ${h.name}`} onClick={() => setEdit(h)}><Pencil size={15} /></button><Delete onConfirm={() => { all('checkins').filter((c) => c.habitId === h.id).forEach((c) => remove('checkins', c.id)); remove('habits', h.id); }} /></td></tr>;
            })}</tbody>
          </table></div>
        </Card>
        <Card title="Monthly consistency" action={<Stepper label={fmt(month + '-01', { month: 'long', year: 'numeric' })} onPrev={() => setMonth(addMonths(month, -1))} onNext={() => setMonth(addMonths(month, 1))} onNow={() => setMonth(today().slice(0, 7))} />}>
          <select aria-label="Habit to show" className="input mb-3 !w-auto" value={focus} onChange={(e) => setFocus(e.target.value)}><option value="">All habits</option>{habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
          <div className="grid max-w-md grid-cols-7 gap-1">
            {Array.from({ length: (parse(mdays[0]).getDay() + 6) % 7 }, (_, i) => <span key={i} />)}
            {mdays.map((d) => {
              const list = focus ? habits.filter((h) => h.id === focus) : habits;
              const exp = list.filter((h) => scheduled(h, d)).length, got = list.filter((h) => isChecked(h.id, d)).length;
              const share = got ? Math.max(0.25, got / Math.max(exp, got)) : 0;
              return <div key={d} title={`${fmt(d)}: ${got} of ${exp} done`} className={`grid aspect-square place-items-center rounded-lg text-xs ${d === today() ? 'ring-2 ring-champagne' : ''}`} style={{ background: share ? `rgba(119,126,88,${share})` : 'rgba(169,135,167,.12)', color: share > 0.6 ? '#FFFCF7' : undefined }}>{parse(d).getDate()}</div>;
            })}
          </div>
          <p className="mt-2 text-xs text-brown/60">Darker squares mean more of that day's habits were done.</p>
        </Card>
      </div>}
      {edit && <Form title={edit.id ? 'Edit habit' : 'New habit'} fields={habitFields()} initial={edit} onClose={() => setEdit(null)} onSave={(v) => save('habits', v)} />}
    </Page>
  );
}

export function TodayPage({ date }: { date?: string }) {
  const d = date && /^\d{4}-\d\d-\d\d$/.test(date) ? date : today();
  const [edit, setEdit] = useState<any>(null);
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(false);
  const rank: any = { High: 0, Medium: 1, Low: 2 };
  const day = byId('days', d) ?? { id: d, date: d };
  const tasks = all('tasks').filter((t) => t.date === d && (!cat || t.categoryId === cat)).sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3));
  const earlier = all('tasks').filter((t) => !t.done && t.date! < d).sort((a, b) => a.date!.localeCompare(b.date!));
  const every = all('tasks').filter((t) => t.date === d), habits = habitsOn(d);
  const done = every.filter((t) => t.done).length + habits.filter((h) => isChecked(h.id, d)).length;
  const timed = [...tasks.filter((t) => t.time), ...all('events').filter((e) => e.date === d)].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const affirmations = categories().flatMap((c) => String(c.affirmation || '').split('\n').filter(Boolean));
  const row = (t: Item) => <li key={t.id} className="flex items-center gap-3 py-1.5">
    <Tick on={!!t.done} label={t.title} onClick={() => { save('tasks', { id: t.id, done: !t.done }); if (!t.done) toast('Task done'); }} />
    <span className={`min-w-0 flex-1 ${t.done ? 'text-brown/50 line-through' : ''}`}>{t.title}<span className="ml-2 text-xs text-brown/60">{[t.time, t.priority, t.categoryId && catName(t.categoryId), t.date !== d && fmt(t.date!)].filter(Boolean).join(' · ')}</span></span>
    <button className="icon" aria-label="Edit task" onClick={() => setEdit(t)}><Pencil size={14} /></button><Delete onConfirm={() => remove('tasks', t.id)} />
  </li>;
  const text = (k: string, label: string) => <Card title={label}><textarea key={d + k} aria-label={label} className="input ruled" rows={5} defaultValue={day[k]} onBlur={(e) => { if (e.target.value !== (day[k] ?? '')) { save('days', { id: d, date: d, [k]: e.target.value }); toast('Saved'); } }} /></Card>;
  return (
    <Page title={d === today() ? 'Today' : fmt(d, { weekday: 'long' })} intro={fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      action={<div className="flex flex-wrap items-center gap-2"><Stepper label={fmt(d, { day: 'numeric', month: 'short' })} onPrev={() => go(`today-${addDays(d, -1)}`)} onNext={() => go(`today-${addDays(d, 1)}`)} onNow={() => go('today')} /><input type="date" aria-label="Jump to date" className="input !w-auto" value={d} onChange={(e) => e.target.value && go(`today-${e.target.value}`)} /></div>}>
      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-3xl bg-plum p-5 text-onshell">
        <Ring value={pct(done, every.length + habits.length)} size={84} label="Day completion" />
        <div className="min-w-0 flex-1 basis-52"><p className="text-xs text-blush">{done} of {every.length + habits.length} tasks and habits done</p><p className="font-script text-3xl">{affirmations.length ? affirmations[parse(d).getDate() % affirmations.length] : 'Add an affirmation in My vision.'}</p></div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="To-do list" action={<button className="btn" onClick={() => setEdit({ date: d, priority: 'Medium' })}><Plus size={15} />Add task</button>}>
          <select aria-label="Filter tasks by category" className="input mb-2 !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {tasks.some((t) => t.priority === 'High') && <><h3 className="label">Priorities</h3><ul>{tasks.filter((t) => t.priority === 'High').map(row)}</ul></>}
          {tasks.some((t) => t.priority !== 'High') && <><h3 className="label mt-2">Also</h3><ul>{tasks.filter((t) => t.priority !== 'High').map(row)}</ul></>}
          {!tasks.length && <Empty>Nothing planned yet.</Empty>}
          {earlier.length > 0 && <div className="mt-3 border-t border-mauve/20 pt-2"><button className="link" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} {earlier.length} unfinished from earlier</button>{open && <ul>{earlier.map(row)}</ul>}</div>}
        </Card>
        <div className="space-y-4">
          <Card title="Schedule">{timed.length ? <ul>{timed.map((t) => <li key={t.id} className="flex gap-4 border-l-2 border-champagne py-1 pl-3"><b className="w-12 tabular-nums">{t.time || 'All day'}</b><span>{t.title}</span></li>)}</ul> : <Empty>Give a task a time to see it here.</Empty>}</Card>
          <Card title="Habits">{habits.length ? habits.map((h) => <p key={h.id} className="flex items-center gap-3 py-1"><Tick on={isChecked(h.id, d)} label={h.name} onClick={() => toggle(h, d)} />{h.name}</p>) : <Empty>No habits scheduled for this day.</Empty>}</Card>
        </div>
        {text('notes', 'Notes')}
        {text('reflection', 'Daily reflection')}
      </div>
      {edit && <Form title={edit.id ? 'Edit task' : 'New task'} fields={taskFields} initial={edit} onClose={() => setEdit(null)} onSave={(v) => save('tasks', v)} />}
    </Page>
  );
}

const KINDS: Record<string, string> = { goal: '#A8606F', task: '#777E58', habit: '#C6A66B', date: '#C98D9C', bill: '#96705F', workout: '#A5AD91', journal: '#D9AAB8' };

export function CalendarPage() {
  const [view, setView] = useState('Month');
  const [sel, setSel] = useState(today());
  const [edit, setEdit] = useState<any>(null);
  const [kinds, setKinds] = useState<string[]>(['goal', 'task', 'date', 'bill', 'workout', 'journal']);
  const month = sel.slice(0, 7);
  const items = (d: string) => agenda(d).filter((a) => kinds.includes(a.kind));
  const step = (n: number) => setSel(view === 'Month' ? addMonths(month, n) + '-01' : addDays(sel, view === 'Week' ? 7 * n : n));
  const lead = (parse(month + '-01').getDay() + 6) % 7;
  const events = all('events').filter((e) => e.date === sel);
  return (
    <Page title="Calendar" action={<button className="btn" onClick={() => setEdit({ date: sel })}><Plus size={16} />Important date</button>}>
      <div className="flex flex-wrap items-center justify-between gap-2"><Tabs tabs={['Month', 'Week', 'Day']} value={view} onChange={setView} />
        <Stepper label={view === 'Month' ? fmt(month + '-01', { month: 'long', year: 'numeric' }) : fmt(sel)} onPrev={() => step(-1)} onNext={() => step(1)} onNow={() => setSel(today())} /></div>
      <div className="mb-3 flex flex-wrap gap-2">{Object.entries(KINDS).map(([k, color]) => <button key={k} aria-pressed={kinds.includes(k)} className={`chip capitalize ${kinds.includes(k) ? '' : 'opacity-40'}`} onClick={() => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])}><i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: color }} />{k}</button>)}</div>
      {view === 'Month' && <Card><div className="grid grid-cols-7 gap-1">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => <span key={x} className="text-center text-xs text-brown/60">{x}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={i} />)}
        {monthDays(month).map((d) => { const list = items(d); return <button key={d} onClick={() => setSel(d)} aria-label={`${fmt(d)}, ${list.length} items`} aria-pressed={d === sel} className={`flex min-h-[3.5rem] min-w-0 flex-col rounded-xl border p-1 text-left sm:min-h-[6rem] ${d === sel ? 'border-heading bg-blush/40' : 'border-mauve/15 hover:bg-blush/20'}`}>
          <span className={`text-xs ${d === today() ? 'grid h-5 w-5 place-items-center rounded-full bg-plum text-onshell' : ''}`}>{parse(d).getDate()}</span>
          <span className="flex flex-wrap gap-0.5 sm:hidden">{list.slice(0, 6).map((a, i) => <i key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: KINDS[a.kind] }} />)}</span>
          {list.slice(0, 3).map((a, i) => <span key={i} className="hidden truncate border-l-2 pl-1 text-[11px] sm:block" style={{ borderColor: KINDS[a.kind] }}>{a.label}</span>)}
          {list.length > 3 && <span className="hidden text-[11px] sm:block">+{list.length - 3} more</span>}
        </button>; })}
      </div></Card>}
      {view === 'Week' && <div className="grid gap-2 md:grid-cols-7">{range(weekStart(sel), 7).map((d) => <button key={d} onClick={() => setSel(d)} aria-pressed={d === sel} className={`card !p-2 text-left ${d === sel ? '!border-heading' : ''}`}><b className="font-serif text-lg">{fmt(d, { weekday: 'short', day: 'numeric' })}</b>{items(d).map((a, i) => <span key={i} className="mt-1 block border-l-2 pl-1 text-xs" style={{ borderColor: KINDS[a.kind] }}>{a.label}</span>)}</button>)}</div>}
      <Card className="mt-4" title={fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })} action={<button className="link" onClick={() => go(`today-${sel}`)}>Open in planner</button>}>
        {items(sel).length ? <ul>{items(sel).map((a, i) => <li key={i}><button className="flex w-full items-center gap-2 py-1 text-left" onClick={() => go(a.to)}><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: KINDS[a.kind] }} /><span className={a.done ? 'text-brown/50 line-through' : ''}>{a.label}</span><span className="ml-auto text-xs capitalize text-brown/50">{a.kind}</span></button></li>)}</ul> : <Empty>A clear day.</Empty>}
        {events.length > 0 && <div className="mt-3 border-t border-mauve/20 pt-2"><h3 className="label">Manage important dates</h3>{events.map((e) => <p key={e.id} className="flex items-center gap-2"><span className="flex-1">{e.title}</span><button className="icon" aria-label="Edit date" onClick={() => setEdit(e)}><Pencil size={14} /></button><Delete onConfirm={() => remove('events', e.id)} /></p>)}</div>}
      </Card>
      {edit && <Form title="Important date" initial={edit} onClose={() => setEdit(null)} onSave={(v) => { save('events', v); setSel(v.date); }} fields={[{ k: 'title', label: 'What is it?', required: true }, { k: 'date', label: 'Date', type: 'date', required: true }, { k: 'time', label: 'Time', type: 'time' }]} />}
    </Page>
  );
}
