// Reflections, settings and onboarding.
import React, { useState } from 'react';
import { all, byId, eraseAll, exportData, importData, save, useStore } from '../store';
import { addMonths, allHabitRate, average, catName, categories, fmt, goalProgress, monthDays, money, pct, range, settings, sum, today, weekStart, addDays, year, yearGoals } from '../lib';
import { Bar, Card, Columns, Delete, Empty, Form, go, Page, Tabs, toast } from '../ui';
import { journalFields } from '../forms';
import { seed } from '../seed';
import { Rights } from '../extras';

function stats(dates: string[]) {
  const set = new Set(dates);
  const inside = (c: Parameters<typeof all>[0]) => all(c).filter((x) => x.date && set.has(x.date));
  const tasks = inside('tasks'), cash = inside('money');
  return {
    'Goals completed': all('goals').filter((g) => g.done && set.has(g.doneOn)).length,
    'Habit consistency': allHabitRate(dates) + '%',
    'Tasks completed': `${tasks.filter((t) => t.done).length} of ${tasks.length}`,
    'Journal days': new Set(inside('journal').map((j) => j.date)).size,
    'Money left over': money(sum(cash.filter((x) => x.type === 'income')) - sum(cash.filter((x) => x.type === 'expense'))),
    'Workouts done': inside('workouts').filter((w) => w.done).length,
    'Spiritual routine steps': inside('days').reduce((n, d) => n + (d.routine?.length ?? 0), 0),
  };
}

export function ReflectionsPage() {
  const [tab, setTab] = useState('Week');
  const [entry, setEntry] = useState<any>(null);
  const t = today(), y = year();
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
  const dates = tab === 'Week' ? range(weekStart(t), 7) : tab === 'Month' ? monthDays(t.slice(0, 7)) : months.flatMap(monthDays);
  const periods = tab === 'Year' ? months.map((m) => ({ label: fmt(m + '-01', { month: 'narrow' }), days: monthDays(m) }))
    : tab === 'Month' ? Array.from({ length: 6 }, (_, i) => addMonths(t.slice(0, 7), i - 5)).map((m) => ({ label: fmt(m + '-01', { month: 'short' }), days: monthDays(m) }))
    : Array.from({ length: 8 }, (_, i) => addDays(weekStart(t), 7 * (i - 7))).map((w) => ({ label: fmt(w, { day: 'numeric', month: 'short' }), days: range(w, 7) }));
  const review = byId('reviews', 'year-' + y) ?? { id: 'year-' + y };
  const count = (days: string[]) => { const s = new Set(days); return [all('checkins').filter((c) => s.has(c.date!)).length, all('tasks').filter((x) => x.done && s.has(x.date!)).length]; };
  return (
    <Page title="Reflections" intro="Feedback to help you adjust. These numbers say nothing about your worth.">
      <Tabs tabs={['Week', 'Month', 'Year', 'Year-end review']} value={tab} onChange={setTab} />
      {tab !== 'Year-end review' ? <div className="space-y-4">
        <p className="text-sm text-brown/70">{fmt(dates[0])} to {fmt(dates[dates.length - 1])}</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Object.entries(stats(dates)).map(([k, v]) => <div key={k} className="card"><span className="block text-xs text-brown/60">{k}</span><span className="font-serif text-2xl tabular-nums text-heading">{v}</span></div>)}</div>
        <Card title="Over time"><Columns series={[{ name: 'Habit check-ins', color: '#A8606F' }, { name: 'Tasks done', color: '#777E58' }]} data={periods.map((p) => ({ label: p.label, values: count(p.days) }))} /></Card>
        <Card title="Pause and reflect">{['What felt good to keep up?', 'What got in the way, and what would make it easier?', 'What deserves less of my time?'].map((p) => <button key={p} className="mb-2 block text-left font-script text-2xl text-accent hover:underline" onClick={() => setEntry({ type: tab === 'Month' ? 'Monthly' : 'Weekly', date: t, body: p + '\n\n' })}>{p}</button>)}</Card>
      </div> : <div className="space-y-4">
        <Card title={`What I envisioned and where ${y} landed`}>
          <p className="mb-3">Average goal progress: {average(yearGoals())}%</p>
          {[...categories(), ...(yearGoals().some((g) => !byId('categories', g.categoryId)) ? [{ id: '', name: 'Uncategorised', vision: '', color: '#A8606F' } as any] : [])].map((c) => { const goals = yearGoals().filter((g) => c.id ? g.categoryId === c.id : !byId('categories', g.categoryId)); return <div key={c.id} className="grid gap-2 border-t border-mauve/20 py-3 md:grid-cols-2">
            <div><b className="font-serif text-xl">{c.name}</b><p className="italic">{c.vision}</p></div>
            <div>{goals.length ? goals.map((g) => <button key={g.id} className="mb-2 block w-full text-left" onClick={() => go(`goal-${g.id}`)}><span className="flex justify-between gap-2"><span>{g.title}</span><span>{g.done ? 'Done' : goalProgress(g) + '%'}</span></span><Bar value={goalProgress(g)} color={c.color} /></button>) : <p className="text-brown/60">No goals were set for this area.</p>}</div>
          </div>; })}
        </Card>
        <Card title="My year in words">{([['proud', 'What am I proudest of?'], ['surprised', 'What surprised me?'], ['grace', 'Where did I receive grace?'], ['next', 'What do I want to carry into next year?']] as const).map(([k, l]) => <label key={k} className="mb-3 block"><span className="label">{l}</span><textarea key={y + k} className="input" rows={3} defaultValue={review[k]} onBlur={(e) => { if (e.target.value !== (review[k] ?? '')) { save('reviews', { id: review.id, [k]: e.target.value }); toast('Saved'); } }} /></label>)}</Card>
      </div>}
      {entry && <Form title="Reflection" fields={journalFields} initial={entry} onClose={() => setEntry(null)} onSave={(v) => save('journal', v)} />}
    </Page>
  );
}

