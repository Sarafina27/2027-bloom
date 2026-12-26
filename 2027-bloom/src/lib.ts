// Dates and every derived number in the app. Nothing here is stored or hard-coded.
import { all, byId, Item } from './store';

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (m: string, n: number) => { const d = parse(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
export const weekStart = (s: string) => addDays(s, -((parse(s).getDay() + 6) % 7));
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));
export const monthDays = (m: string) => range(m + '-01', new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate());
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => parse(s).toLocaleDateString('en-GB', o);
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const sum = (xs: Item[], k = 'amount') => xs.reduce((t, x) => t + (Number(x[k]) || 0), 0);

export const settings = (): Item => byId('settings', 'me') ?? { id: 'me' };
export const year = () => Number(settings().year) || 2027;
export const money = (n: number) => `${settings().currency || 'K'} ${n.toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;
export const categories = () => [...all('categories')].sort((a, b) => a.order - b.order);
export const catName = (id?: string) => byId('categories', id)?.name ?? 'Uncategorised';

export function goalProgress(g: Item): number {
  if (g.done) return 100;
  const ms = g.milestones ?? [];
  if (ms.length) return pct(ms.filter((m: any) => m.done).length, ms.length);
  if (Number(g.target) > 0) return Math.min(100, pct(Number(g.current) || 0, Number(g.target)));
  return Number(g.progress) || 0;
}
export const yearGoals = (y = year()) => all('goals').filter((g) => !g.archived && Number(g.year) === y);
export const average = (goals: Item[]) => (goals.length ? Math.round(goals.reduce((t, g) => t + goalProgress(g), 0) / goals.length) : 0);

export const checkId = (habitId: string, date: string) => `${habitId}_${date}`;
export const isChecked = (habitId: string, date: string) => !!byId('checkins', checkId(habitId, date));
export const scheduled = (h: Item, date: string) =>
  date >= h.start && (h.freq !== 'days' || (h.days ?? []).includes(String(parse(date).getDay())));
export const habitsOn = (date: string) => all('habits').filter((h) => scheduled(h, date));
const doneDates = (h: Item) => new Set(all('checkins').filter((c) => c.habitId === h.id).map((c) => c.date!));

// Daily and fixed-day habits count scheduled days; "times a week" habits count weeks.
export function streaks(h: Item): { current: number; longest: number; unit: string } {
  const done = doneDates(h);
  if (!done.size) return { current: 0, longest: 0, unit: h.freq === 'weekly' ? 'weeks' : 'days' };
  const first = [...done].sort()[0];
  const now = today();
  let run = 0, longest = 0;
  if (h.freq === 'weekly') {
    for (let w = weekStart(first); w <= now; w = addDays(w, 7)) {
      const hit = range(w, 7).filter((d) => done.has(d)).length >= (Number(h.times) || 1);
      if (hit) run++; else if (w !== weekStart(now)) run = 0;
      longest = Math.max(longest, run);
    }
    return { current: run, longest, unit: 'weeks' };
  }
  for (let d = first; d <= now; d = addDays(d, 1)) {
    const due = h.freq !== 'days' || (h.days ?? []).includes(String(parse(d).getDay()));
    if (done.has(d)) run++; else if (due && d !== now) run = 0;
    longest = Math.max(longest, run);
  }
  return { current: run, longest, unit: 'days' };
}

// Share of expected check-ins made in a window, never counting days before the habit started.
export function habitRate(h: Item, dates: string[]) {
  const done = doneDates(h);
  const live = dates.filter((d) => d >= h.start && d <= today());
  const due = h.freq === 'weekly' ? Math.round((live.length / 7) * (Number(h.times) || 1)) : live.filter((d) => scheduled(h, d)).length;
  const got = live.filter((d) => done.has(d)).length;
  return { done: got, due: Math.max(due, got) };
}
export function allHabitRate(dates: string[]) {
  const r = all('habits').map((h) => habitRate(h, dates));
  return pct(r.reduce((t, x) => t + x.done, 0), r.reduce((t, x) => t + x.due, 0));
}

export const activity = (d: string) =>
  all('checkins').filter((c) => c.date === d).length +
  all('tasks').filter((t) => t.date === d && t.done).length +
  all('journal').filter((j) => j.date === d).length +
  all('workouts').filter((w) => w.date === d && w.done).length;

export const billDates = (b: Item, m: string): string | null => {
  if (b.repeat === 'once') return b.due?.startsWith(m) ? b.due : null;
  if (!b.due || m < b.due.slice(0, 7)) return null;
  const days = monthDays(m);
  return days[Math.min(Number(b.due.slice(8)), days.length) - 1];
};

export type CalItem = { kind: string; label: string; to: string; done?: boolean };
export function agenda(d: string): CalItem[] {
  const out: CalItem[] = [];
  all('goals').filter((g) => !g.archived).forEach((g) => {
    if (g.due === d) out.push({ kind: 'goal', label: g.title, to: `goal-${g.id}`, done: g.done });
    (g.milestones ?? []).forEach((m: any) => m.due === d && out.push({ kind: 'goal', label: m.title, to: `goal-${g.id}`, done: m.done }));
  });
  all('events').forEach((e) => e.date === d && out.push({ kind: 'date', label: (e.time ? e.time + ' ' : '') + e.title, to: 'calendar' }));
  all('tasks').forEach((t) => t.date === d && out.push({ kind: 'task', label: (t.time ? t.time + ' ' : '') + t.title, to: `today-${d}`, done: t.done }));
  all('bills').forEach((b) => billDates(b, d.slice(0, 7)) === d && out.push({ kind: 'bill', label: `${b.name} ${money(Number(b.amount))}`, to: 'finances', done: (b.paid ?? []).includes(d.slice(0, 7)) }));
  all('workouts').forEach((w) => w.date === d && out.push({ kind: 'workout', label: w.title, to: 'wellness', done: w.done }));
  all('journal').forEach((j) => j.date === d && out.push({ kind: 'journal', label: j.title || j.type, to: 'journal', done: true }));
  habitsOn(d).forEach((h) => out.push({ kind: 'habit', label: h.name, to: 'habits', done: isChecked(h.id, d) }));
  return out;
}
