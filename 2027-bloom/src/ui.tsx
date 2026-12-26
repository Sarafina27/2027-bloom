import React, { useEffect, useRef, useState } from 'react';
import { X, Check, Trash2 } from 'lucide-react';
import { canUpload, uploadImage, useStore } from './store';

export const go = (to: string) => { location.hash = to; window.scrollTo(0, 0); };

export const Card = ({ title, action, children, className = '' }: { title?: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode; className?: string }) => (
  <section className={`card ${className}`}>
    {(title || action) && <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-serif text-2xl">{title}</h2>{action}</header>}
    {children}
  </section>
);

export const Page = ({ title, intro, action, children }: { title: string; intro?: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <div className="page">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-serif text-4xl sm:text-5xl text-heading">{title}</h1>{intro && <p className="mt-1 max-w-xl text-brown/70">{intro}</p>}</div>
      {action}
    </header>
    {children}
  </div>
);

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-2xl border border-dashed border-mauve/50 px-4 py-6 text-center text-brown/70">{children}</p>
);

export const Bar = ({ value, color = '#A8606F', label }: { value: number; color?: string; label?: string }) => (
  <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'} className="h-2 overflow-hidden rounded-full bg-mauve/15">
    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
  </div>
);

export const Ring = ({ value, size = 112, label }: { value: number; size?: number; label: string }) => (
  <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${value}%`}>
    <svg viewBox="0 0 100 100" className="-rotate-90">
      <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="7" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="#C6A66B" strokeWidth="7" strokeLinecap="round" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - value / 100)} className="transition-all duration-1000" />
    </svg>
    <span className="absolute inset-0 grid place-items-center font-serif text-3xl tabular-nums">{value}%</span>
  </div>
);

export const Tick = ({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) => (
  <button type="button" onClick={onClick} aria-pressed={on} aria-label={label}
    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${on ? 'pop border-olive bg-olive text-onshell' : 'border-mauve bg-ivory hover:bg-blush/50'}`}>
    {on && <Check size={14} />}
  </button>
);

// Two-step delete, since browser confirm() dialogs are not available everywhere.
export function Delete({ onConfirm, label = 'Delete' }: { onConfirm: () => void; label?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (armed) { const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); } }, [armed]);
  return armed
    ? <button type="button" className="rounded-full bg-[#8d3f4f] px-3 py-1 text-xs text-white" onClick={(e) => { e.stopPropagation(); onConfirm(); toast('Deleted'); }}>Confirm delete</button>
    : <button type="button" className="icon" aria-label={label} title={label} onClick={(e) => { e.stopPropagation(); setArmed(true); }}><Trash2 size={15} /></button>;
}

let push: (m: string) => void = () => {};
export const toast = (m: string) => push(m);
export function Toasts() {
  const [msg, setMsg] = useState('');
  const t = useRef<number>();
  push = (m) => { setMsg(m); clearTimeout(t.current); t.current = window.setTimeout(() => setMsg(''), 3200); };
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">{msg && <div className="pop rounded-full bg-plum px-5 py-2.5 text-onshell shadow-lg">{msg}</div>}</div>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-plum/60 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`sheet max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-5 text-brown shadow-2xl sm:rounded-3xl sm:p-7 ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <header className="mb-4 flex items-center justify-between gap-3"><h2 className="font-serif text-3xl text-heading">{title}</h2><button className="icon" aria-label="Close" onClick={onClose}><X size={18} /></button></header>
        {children}
      </div>
    </div>
  );
}

export type Field = {
  k: string; label: string; required?: boolean; hint?: string; rows?: number;
  type?: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'checks' | 'image' | 'color';
  options?: (string | [string, string])[];
  show?: (v: any) => boolean;
};
const opt = (o: string | [string, string]) => (Array.isArray(o) ? o : [o, o]);