export function SettingsPage() {
  const s = settings();
  const { mode } = useStore();
  const [name, setName] = useState(s.name ?? '');
  const [currency, setCurrency] = useState(s.currency ?? 'K');
  const [y, setY] = useState(String(year()));
  const [backup, setBackup] = useState('');
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(y);
    if (!(n >= 2000 && n <= 2100)) return toast('Choose a year between 2000 and 2100.');
    save('settings', { id: 'me', name: name.trim(), currency: currency.trim() || 'K', year: n });
    if (!all('boards').some((b) => b.year === n)) save('boards', { id: `board-${n}`, name: `My ${n} vision`, year: n });
    toast('Preferences saved');
  };
  const download = async () => {
    const data = exportData();
    const d = await (window as any).claude?.use?.('downloads');
    try {
      if (d) await d.save({ filename: `bloom-backup-${today()}.json`, data });
      else if (mode === 'local') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = `bloom-backup-${today()}.json`; a.click(); }
      else setBackup(data);
    } catch { setBackup(data); }
  };
  return (
    <Page title="Settings">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Preferences"><form onSubmit={apply} className="space-y-3">
          <label className="block"><span className="label">Your name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="label">Currency symbol</span><input className="input" value={currency} onChange={(e) => setCurrency(e.target.value)} /></label>
          <label className="block"><span className="label">Planning year</span><input type="number" className="input" value={y} onChange={(e) => setY(e.target.value)} /><span className="text-xs text-brown/60">Choosing a new year creates its vision board. Earlier years are kept.</span></label>
          <button className="btn">Save preferences</button></form>
          <p className="mt-3 text-sm">Change life categories, colours and their order in <button className="link" onClick={() => go('vision')}>My vision</button>.</p>
        </Card>
        <Card title="Your data">
          <p className="mb-3 text-sm">{mode === 'hosted' ? 'Records are saved privately under your Claude account. Uploaded photos are stored with this app, so anyone you make an editor of it could access them.' : 'Records are saved only in this browser on this device. There is no sign-in, so anyone using this browser can see them.'}</p>
          <button className="btn" onClick={download}>Back up records</button>
          <p className="mt-1 text-xs text-brown/60">The backup holds your records. Uploaded photo files are not included in a hosted backup.</p>
          {backup && <label className="mt-2 block"><span className="label">Copy this text and keep it safe</span><textarea readOnly className="input" rows={4} value={backup} onFocus={(e) => e.target.select()} /></label>}
          <label className="mt-4 block"><span className="label">Restore from a backup file</span><input type="file" accept=".json,application/json" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { importData(await f.text()); toast('Backup restored'); } catch (err: any) { toast(err.message ?? 'Could not read that file.'); } e.target.value = ''; }} /></label>
          <div className="mt-5 flex items-center gap-2 border-t border-mauve/20 pt-3"><span>Erase everything</span><Delete label="Erase all data" onConfirm={() => { eraseAll(); go('home'); }} /></div>
        </Card>
      </div>
    </Page>
  );
}

export function Welcome() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [y, setY] = useState('2027');
  const [examples, setExamples] = useState(true);
  const [error, setError] = useState('');
  return (
    <div className="grid min-h-full place-items-center bg-plum p-4">
      <form className="sheet w-full max-w-lg rounded-3xl bg-ivory p-7" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError('Tell me what to call you.');
        if (!(Number(y) >= 2000 && Number(y) <= 2100)) return setError('Choose a year between 2000 and 2100.');
        if (step === 0) { setError(''); return setStep(1); }
        seed(name.trim(), examples, Number(y));
        go('home');
      }}>
        <h1 className="font-serif text-5xl text-heading">{y} Bloom</h1>
        {step === 0 ? <>
          <p className="mb-4 mt-2 font-script text-2xl text-accent">I am not just visualising the life I want. I am actively building it.</p>
          <label className="mb-3 block"><span className="label">What should I call you?</span><input autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="label">Planning year</span><input type="number" className="input" value={y} onChange={(e) => setY(e.target.value)} /></label>
        </> : <>
          <p className="my-3">You get eight life categories and a vision board, all editable. How would you like to begin?</p>
          {[[true, 'Start with examples', 'Sample goals, habits, tasks and word pins to edit or delete. None come with invented progress.'], [false, 'Start blank', 'Add your own goals and images from the beginning.']].map(([v, title, text]) => <button type="button" key={String(title)} aria-pressed={examples === v} onClick={() => setExamples(v as boolean)} className={`mb-2 block w-full rounded-2xl border p-4 text-left ${examples === v ? 'border-heading bg-blush/40' : 'border-mauve/30'}`}><b>{title}</b><span className="block text-sm text-brown/70">{text}</span></button>)}
        </>}
        {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">{step === 1 && <button type="button" className="btn-ghost" onClick={() => setStep(0)}>Back</button>}<button className="btn">{step ? 'Begin' : 'Continue'}</button></div>
        <Rights className="mt-5 text-center text-brown/60" />
      </form>
    </div>
  );
}
