'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import type { AdminExpense } from '@/lib/demo/finance';
import { FormMessage, SubmitButton, TextField } from '@/app/[locale]/area-client/_components/form';
import { saveExpense, type ExpenseState } from './actions';

const initial: ExpenseState = { status: 'idle' };
const toEuros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

export function ExpenseForm({ expense, categories, disabled }: { expense?: AdminExpense; categories: string[]; disabled?: boolean }) {
  const [state, action] = useActionState(saveExpense, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate key={state.nonce ?? expense?.id ?? 'new'}>
      {expense ? <input type="hidden" name="id" value={expense.id} /> : null}
      {state.status === 'error' && state.error ? <FormMessage tone="error">{state.error}</FormMessage> : null}
      {state.status === 'success' ? <FormMessage tone="success">Despesa desada.</FormMessage> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Data" name="date" type="date" required defaultValue={expense?.date ?? new Date().toISOString().slice(0, 10)} error={fe.date} disabled={disabled} />
        <TextField label="Categoria" name="category" required list="expense-categories" defaultValue={expense?.category} error={fe.category} disabled={disabled} />
      </div>
      <datalist id="expense-categories">
        {categories.map((c) => <option key={c} value={c} />)}
      </datalist>
      <TextField label="Proveïdor" name="vendor" defaultValue={expense?.vendor ?? ''} error={fe.vendor} disabled={disabled} />
      <TextField label="Descripció" name="description" defaultValue={expense?.description ?? ''} error={fe.description} disabled={disabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Import sense IVA (€)" name="net" inputMode="decimal" required defaultValue={expense ? toEuros(expense.net_cents) : ''} error={fe.net} disabled={disabled} />
        <TextField label="IVA suportat (€)" name="vat" inputMode="decimal" defaultValue={expense ? toEuros(expense.vat_cents) : '0'} error={fe.vat} disabled={disabled} />
      </div>
      <label className="flex min-h-6 items-center gap-2 text-sm">
        <input type="checkbox" name="recurring" defaultChecked={expense?.recurring} disabled={disabled} className="size-5" />
        Despesa recurrent (mensual)
      </label>
      <div className="flex flex-wrap gap-2">
        <SubmitButton pendingLabel="Desant…" disabled={disabled}>{expense ? 'Desar els canvis' : 'Afegir despesa'}</SubmitButton>
        {expense ? <Link href="/admin/finances" className="inline-flex min-h-10 items-center px-3 text-sm text-mist hover:text-ice">Cancel·lar</Link> : null}
      </div>
    </form>
  );
}
