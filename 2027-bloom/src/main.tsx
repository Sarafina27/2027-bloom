import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, CalendarDays, CheckSquare, Cross, Flower2, HeartPulse, Home as HomeIcon, Image, Menu, PieChart, Settings, Sun, Target, Wallet, X } from 'lucide-react';
import './index.css';
import { init, useStore } from './store';
import { isChecked, habitsOn, settings, today } from './lib';
import { go, toast, Toasts } from './ui';
import { ThemeSwitch } from './theme';
import { InstallButton, Rights } from './extras';
import Home from './pages/Home';
import { BoardPage, VisionPage } from './pages/Vision';
import { CalendarPage, GoalPage, GoalsPage, HabitsPage, TodayPage } from './pages/Plan';
import { FaithPage, JournalPage, WellnessPage } from './pages/Inner';
import MoneyPage from './pages/Money';
import { ReflectionsPage, SettingsPage, Welcome } from './pages/More';

// "preferences" because claude.ai reserves the #settings address.
const NAV = [
  ['home', 'Home', HomeIcon], ['vision', 'My Vision', Flower2], ['board', 'Vision Board', Image], ['goals', 'Goals', Target], ['today', 'Today', Sun],
  ['habits', 'Habits', CheckSquare], ['journal', 'Journal', BookOpen], ['faith', 'Faith', Cross], ['wellness', 'Wellness', HeartPulse],
  ['finances', 'Finances', Wallet], ['calendar', 'Calendar', CalendarDays], ['reflections', 'Reflections', PieChart], ['preferences', 'Settings', Settings],
] as const;

function App() {
  const state = useStore();
  const [hash, setHash] = useState(location.hash.slice(1));
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const f = () => { setHash(location.hash.slice(1)); setMenu(false); };
    window.addEventListener('hashchange', f);
    const reminded = new Set<string>();
    const timer = setInterval(() => {
      const now = new Date().toTimeString().slice(0, 5), d = today();
      habitsOn(d).forEach((h) => {
        if (h.reminder === now && !isChecked(h.id, d) && !reminded.has(h.id + d)) { reminded.add(h.id + d); toast(`A gentle reminder: ${h.name}`); }
      });
    }, 20000);
    return () => { window.removeEventListener('hashchange', f); clearInterval(timer); };
  }, []);

  const theme = settings().theme;
  useEffect(() => { if (theme) document.documentElement.dataset.theme = theme; }, [theme]);

  if (state.status !== 'ready') return (
    <div className="grid h-full place-items-center bg-plum p-6 text-center text-onshell">
      <div><p className="font-serif text-4xl">2027 Bloom</p><p className="mt-2 text-blush" role="status">{state.status === 'loading' ? 'Opening your space…' : state.status === 'signedout' ? 'Sign in to Claude to open your private space.' : state.error}</p></div>
    </div>
  );
  if (!settings().onboarded) return <><Welcome /><Toasts /></>;

  const i = hash.indexOf('-'), route = i < 0 ? hash || 'home' : hash.slice(0, i), arg = i < 0 ? undefined : hash.slice(i + 1);
  const page = route === 'vision' ? <VisionPage id={arg} /> : route === 'board' ? <BoardPage /> : route === 'goals' ? <GoalsPage /> : route === 'goal' ? <GoalPage id={arg!} key={arg} />
    : route === 'today' ? <TodayPage date={arg} /> : route === 'habits' ? <HabitsPage /> : route === 'journal' ? <JournalPage /> : route === 'faith' ? <FaithPage />
    : route === 'wellness' ? <WellnessPage /> : route === 'finances' ? <MoneyPage /> : route === 'calendar' ? <CalendarPage /> : route === 'reflections' ? <ReflectionsPage />
    : route === 'preferences' ? <SettingsPage /> : <Home />;
  const current = route === 'goal' ? 'goals' : route;
  const link = ([to, label, Icon]: (typeof NAV)[number], compact = false) => (
    <button key={to} onClick={() => { setMenu(false); go(to); }} aria-current={current === to ? 'page' : undefined}
      className={compact ? `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${current === to ? 'text-champagne' : 'text-blush'}`
        : `flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${current === to ? 'bg-blush text-plum' : 'text-onshell/80 hover:bg-white/10'}`}>
      <Icon size={compact ? 20 : 17} strokeWidth={1.6} />{label}
    </button>
  );
  return (
    <div className="min-h-full lg:flex">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 overflow-y-auto bg-plum p-4 lg:block">
        <p className="mb-5 px-3 font-serif text-3xl text-onshell">{settings().year} <span className="italic text-champagne">Bloom</span></p>
        <nav aria-label="Main">{NAV.map((n) => link(n))}</nav>
        <ThemeSwitch />
        <InstallButton />
        <Rights className="mt-4 px-3 text-onshell/60" />
      </aside>
      <main className="min-w-0 flex-1 pb-24 lg:pb-10">
        {state.error && <p role="alert" className="bg-[#8d3f4f] px-4 py-2 text-white">{state.error}</p>}
        {page}
        <p aria-live="polite" className="px-4 text-right text-xs text-brown/50">{state.saving ? 'Saving…' : 'All changes saved'}</p>
        <Rights className="px-4 pt-3 text-center text-brown/50" />
      </main>
      <nav aria-label="Main" className="bottom fixed inset-x-0 bottom-0 z-30 flex bg-plum lg:hidden">
        {[NAV[0], NAV[4], NAV[2], NAV[5]].map((n) => link(n, true))}
        <button className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-blush" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}More</button>
      </nav>
      {menu && <div className="fixed inset-0 z-20 overflow-y-auto bg-plum p-4 pb-24 lg:hidden"><div className="grid grid-cols-2 gap-1">{NAV.map((n) => link(n))}</div><ThemeSwitch /><InstallButton /><Rights className="mt-4 text-center text-onshell/60" /></div>}
      <Toasts />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
init();
// The web/phone version works offline; inside claude.ai there is nothing to register.
if (!(window as any).claude && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
