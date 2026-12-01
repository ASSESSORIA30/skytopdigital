import type { Metadata } from 'next';
import { requireStaff } from '@/lib/admin-guard';
import { features } from '@/lib/env';
import { formatEuros } from '@/lib/pricing/engine';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoSubscriptions } from '@/lib/demo/finance';
import { Badge, Button, EmptyState, PageHeader, Panel, Stat, Table } from '@/components/admin/ui';
import { fetchSubscriptions, fmtDate, MRR_STATUSES, SUB_LABEL } from '../facturacio/_lib/shared';
import { toggleCancelAtPeriodEnd } from './actions';

export const metadata: Metadata = { title: 'Subscripcions' };

const TONE = { active: 'success', trialing: 'info', past_due: 'danger', unpaid: 'danger', incomplete: 'warning', paused: 'neutral', canceled: 'neutral' } as const;
const RESULTS: Record<string, { tone: 'ok' | 'error'; text: string }> = {
  ok: { tone: 'ok', text: 'Canvi enviat a Stripe. L’estat s’actualitzarà quan arribi el webhook.' },
  stripe_unavailable: { tone: 'error', text: 'Stripe no està configurat (només s’accepten claus de prova).' },
  not_stripe: { tone: 'error', text: 'Aquesta subscripció no està vinculada a Stripe en mode de proves.' },
  error: { tone: 'error', text: 'No s’ha pogut completar l’acció.' },
};

export default async function SubscriptionsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const ctx = await requireStaff();
  const db = ctx.demo ? null : await createSupabaseServerClient();
  const subs = ctx.demo || !db ? demoSubscriptions : await fetchSubscriptions(db);
  const isAdmin = ctx.demo || ctx.user.role === 'admin';
  const { result } = await searchParams;
  const message = result ? RESULTS[result] : undefined;

  const billable = subs.filter((s) => MRR_STATUSES.has(s.status));
  const mrr = billable.reduce((sum, s) => sum + s.monthly_net_cents, 0);
  const pastDue = subs.filter((s) => s.status === 'past_due' || s.status === 'unpaid');
  const canceling = billable.filter((s) => s.cancel_at);
  const counts = subs.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.status]: (acc[s.status] ?? 0) + 1 }), {});

  return (
    <>
      <PageHeader title="Subscripcions" description="Quotes recurrents de tots els clients. Imports sense IVA." />
      {message ? (
        <p role={message.tone === 'error' ? 'alert' : 'status'} className={`mb-6 rounded-md border px-4 py-2 text-sm ${message.tone === 'error' ? 'border-danger/50 text-danger' : 'border-success/50 text-success'}`}>
          {message.text}
        </p>
      ) : null}
      {features.stripeLiveKeyRejected ? (
        <p role="alert" className="mb-6 rounded-md border border-danger/50 px-4 py-2 text-sm text-danger">
          S’ha detectat una clau de Stripe en mode real i s’ha rebutjat. La facturació real requereix l’autorització expressa del propietari.
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="MRR" value={formatEuros(mrr)} hint="Sense IVA · actives, en prova i amb pagament pendent" />
        <Stat label="Subscripcions actives" value={billable.length} />
        <Stat label="Pagament pendent" value={pastDue.length} hint={pastDue.length ? formatEuros(pastDue.reduce((s, x) => s + x.monthly_net_cents, 0)) + ' /mes sense IVA' : undefined} />
        <Stat label="Es cancel·len" value={canceling.length} hint="Al final del període" />
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Recompte per estat">
        {Object.entries(counts).map(([status, n]) => (
          <Badge key={status} tone={TONE[status as keyof typeof TONE] ?? 'neutral'}>{SUB_LABEL[status] ?? status}: {n}</Badge>
        ))}
      </div>

      <Panel title="Pagaments pendents (past_due)" className="mt-6">
        {pastDue.length ? (
          <ul className="divide-y divide-line">
            {pastDue.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>{s.client_name}</span>
                <span className="tabular text-mist">{formatEuros(s.monthly_net_cents)} /mes sense IVA · període fins al {fmtDate(s.current_period_end)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mist">Cap subscripció amb pagaments pendents.</p>
        )}
      </Panel>

      <h2 className="mt-10 mb-3 text-lg font-semibold">Totes les subscripcions</h2>
      {!subs.length ? (
        <EmptyState title="Encara no hi ha subscripcions">Apareixeran aquí quan un client contracti des de Stripe (mode de proves) o quan l’equip les creï.</EmptyState>
      ) : (
        <Table head={['Client', 'Serveis', 'Quota (sense IVA)', 'Estat', 'Renovació', 'Cancel·lació', isAdmin ? 'Accions' : '']}>
          {subs.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3">{s.client_name}</td>
              <td className="px-4 py-3 text-mist">{s.items.map((i) => (i.quantity > 1 ? `${i.name} × ${i.quantity}` : i.name)).join(', ') || '—'}</td>
              <td className="tabular px-4 py-3">{formatEuros(s.monthly_net_cents)}</td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1">
                  <Badge tone={TONE[s.status] ?? 'neutral'}>{SUB_LABEL[s.status] ?? s.status}</Badge>
                  {s.livemode ? <Badge tone="danger">Mode real</Badge> : s.stripe_subscription_id ? <Badge>Prova</Badge> : null}
                </span>
              </td>
              <td className="px-4 py-3">{fmtDate(s.current_period_end)}</td>
              <td className="px-4 py-3">{s.cancel_at ? fmtDate(s.cancel_at) : '—'}</td>
              <td className="px-4 py-3">
                {isAdmin && s.stripe_subscription_id && s.status !== 'canceled' && !s.livemode ? (
                  <form action={toggleCancelAtPeriodEnd}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="cancel" value={s.cancel_at ? 'false' : 'true'} />
                    <Button type="submit" variant={s.cancel_at ? 'secondary' : 'danger'} disabled={ctx.demo}>
                      {s.cancel_at ? 'Desfer la cancel·lació' : 'Cancel·lar al final del període'}
                    </Button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </Table>
      )}
      <p className="mt-4 text-xs text-mist">Els canvis de pla es fan amb prorrateig des del portal de facturació de Stripe. La cancel·lació sempre s’aplica al final del període pagat.</p>
    </>
  );
}
