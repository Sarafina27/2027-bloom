import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pencil, Plus, Star } from 'lucide-react';
import { all, byId, deleteImage, Item, remove, save, uid } from '../store';
import { average, categories, fmt, goalProgress, year, yearGoals } from '../lib';
import { Bar, Card, Delete, Empty, Field, Form, go, Modal, Page, Ring, Tabs } from '../ui';
import { catField } from '../forms';

const point = (r: number, a: number) => [200 + r * Math.cos(a), 200 + r * Math.sin(a)];
function wrap(s: string) {
  const lines: string[] = [''];
  s.split(' ').forEach((w) => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length > 12) lines.push(w); else lines[lines.length - 1] = last ? `${last} ${w}` : w; });
  return lines;
}

export function Wheel({ selected, onSelect, className = '' }: { selected?: string; onSelect: (id: string) => void; className?: string }) {
  const cats = categories(), n = cats.length;
  if (!n) return <Empty>Add a life category to build your wheel.</Empty>;
  const step = (2 * Math.PI) / n;
  return (
    <svg viewBox="0 0 400 400" className={`w-full ${className}`} role="group" aria-label="Vision wheel">
      {cats.map((c, i) => {
        const a0 = -Math.PI / 2 + i * step, a1 = a0 + Math.max(step, 0) - (n === 1 ? 0.001 : 0), mid = a0 + step / 2;
        const big = a1 - a0 > Math.PI ? 1 : 0, on = selected === c.id;
        const d = `M${point(196, a0)} A196 196 0 ${big} 1 ${point(196, a1)} L${point(72, a1)} A72 72 0 ${big} 0 ${point(72, a0)}Z`;
        const [x, y] = point(135, mid), lines = wrap(c.name);
        return (
          <g key={c.id} role="button" tabIndex={0} aria-pressed={on} aria-label={c.name} className="petal" onClick={() => onSelect(c.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(c.id))}>
            <path d={d} fill={c.color} fillOpacity={on ? 0.9 : 0.34} stroke="rgb(var(--ivory))" strokeWidth="3" />
            <text x={x} y={y - (lines.length - 1) * 8} textAnchor="middle" dominantBaseline="middle" fontSize={n > 9 ? 11 : 13.5} fill={on ? '#2A0A12' : 'rgb(var(--brown))'} fontWeight={on ? 700 : 500}>
              {lines.map((l, j) => <tspan key={j} x={x} dy={j ? 16 : 0}>{l}</tspan>)}
            </text>
          </g>
        );
      })}
      <circle cx="200" cy="200" r="66" fill="rgb(var(--plum))" />
      <circle cx="200" cy="200" r="58" fill="none" stroke="#C6A66B" />
      <text x="200" y="203" textAnchor="middle" dominantBaseline="middle" fill="#F7F1E9" fontSize="25" letterSpacing="4" className="font-serif">BLOOM</text>
    </svg>
  );
}

const catFields: Field[] = [
  { k: 'name', label: 'Name', required: true },
  { k: 'color', label: 'Colour', type: 'color', required: true },
  { k: 'description', label: 'Description', type: 'textarea' },
  { k: 'vision', label: 'Vision statement', type: 'textarea' },
  { k: 'affirmation', label: 'Affirmations', type: 'textarea', hint: 'One per line.' },
];

