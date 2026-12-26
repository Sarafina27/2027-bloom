import React from 'react';
import { all, remove, save } from '../store';
import { activity, addDays, agenda, allHabitRate, average, categories, checkId, fmt, goalProgress, habitsOn, isChecked, parse, pct, range, settings, today, weekStart, year, yearGoals } from '../lib';
import { Bar, Card, Columns, Empty, go, Ring, Tick } from '../ui';
import { Wheel } from './Vision';

const MESSAGES = [
  'I am not just visualising the life I want. I am actively building it.',
  'A small promise kept today counts.',
  'Begin again as often as you need to.',
  'Plan with hope, then take the next step.',
  'Rest is part of the work.',
  'Grow at the pace of real life.',
  'What you tend will bloom.',
];

export default function Home() {
  const t = today(), y = year(), goals = yearGoals();
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const tasks = all('tasks').filter((x) => x.date === t);
  const rank: any = { High: 0, Medium: 1, Low: 2 };
  const priorities = [...tasks].sort((a, b) => Number(!!a.done) - Number(!!b.done) || (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3)).slice(0, 4);
  const week = range(weekStart(t), 7);
  const habits = habitsOn(t);
  const upcoming = range(t, 45).flatMap((d) => agenda(d).filter((a) => ['goal', 'bill', 'date'].includes(a.kind) && !a.done).map((a) => ({ ...a, d }))).slice(0, 5);
  const days = range(addDays(t, -13), 14);
  const stats: [string, string | number, string][] = [
    ['Goals completed', `${goals.filter((g) => g.done).length} of ${goals.length}`, 'goals'],
    ['Active habits', all('habits').length, 'habits'],
    ["Today's tasks", tasks.length ? `${pct(tasks.filter((x) => x.done).length, tasks.length)}%` : 'None yet', 'today'],
    ['Habits this week', `${allHabitRate(week)}%`, 'habits'],
  ];
  return (
    <div className="page space-y-5">
      <header className="relative overflow-hidden rounded-3xl bg-plum p-6 text-onshell sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0 max-w-xl">
            <p className="text-blush">{greet}{settings().name ? `, ${settings().name}` : ''}. {fmt(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <h1 className="mt-1 font-serif text-5xl sm:text-6xl">Your {y} Bloom</h1>
            <p className="mt-3 font-script text-2xl text-champagne">{MESSAGES[Math.floor(parse(t).getTime() / 864e5) % MESSAGES.length]}</p>
          </div>
          <div className="flex items-center gap-3"><Ring value={average(goals)} label={`${y} goal progress`} /><span className="w-24 text-sm text-blush">average progress on {y} goals</span></div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, to]) => (
          <button key={label} onClick={() => go(to)} className="card text-left transition hover:-translate-y-0.5">
            <span className="block text-xs text-brown/60">{label}</span><span className="font-serif text-3xl tabular-nums text-heading">{value}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Today's priorities" action={<button className="link" onClick={() => go('today')}>Open planner</button>}>
          {priorities.length ? <ul className="space-y-2">{priorities.map((x) => (
            <li key={x.id} className="flex items-center gap-3"><Tick on={!!x.done} label={x.title} onClick={() => save('tasks', { id: x.id, done: !x.done })} /><span className={x.done ? 'text-brown/50 line-through' : ''}>{x.title}</span></li>
          ))}</ul> : <Empty>No tasks for today. Add one in the planner.</Empty>}
          {habits.length > 0 && <>
            <h3 className="label mt-4">Habits today</h3>
            <div className="flex flex-wrap gap-2">{habits.map((h) => {
              const on = isChecked(h.id, t);
              return <button key={h.id} aria-pressed={on} className={on ? 'chip chip-on' : 'chip'} onClick={() => (on ? remove('checkins', checkId(h.id, t)) : save('checkins', { id: checkId(h.id, t), habitId: h.id, date: t }))}>{on ? '✓ ' : ''}{h.name}</button>;
            })}</div>
          </>}
        </Card>

        <Card title="Vision wheel" action={<button className="link" onClick={() => go('vision')}>Explore</button>}>
          <Wheel className="mx-auto max-w-[340px]" onSelect={(id) => go(`vision-${id}`)} />
        </Card>
      </div>

      <Card title="The life you're building" action={<button className="link" onClick={() => go('goals')}>All goals</button>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories().map((c) => {
            const g = goals.filter((x) => x.categoryId === c.id && !x.done)[0];
            return (
              <button key={c.id} onClick={() => go(g ? `goal-${g.id}` : `vision-${c.id}`)} className="rounded-2xl border border-mauve/20 p-4 text-left transition hover:bg-blush/25">
                <span className="flex items-center gap-2 text-xs text-brown/60"><i className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name}</span>
                <span className="mt-1 block font-serif text-xl leading-snug">{g ? g.title : c.vision}</span>
                {g && <span className="mt-2 block"><Bar value={goalProgress(g)} color={c.color} /><span className="text-xs">{goalProgress(g)}%</span></span>}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Showing up, last 14 days">
          <Columns series={[{ name: 'Habits, tasks, journal and workouts done', color: '#A8606F' }]} data={days.map((d) => ({ label: fmt(d, { day: 'numeric' }), values: [activity(d)] }))} />
        </Card>
        <Card title="This week" action={<button className="link" onClick={() => go('calendar')}>Calendar</button>}>
          <div className="grid grid-cols-7 gap-1 text-center">
            {week.map((d) => (
              <button key={d} onClick={() => go(`today-${d}`)} className={`rounded-xl py-2 ${d === t ? 'bg-plum text-onshell' : 'hover:bg-blush/40'}`}>
                <span className="block text-[10px]">{fmt(d, { weekday: 'short' })}</span><span className="font-serif text-xl">{parse(d).getDate()}</span>
                <span className="block text-[10px]">{activity(d) ? `${activity(d)} ✓` : ' '}</span>
              </button>
            ))}
          </div>
          <h3 className="label mt-4">Upcoming deadlines</h3>
          {upcoming.length ? <ul className="divide-y divide-mauve/15">{upcoming.map((a, i) => (
            <li key={i}><button onClick={() => go(a.to)} className="flex w-full justify-between gap-3 py-1.5 text-left"><span>{a.label}</span><span className="shrink-0 text-brown/60">{fmt(a.d, { day: 'numeric', month: 'short' })}</span></button></li>
          ))}</ul> : <Empty>Nothing due in the next 45 days.</Empty>}
        </Card>
      </div>
    </div>
  );
}
