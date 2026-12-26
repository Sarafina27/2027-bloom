// Manual budgeting. No bank connection.
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import { all, byId, Item, remove, save } from '../store';
import { addMonths, billDates, fmt, money, pct, sum, today } from '../lib';
import { Bar, Card, Columns, Delete, Empty, Field, Form, Page, Tick, toast } from '../ui';

const EXPENSE = ['Housing', 'Food', 'Transport', 'Utilities', 'Airtime and data', 'Giving', 'Health', 'Education', 'Personal care', 'Savings and investing', 'Fun', 'Other'];
const INCOME = ['Salary', 'Business', 'Allowance', 'Gift', 'Other'];
const txFields: Field[] = [
  { k: 'type', label: 'Type', type: 'select', required: true, options: [['expense', 'Expense'], ['income', 'Income']] },
  { k: 'amount', label: 'Amount', type: 'number', required: true },
  { k: 'category', label: 'Category', type: 'select', required: true, options: [...new Set([...EXPENSE, ...INCOME])] },
  { k: 'date', label: 'Date', type: 'date', required: true },
  { k: 'note', label: 'Note' },
];

export default function MoneyPage() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [edit, setEdit] = useState<{ kind: string; v: any } | null>(null);
  const [q, setQ] = useState('');
  const inMonth = (m: string, type: string) => all('money').filter((x) => x.date!.startsWith(m) && x.type === type);
  const income = sum(inMonth(month, 'income')), expenses = inMonth(month, 'expense'), spent = sum(expenses);
  const budgets = all('budgets'), planned = sum(budgets, 'limit');
  const byCat = EXPENSE.map((c) => [c, sum(expenses.filter((x) => x.category === c))] as const).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));
  const tx = all('money').filter((x) => x.date!.startsWith(month) && `${x.category} ${x.note}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date!.localeCompare(a.date!));
  const bills = all('bills').map((b) => ({ b, due: billDates(b, month) })).filter((x) => x.due).sort((a, b) => a.due!.localeCompare(b.due!));
  const payBill = (b: Item) => {
    const paid: string[] = b.paid ?? [], id = `bill-${b.id}-${month}`;
    if (paid.includes(month)) { save('bills', { id: b.id, paid: paid.filter((m) => m !== month) }); remove('money', id); toast('Marked unpaid'); }
    else { save('bills', { id: b.id, paid: [...paid, month] }); save('money', { id, type: 'expense', amount: Number(b.amount), category: b.category || 'Utilities', date: today().startsWith(month) ? today() : billDates(b, month)!, note: b.name }); toast('Paid and added to expenses'); }
  };
  return (
    <Page title="Finances" intro="Your own record of money in and out. No bank is connected."
      action={<span className="flex flex-wrap items-center gap-1"><button className="icon" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></button><b className="font-serif text-xl">{fmt(month + '-01', { month: 'long', year: 'numeric' })}</b><button className="icon" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></button>
        <button className="btn" onClick={() => setEdit({ kind: 'tx', v: { type: 'expense', date: today().startsWith(month) ? today() : month + '-01' } })}><Plus size={15} />Record money</button></span>}>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{([['Income', income], ['Expenses', spent], ['Left over', income - spent], ['Budgeted', planned]] as const).map(([l, v]) => <div key={l} className="card"><span className="block text-xs text-brown/60">{l}</span><span className={`font-serif text-2xl tabular-nums sm:text-3xl ${v < 0 ? 'text-danger' : 'text-heading'}`}>{money(v)}</span></div>)}</div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Income and expenses"><Columns format={money} series={[{ name: 'Income', color: '#777E58' }, { name: 'Expenses', color: '#C98D9C' }]} data={months.map((m) => ({ label: fmt(m + '-01', { month: 'short' }), values: [sum(inMonth(m, 'income')), sum(inMonth(m, 'expense'))] }))} /></Card>
        <Card title="Spending by category">{byCat.length ? byCat.map(([c, v]) => <div key={c} className="mb-2"><p className="flex justify-between text-sm"><span>{c}</span><span>{money(v)} · {pct(v, spent)}%</span></p><Bar value={pct(v, spent)} color="#C98D9C" label={c} /></div>) : <Empty>No expenses this month.</Empty>}</Card>
        <Card title="Monthly budget" action={<button className="link" onClick={() => setEdit({ kind: 'budget', v: {} })}>Add category budget</button>}>
          {budgets.length ? budgets.map((b) => { const used = sum(expenses.filter((x) => x.category === b.category)), over = used > b.limit; return <div key={b.id} className="mb-3"><p className="flex flex-wrap items-center justify-between gap-1 text-sm"><b>{b.category}</b><span className={over ? 'text-danger' : ''}>{money(used)} of {money(Number(b.limit))}{over ? `, ${money(used - b.limit)} over` : ''}</span><span><button className="icon" aria-label={`Edit ${b.category} budget`} onClick={() => setEdit({ kind: 'budget', v: b })}><Pencil size={13} /></button><Delete onConfirm={() => remove('budgets', b.id)} /></span></p><Bar value={Math.min(100, pct(used, b.limit))} color={over ? '#8d3f4f' : '#A5AD91'} /></div>; }) : <Empty>Set a monthly limit for the categories you want to watch.</Empty>}
        </Card>
        <Card title="Bills" action={<button className="link" onClick={() => setEdit({ kind: 'bill', v: { repeat: 'monthly', due: month + '-01', category: 'Utilities' } })}>Add bill</button>}>
          {bills.length ? bills.map(({ b, due }) => { const paid = (b.paid ?? []).includes(month); return <div key={b.id} className="flex items-center gap-3 py-1.5"><Tick on={paid} label={`${b.name} paid`} onClick={() => payBill(b)} /><span className="min-w-0 flex-1">{b.name}<span className="ml-2 text-xs text-brown/60">{paid ? 'Paid' : due! < today() ? 'Overdue since' : 'Due'} {fmt(due!, { day: 'numeric', month: 'short' })}</span></span><span className="tabular-nums">{money(Number(b.amount))}</span><button className="icon" aria-label="Edit bill" onClick={() => setEdit({ kind: 'bill', v: b })}><Pencil size={13} /></button><Delete onConfirm={() => remove('bills', b.id)} /></div>; }) : <Empty>No bills due this month.</Empty>}
        </Card>
        <Card className="lg:col-span-2" title="Savings goals" action={<button className="link" onClick={() => setEdit({ kind: 'saving', v: { saved: 0 } })}>New savings goal</button>}>
          {all('savings').length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{all('savings').map((s) => <div key={s.id} className="rounded-2xl border border-mauve/20 p-4"><p className="flex items-center justify-between gap-1"><b className="font-serif text-xl">{s.name}</b><span><button className="icon" aria-label="Edit savings goal" onClick={() => setEdit({ kind: 'saving', v: s })}><Pencil size={13} /></button><Delete onConfirm={() => remove('savings', s.id)} /></span></p><p className="text-sm">{money(Number(s.saved) || 0)} of {money(Number(s.target))}</p><Bar value={Math.min(100, pct(s.saved, s.target))} color="#C6A66B" /><p className="text-xs">{pct(s.saved, s.target)}%</p><button className="btn-ghost mt-2" onClick={() => setEdit({ kind: 'add', v: { goalId: s.id } })}>Add savings</button></div>)}</div> : <Empty>Name something you are saving for.</Empty>}
        </Card>
        <Card className="lg:col-span-2" title="Records" action={<input aria-label="Search records" className="input !w-44" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />}>
          {tx.length ? tx.map((x) => <div key={x.id} className="flex items-center gap-3 border-t border-mauve/15 py-1.5"><span className="w-14 text-xs text-brown/60">{fmt(x.date!, { day: 'numeric', month: 'short' })}</span><span className="min-w-0 flex-1">{x.category}{x.note && <span className="ml-2 text-sm text-brown/60">{x.note}</span>}</span><span className={`tabular-nums ${x.type === 'income' ? 'text-olive' : ''}`}>{x.type === 'income' ? '+' : '−'} {money(Number(x.amount))}</span><button className="icon" aria-label="Edit record" onClick={() => setEdit({ kind: 'tx', v: x })}><Pencil size={13} /></button><Delete onConfirm={() => remove('money', x.id)} /></div>) : <Empty>No records for this month.</Empty>}
        </Card>
      </div>
      {edit?.kind === 'tx' && <Form title="Money record" fields={txFields} initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => { save('money', { ...v, amount: Number(v.amount) }); setMonth(v.date.slice(0, 7)); }} />}
      {edit?.kind === 'budget' && <Form title="Category budget" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('budgets', { ...v, id: v.id ?? all('budgets').find((b) => b.category === v.category)?.id, limit: Number(v.limit) })} fields={[{ k: 'category', label: 'Category', type: 'select', required: true, options: EXPENSE }, { k: 'limit', label: 'Monthly limit', type: 'number', required: true }]} />}
      {edit?.kind === 'bill' && <Form title="Bill" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('bills', v)} fields={[{ k: 'name', label: 'Bill name', required: true }, { k: 'amount', label: 'Amount', type: 'number', required: true }, { k: 'due', label: 'First due date', type: 'date', required: true }, { k: 'repeat', label: 'Repeats', type: 'select', required: true, options: [['monthly', 'Every month'], ['once', 'Once']] }, { k: 'category', label: 'Expense category', type: 'select', required: true, options: EXPENSE }]} />}
      {edit?.kind === 'saving' && <Form title="Savings goal" initial={edit.v} onClose={() => setEdit(null)} onSave={(v) => save('savings', { ...v, target: Number(v.target), saved: Number(v.saved) || 0 })} fields={[{ k: 'name', label: 'Saving for', required: true }, { k: 'target', label: 'Target amount', type: 'number', required: true }, { k: 'saved', label: 'Saved so far', type: 'number' }]} />}
      {edit?.kind === 'add' && <Form title="Add savings" initial={edit.v} onClose={() => setEdit(null)} fields={[{ k: 'amount', label: 'Amount put aside', type: 'number', required: true }]} onSave={(v) => { const s = byId('savings', v.goalId)!; save('savings', { id: s.id, saved: (Number(s.saved) || 0) + Number(v.amount) }); }} />}
    </Page>
  );
}