export function VisionPage({ id }: { id?: string }) {
  const cats = categories();
  const c = byId('categories', id) ?? cats[0];
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const goals = c ? yearGoals().filter((g) => g.categoryId === c.id) : [];
  const habits = all('habits').filter((h) => h.categoryId === c?.id);
  const pins = all('pins').filter((p) => p.categoryId === c?.id);
  const entries = all('journal').filter((j) => j.categoryId === c?.id).sort((a, b) => b.date!.localeCompare(a.date!)).slice(0, 4);
  const milestones = goals.flatMap((g) => (g.milestones ?? []).map((m: any) => ({ ...m, goal: g })));
  const move = (d: number) => {
    const i = cats.findIndex((x) => x.id === c.id), other = cats[i + d];
    if (other) { save('categories', { id: c.id, order: other.order }); save('categories', { id: other.id, order: c.order }); }
  };
  return (
    <Page title="My vision" intro="Choose a part of the wheel to see what you are building there."
      action={<button className="btn" onClick={() => setEdit({ color: '#C98D9C', order: Date.now() })}><Plus size={16} />New category</button>}>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div className="lg:sticky lg:top-4"><Wheel selected={c?.id} onSelect={(x) => go(`vision-${x}`)} className="mx-auto max-w-[420px]" /></div>
        {c && <div className="space-y-4" key={c.id}>
          <Card title={c.name} className="rise" action={<span className="flex items-center">
            <button className="icon" aria-label="Move earlier on wheel" onClick={() => move(-1)}><ArrowUp size={15} /></button>
            <button className="icon" aria-label="Move later on wheel" onClick={() => move(1)}><ArrowDown size={15} /></button>
            <button className="icon" aria-label="Edit category" onClick={() => setEdit(c)}><Pencil size={15} /></button>
            <Delete label="Delete category" onConfirm={() => { remove('categories', c.id); go('vision'); }} />
          </span>}>
            <div className="flex flex-wrap items-center gap-4">
              <Ring value={average(goals)} size={88} label={`${c.name} progress`} />
              <div className="min-w-0 flex-1 basis-52"><p className="text-brown/70">{c.description}</p><p className="mt-1 font-serif text-2xl italic">{c.vision || 'Write a vision statement for this area.'}</p></div>
            </div>
            {String(c.affirmation || '').split('\n').filter(Boolean).map((a, i) => <p key={i} className="mt-2 font-script text-2xl text-accent">{a}</p>)}
          </Card>
          <Card title="Images" action={<button className="link" onClick={() => go('board')}>Vision board</button>}>
            {pins.length ? <div className="flex flex-wrap gap-2">{pins.map((p) => p.src
              ? <img key={p.id} src={p.src} alt={p.caption || ''} className="h-28 w-28 rounded-xl object-cover" />
              : <div key={p.id} className="grid h-28 w-28 place-items-center overflow-hidden rounded-xl p-2 text-center font-serif leading-tight" style={{ background: c.color + '55' }}>{p.caption || p.statement}</div>)}</div>
              : <Empty>No pins in this category yet.</Empty>}
          </Card>
          <Card title="Goals and milestones">
            {goals.length ? <ul className="space-y-3">{goals.map((g) => <li key={g.id}><button className="w-full text-left" onClick={() => go(`goal-${g.id}`)}><span className="flex justify-between gap-2"><span>{g.title}</span><span>{goalProgress(g)}%</span></span><Bar value={goalProgress(g)} color={c.color} /></button></li>)}</ul> : <Empty>No {year()} goals here yet.</Empty>}
            {milestones.length > 0 && <ul className="mt-4 text-sm">{milestones.map((m: any) => <li key={m.goal.id + m.id} className={m.done ? 'text-brown/50 line-through' : ''}>◇ {m.title}</li>)}</ul>}
          </Card>
          <Card title="Related habits" action={<button className="link" onClick={() => go('habits')}>Habit tracker</button>}>
            {habits.length ? <div className="flex flex-wrap gap-2">{habits.map((h) => <span key={h.id} className="chip">{h.name}</span>)}</div> : <Empty>No habits linked to this category.</Empty>}
          </Card>
          <Card title="Journal entries" action={<button className="link" onClick={() => go('journal')}>Journal</button>}>
            {entries.length ? entries.map((j) => <p key={j.id} className="mb-2"><b className="font-serif text-lg">{j.title || j.type}</b> <span className="text-xs text-brown/60">{fmt(j.date!)}</span><br /><span className="line-clamp-2">{j.body}</span></p>) : <Empty>Journal entries tagged with this category appear here.</Empty>}
          </Card>
        </div>}
      </div>
      {edit && <Form title={edit.id ? 'Edit category' : 'New category'} fields={catFields} initial={edit} onClose={() => setEdit(null)} onSave={(v) => go(`vision-${save('categories', v).id}`)} />}
    </Page>
  );
}

