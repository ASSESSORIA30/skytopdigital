import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, cx, EmptyState, inputClass, PageHeader, Table } from '@/components/admin/ui';
import { FilterBar, FilterSelect, Money, TextLink, VatNote } from '@/components/admin/crm/bits';
import { StageForm } from '@/components/admin/crm/lead-forms';
import { requireStaff } from '@/lib/admin-guard';
import { formatDate } from '@/lib/crm/format';
import { interestLabel, interestTone, sourceLabel, stageLabel, stageTone } from '@/lib/crm/labels';
import { listLeads, listLeadSources, listStaff, type LeadFilters } from '@/lib/crm/queries';
import { FUNNEL_STAGES, LEAD_STAGES, type Interest, type Lead, type LeadStage } from '@/lib/crm/types';

export const metadata: Metadata = { title: 'Clients potencials' };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const INTERESTS: Interest[] = ['hot', 'warm', 'cold', 'unknown'];

export default async function LeadsPage({ searchParams }: { searchParams: SP }) {
  const ctx = await requireStaff();
  const sp = await searchParams;
  const view = one(sp.vista) === 'taula' ? 'taula' : 'tauler';
  const stage = one(sp.etapa);
  const interest = one(sp.interes);
  const filters: LeadFilters = {
    q: one(sp.q)?.slice(0, 80),
    stage: LEAD_STAGES.includes(stage as LeadStage) ? (stage as LeadStage) : undefined,
    source: one(sp.font)?.slice(0, 40),
    interest: INTERESTS.includes(interest as Interest) ? (interest as Interest) : undefined,
    needsHuman: one(sp.atencio) === '1',
    assigned: one(sp.responsable),
  };
  const [leads, sources, staff] = await Promise.all([listLeads(filters), listLeadSources(), listStaff()]);
  const staffName = new Map(staff.map((s) => [s.id, s.full_name ?? 'Sense nom']));

  const qs = (v: 'tauler' | 'taula') => {
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) {
      const x = one(val);
      if (x && k !== 'vista') p.set(k, x);
    }
    p.set('vista', v);
    return `/admin/leads?${p.toString()}`;
  };
  const lostCount = leads.filter((l) => l.stage === 'lost').length;

  return (
    <>
      <PageHeader
        title="Clients potencials"
        description="Pipeline comercial. Canvia l’etapa des de cada fitxa o des d’aquesta vista."
        actions={
          <nav aria-label="Vista" className="glass-soft flex gap-1 rounded-full p-1">
            {(['tauler', 'taula'] as const).map((v) => (
              <Link
                key={v}
                href={qs(v)}
                aria-current={view === v ? 'page' : undefined}
                className={cx('inline-flex min-h-9 items-center rounded-full px-4 text-sm transition-colors', view === v ? 'bg-white font-medium text-ink shadow-[0_4px_12px_-6px_rgb(0_60_140/0.45)]' : 'text-ink-soft hover:text-ink')}
              >
                {v === 'tauler' ? 'Tauler' : 'Llista'}
              </Link>
            ))}
          </nav>
        }
      />

      <FilterBar resetHref={`/admin/leads?vista=${view}`}>
        <input type="hidden" name="vista" value={view} />
        <label className="block min-w-56">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Cerca</span>
          <input type="search" name="q" defaultValue={filters.q ?? ''} placeholder="Empresa, nom o correu" className={inputClass} />
        </label>
        <FilterSelect label="Etapa" name="etapa" value={filters.stage} allLabel="Totes" options={LEAD_STAGES.map((s) => ({ value: s, label: stageLabel[s] }))} />
        <FilterSelect label="Font" name="font" value={filters.source} allLabel="Totes" options={sources.map((s) => ({ value: s, label: sourceLabel(s) }))} />
        <FilterSelect label="Interès" name="interes" value={filters.interest} options={INTERESTS.map((i) => ({ value: i, label: interestLabel[i] }))} />
        <FilterSelect
          label="Responsable"
          name="responsable"
          value={filters.assigned}
          options={[{ value: 'none', label: 'Sense assignar' }, ...staff.map((s) => ({ value: s.id, label: s.full_name ?? 'Sense nom' }))]}
        />
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" name="atencio" value="1" defaultChecked={filters.needsHuman} className="size-4 accent-action" />
          Només els que demanen una persona
        </label>
      </FilterBar>

      {leads.length === 0 ? (
        <EmptyState title="No hi ha clients potencials">
          {Object.values(filters).some(Boolean) ? 'Cap contacte coincideix amb els filtres.' : 'Quan algú ompli el formulari o el configurador, apareixerà aquí.'}
        </EmptyState>
      ) : view === 'tauler' ? (
        <>
          <div className="flex gap-4 overflow-x-auto pb-4" role="list" aria-label="Pipeline per etapes">
            {FUNNEL_STAGES.map((s) => {
              const items = leads.filter((l) => l.stage === s);
              return (
                <section key={s} role="listitem" aria-labelledby={`col-${s}`} className="w-72 shrink-0 rounded-2xl border border-[rgb(10_26_58/0.07)] bg-[linear-gradient(180deg,rgb(238_247_255/0.95),rgb(245_249_253/0.9))]">
                  <h2 id={`col-${s}`} className="flex items-center justify-between px-4 pt-3 pb-1 text-sm font-semibold text-ink">
                    {stageLabel[s]}
                    <span className="tabular grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-xs font-semibold text-electric-ink shadow-[0_1px_2px_rgb(0_40_100/0.1)]">{items.length}</span>
                  </h2>
                  <ul className="space-y-3 p-3">
                    {items.length === 0 ? <li className="rounded-xl border border-dashed border-sky-300 px-3 py-4 text-center text-xs text-ink-faint">Cap contacte</li> : null}
                    {items.map((l) => (
                      <LeadCard key={l.id} lead={l} demo={ctx.demo} assignee={l.assigned_to ? staffName.get(l.assigned_to) : undefined} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          {lostCount ? (
            <p className="text-sm text-mist">
              {lostCount} {lostCount === 1 ? 'contacte perdut no es mostra' : 'contactes perduts no es mostren'} al tauler.{' '}
              <TextLink href="/admin/leads?vista=taula&etapa=lost">Mostra’ls a la llista</TextLink>
            </p>
          ) : null}
          <VatNote>Estimacions mensuals sense IVA.</VatNote>
        </>
      ) : (
        <>
          <Table head={['Contacte', 'Etapa', 'Font', 'Interès', 'Puntuació', 'Estimació mensual', 'Responsable', 'Alta', 'Canvi d’etapa']}>
            {leads.map((l) => (
              <tr key={l.id} className="align-top">
                <td className="px-4 py-3">
                  <TextLink href={`/admin/leads/${l.id}`}>{l.company ?? l.contact_name}</TextLink>
                  <p className="text-xs text-mist">
                    {l.company ? `${l.contact_name} · ` : ''}
                    {l.email}
                  </p>
                  {l.needs_human ? (
                    <span className="mt-1 inline-block">
                      <Badge tone="warning">Demana una persona</Badge>
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={stageTone[l.stage]}>{stageLabel[l.stage]}</Badge>
                  {l.stage === 'lost' && l.lost_reason ? <p className="mt-1 text-xs text-mist">{l.lost_reason}</p> : null}
                </td>
                <td className="px-4 py-3">{sourceLabel(l.source)}</td>
                <td className="px-4 py-3">
                  <Badge tone={interestTone[l.interest ?? 'unknown']}>{interestLabel[l.interest ?? 'unknown']}</Badge>
                </td>
                <td className="tabular px-4 py-3">{l.score ?? '—'}</td>
                <td className="px-4 py-3">
                  <Money cents={l.monthly_estimate_cents} />
                </td>
                <td className="px-4 py-3">{l.assigned_to ? staffName.get(l.assigned_to) ?? '—' : 'Sense assignar'}</td>
                <td className="px-4 py-3">{formatDate(l.created_at)}</td>
                <td className="px-4 py-3">
                  <StageForm lead={l} demo={ctx.demo} compact />
                </td>
              </tr>
            ))}
          </Table>
          <VatNote>Estimacions mensuals sense IVA. Per marcar un contacte com a perdut, obre’n la fitxa i indica el motiu.</VatNote>
        </>
      )}
    </>
  );
}

function LeadCard({ lead, demo, assignee }: { lead: Lead; demo: boolean; assignee?: string }) {
  return (
    <li className="rounded-xl border border-[rgb(10_26_58/0.08)] bg-white p-3.5 text-sm shadow-[0_1px_2px_rgb(0_40_100/0.05),0_8px_20px_-16px_rgb(0_60_140/0.4)] transition-shadow hover:shadow-[0_1px_2px_rgb(0_40_100/0.06),0_14px_28px_-16px_rgb(0_60_140/0.45)]">
      <TextLink href={`/admin/leads/${lead.id}`} className="font-medium">
        {lead.company ?? lead.contact_name}
      </TextLink>
      {lead.company ? <p className="text-xs text-mist">{lead.contact_name}</p> : null}
      <p className="mt-2 flex flex-wrap gap-1">
        <Badge tone={interestTone[lead.interest ?? 'unknown']}>Interès {interestLabel[lead.interest ?? 'unknown'].toLowerCase()}</Badge>
        {lead.needs_human ? <Badge tone="warning">Demana una persona</Badge> : null}
      </p>
      <p className="mt-2 text-xs text-mist">
        <Money cents={lead.monthly_estimate_cents} /> · {sourceLabel(lead.source)}
        {lead.score !== null ? ` · ${lead.score}/100` : ''}
      </p>
      <p className="text-xs text-mist-600">{assignee ?? 'Sense assignar'}</p>
      <div className="mt-2">
        <StageForm lead={lead} demo={demo} compact />
      </div>
    </li>
  );
}