export function Form({ title, fields, initial, onSave, onClose, submit = 'Save' }: { title: string; fields: Field[]; initial?: any; onSave: (v: any) => void; onClose: () => void; submit?: string }) {
  const [v, setV] = useState<any>({ ...initial });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const { mode } = useStore();
  const change = (k: string, x: any) => setV((p: any) => ({ ...p, [k]: x }));
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const bad: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.show && !f.show(v)) return;
      const x = v[f.k];
      if (f.required && !String(x ?? '').trim()) bad[f.k] = `${f.label} is required.`;
      else if (f.type === 'number' && x && !(Number(x) >= 0)) bad[f.k] = 'Enter a number of zero or more.';
    });
    setErrors(bad);
    if (Object.keys(bad).length) return;
    onSave(v); onClose(); toast('Saved');
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={send} noValidate className="space-y-3">
        {fields.filter((f) => !f.show || f.show(v)).map((f) => {
          const id = 'f-' + f.k, val = v[f.k] ?? '';
          return (
            <div key={f.k}>
              <label htmlFor={id} className="label">{f.label}{f.required && ' *'}</label>
              {f.type === 'textarea' ? <textarea id={id} className="input" rows={f.rows ?? 3} value={val} onChange={(e) => change(f.k, e.target.value)} />
                : f.type === 'select' ? (
                  <select id={id} className="input" value={val} onChange={(e) => change(f.k, e.target.value)}>
                    {!f.required && <option value="">None</option>}
                    {f.required && !val && <option value="">Choose…</option>}
                    {f.options!.map((o) => <option key={opt(o)[0]} value={opt(o)[0]}>{opt(o)[1]}</option>)}
                  </select>
                ) : f.type === 'checks' ? (
                  <div className="flex flex-wrap gap-2">{f.options!.map((o) => {
                    const [key, text] = opt(o), list: string[] = v[f.k] ?? [], on = list.includes(key);
                    return <button type="button" key={key} aria-pressed={on} className={on ? 'chip chip-on' : 'chip'} onClick={() => change(f.k, on ? list.filter((x) => x !== key) : [...list, key])}>{text}</button>;
                  })}</div>
                ) : f.type === 'image' ? (
                  <div className="space-y-2">
                    {val && <img src={val} alt="" className="max-h-40 rounded-xl" />}
                    {canUpload() && <input id={id} type="file" accept="image/*" className="w-full text-sm" onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      setBusy(true);
                      try { const r = await uploadImage(file); setV((p: any) => ({ ...p, [f.k]: r.src, assetId: r.assetId })); setErrors({}); }
                      catch (err: any) { setErrors({ [f.k]: err?.message ?? 'Upload failed. Try a smaller JPG or PNG.' }); }
                      setBusy(false);
                    }} />}
                    {mode === 'local' && <input className="input" aria-label="Image address" placeholder="…or paste an image address (https://)" value={val.startsWith('data:') ? '' : val} onChange={(e) => change(f.k, e.target.value)} />}
                    {busy && <p className="text-sm">Uploading…</p>}
                  </div>
                ) : <input id={id} className="input" type={f.type ?? 'text'} value={val} min={f.type === 'number' ? 0 : undefined} step="any" onChange={(e) => change(f.k, e.target.value)} />}
              {f.hint && <p className="mt-1 text-xs text-brown/60">{f.hint}</p>}
              {errors[f.k] && <p role="alert" className="mt-1 text-sm text-danger">{errors[f.k]}</p>}
            </div>
          );
        })}
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{submit}</button></div>
      </form>
    </Modal>
  );
}

export const Tabs = ({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) => (
  <div className="mb-4 flex flex-wrap gap-2">{tabs.map((t) => <button key={t} aria-pressed={t === value} className={t === value ? 'chip chip-on' : 'chip'} onClick={() => onChange(t)}>{t}</button>)}</div>
);

export const Columns = ({ data, series, format = String, height = 150 }: { data: { label: string; values: number[] }[]; series: { name: string; color: string }[]; format?: (n: number) => string; height?: number }) => {
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  if (!data.some((d) => d.values.some(Boolean))) return <Empty>Nothing recorded for this period yet.</Empty>;
  return (
    <figure>
      <div className="flex items-end gap-1 sm:gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5">
            {d.values.map((x, j) => <div key={j} tabIndex={0} title={`${d.label} · ${series[j].name}: ${format(x)}`} aria-label={`${d.label} ${series[j].name} ${format(x)}`} className="w-full max-w-[18px] rounded-t-md transition-all duration-700" style={{ height: `${(x / max) * 100}%`, minHeight: x ? 3 : 1, background: series[j].color }} />)}
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-brown/60 sm:gap-2">{data.map((d, i) => <span key={i} className="min-w-0 flex-1 overflow-hidden text-center">{d.label}</span>)}</div>
      <figcaption className="mt-2 flex flex-wrap gap-3 text-xs text-brown/70">{series.map((s) => <span key={s.name} className="flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>)}<span className="ml-auto">Tallest bar: {format(max)}</span></figcaption>
    </figure>
  );
};