export function BoardPage() {
  const boards = [...all('boards')].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  const [boardId, setBoard] = useState('');
  const board = boards.find((b) => b.id === boardId) ?? boards.find((b) => b.year === year()) ?? boards[0];
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const [boardForm, setBoardForm] = useState<Partial<Item> | null>(null);
  const [view, setView] = useState<string>('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [drag, setDrag] = useState('');
  const ordered = all('pins').filter((p) => p.boardId === board?.id).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.order - b.order);
  const pins = ordered.filter((p) => (cat === 'All' || byId('categories', p.categoryId)?.name === cat) && `${p.caption} ${p.statement} ${p.affirmation}`.toLowerCase().includes(q.toLowerCase()));
  const reorder = (from: string, to: string) => {
    const list = [...ordered], i = list.findIndex((p) => p.id === from), j = list.findIndex((p) => p.id === to);
    if (i < 0 || j < 0 || i === j) return;
    const [m] = list.splice(i, 1); list.splice(j, 0, m);
    list.forEach((p, order) => { const pinned = p.id === from ? list[i > j ? j + 1 : j - 1]?.pinned : p.pinned; if (p.order !== order || p.pinned !== pinned) save('pins', { id: p.id, order, pinned }); });
  };
  const shown = byId('pins', view);
  const fields: Field[] = [
    { k: 'src', label: 'Image', type: 'image' },
    { k: 'caption', label: 'Caption' },
    { k: 'statement', label: 'Inspirational statement', type: 'textarea' },
    { k: 'affirmation', label: 'Affirmation' },
    catField,
    { k: 'boardId', label: 'Board', type: 'select', required: true, options: boards.map((b) => [b.id, b.name]) },
  ];
  return (
    <Page title="Vision board" intro="Upload your own photos, or pin words. Drag to rearrange, or use the arrows."
      action={<span className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={() => setBoardForm({ year: year() })}>New board</button>{board && <button className="btn" onClick={() => setEdit({ boardId: board.id })}><Plus size={16} />Add pin</button>}</span>}>
      {!board ? <Empty>Create your first board to start pinning.</Empty> : <>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select aria-label="Board" className="input !w-auto" value={board.id} onChange={(e) => setBoard(e.target.value)}>{boards.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.year})</option>)}</select>
          <button className="icon" aria-label="Rename board" onClick={() => setBoardForm(board)}><Pencil size={15} /></button>
          {boards.length > 1 && <Delete label="Delete board and its pins" onConfirm={() => { ordered.forEach((p) => { deleteImage(p.assetId); remove('pins', p.id); }); remove('boards', board.id); setBoard(''); }} />}
          <input aria-label="Search pins" className="input !w-48" placeholder="Search pins" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Tabs tabs={['All', ...categories().map((c) => c.name)]} value={cat} onChange={setCat} />
        {!pins.length ? <Empty>No pins to show. Add a photo or a few words that describe what you want.</Empty> : (
          <div className="columns-2 gap-3 md:columns-3 xl:columns-4">
            {pins.map((p, i) => {
              const color = byId('categories', p.categoryId)?.color ?? '#A8606F';
              return (
                <figure key={p.id} draggable onDragStart={() => setDrag(p.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => reorder(drag, p.id)}
                  className="group mb-3 break-inside-avoid overflow-hidden rounded-2xl border border-mauve/20 bg-ivory shadow-sm">
                  <button className="block w-full text-left" onClick={() => setView(p.id)} aria-label={`Open ${p.caption || 'pin'}`}>
                    {p.src ? <img src={p.src} alt={p.caption || ''} className="w-full" />
                      : <div className="flex flex-col justify-end p-4" style={{ minHeight: p.height || 240, background: `radial-gradient(circle at 75% 20%, rgb(var(--ivory)) 0 9%, ${color}66 10% 30%, ${color}3d 31%)` }}><span className="font-serif text-2xl leading-tight text-heading">{p.statement || p.caption || p.affirmation}</span></div>}
                  </button>
                  <figcaption className="p-3">
                    {p.caption && <span className="block font-medium">{p.caption}</span>}
                    {p.src && p.statement && <span className="block font-serif text-lg italic leading-tight">{p.statement}</span>}
                    {p.affirmation && <span className="block font-script text-xl text-accent">{p.affirmation}</span>}
                    <span className="mt-1 flex flex-wrap items-center">
                      <button className="icon" aria-pressed={!!p.pinned} aria-label={p.pinned ? 'Unpin' : 'Pin to top'} onClick={() => save('pins', { id: p.id, pinned: !p.pinned })}><Star size={15} fill={p.pinned ? '#C6A66B' : 'none'} color={p.pinned ? '#8a6d33' : 'currentColor'} /></button>
                      <button className="icon" aria-label="Move earlier" disabled={!i} onClick={() => reorder(p.id, pins[i - 1].id)}><ChevronLeft size={15} /></button>
                      <button className="icon" aria-label="Move later" disabled={i === pins.length - 1} onClick={() => reorder(p.id, pins[i + 1].id)}><ChevronRight size={15} /></button>
                      <button className="icon" aria-label="Edit" onClick={() => setEdit(p)}><Pencil size={15} /></button>
                      <Delete onConfirm={() => { deleteImage(p.assetId); remove('pins', p.id); }} />
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </>}
      {edit && <Form title={edit.id ? 'Edit pin' : 'Add pin'} fields={fields} initial={edit} onClose={() => setEdit(null)} onSave={(v) => {
        if (edit.assetId && edit.assetId !== v.assetId) deleteImage(edit.assetId);
        save('pins', { order: -Date.now(), ...v, id: v.id ?? uid() });
      }} />}
      {boardForm && <Form title={boardForm.id ? 'Edit board' : 'New board'} initial={boardForm} onClose={() => setBoardForm(null)}
        fields={[{ k: 'name', label: 'Board name', required: true }, { k: 'year', label: 'Year or planning year', type: 'number', required: true }]}
        onSave={(v) => setBoard(save('boards', { ...v, year: Number(v.year) }).id)} />}
      {shown && <Modal wide title={shown.caption || 'Pin'} onClose={() => setView('')}>
        {shown.src && <img src={shown.src} alt={shown.caption || ''} className="mx-auto max-h-[65vh] rounded-2xl" />}
        {shown.statement && <p className="mt-3 text-center font-serif text-3xl">{shown.statement}</p>}
        {shown.affirmation && <p className="mt-2 text-center font-script text-3xl text-accent">{shown.affirmation}</p>}
      </Modal>}
    </Page>
  );
}
