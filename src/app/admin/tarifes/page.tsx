import type { Metadata } from 'next';
import { Badge, Field, inputClass, PageHeader, Panel, Table } from '@/components/admin/ui';
import { ActionForm } from '@/components/admin/crm/action-form';
import { requireStaff } from '@/lib/admin-guard';
import { createDiscountRule, importDefaultCatalog, saveCatalogSettings, setDiscountRuleActive } from '@/lib/crm/actions/catalog';
import { getCatalogAdmin } from '@/lib/crm/catalog-admin';
import { formatDate, formatDateTime } from '@/lib/crm/format';
import { formatEuros } from '@/lib/pricing/engine';
import { centsToInput, ProductForm } from './product-form';

export const metadata: Metadata = { title: 'Tarifes' };

const categoryLabel: Record<string, string> = {
  web: 'Webs',
  bundle: 'Paquets',
  crm: 'CRM',
  software: 'Software',
  automation: 'Automatització',
  ai: 'Intel·ligència artificial',
  addon: 'Complements',
};

export default async function TariffsPage() {
  const ctx = await requireStaff({ adminOnly: true });
  const c = await getCatalogAdmin();
  const editable = c.source === 'db' || ctx.demo;
  const disabled = ctx.demo;

  return (
    <>
      <PageHeader
        title="Tarifes"
        description="Preus, condicions i descomptes del catàleg. Tots els imports són mensuals i sense IVA. Els canvis s’apliquen a la web, al configurador i a les propostes noves."
      />

      {c.invalid.length ? (
        <div role="alert" className="mb-6 rounded-md border border-danger/50 bg-[#fde8e8] p-4 text-sm text-danger">
          <p className="font-medium">Hi ha registres no vàlids que no es fan servir per pressupostar:</p>
          <ul className="mt-2 list-disc pl-5">
            {c.invalid.map((i) => (
              <li key={i.id}>
                {i.id}: {i.problem}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!ctx.demo && c.source === 'default' ? (
        <Panel title="Tarifes per defecte" className="mb-6">
          <p className="text-sm text-mist">
            La base de dades encara no té tarifes{c.hasProductsInDb || c.hasSettingsInDb ? ' completes' : ''}. Ara la web fa servir el catàleg per defecte del codi. Importa’l
            per poder-lo editar. Els registres que ja existeixin no es sobreescriuen.
          </p>
          <div className="mt-4">
            <ActionForm action={importDefaultCatalog} submitLabel="Importa les tarifes per defecte" pendingLabel="Important…" />
          </div>
          <div className="mt-6">
            <Table head={['Producte', 'Quota mensual', 'Permanència']}>
              {c.products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2">{p.name.ca}</td>
                  <td className="tabular px-4 py-2">
                    {p.priceIsFrom ? 'des de ' : ''}
                    {formatEuros(p.monthlyPriceCents)}
                  </td>
                  <td className="tabular px-4 py-2">
                    {p.minTermMonths} mesos
                    {p.provisional ? <span className="ml-2"><Badge tone="warning">Preu provisional</Badge></span> : null}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </Panel>
      ) : null}

      {editable ? (
        <div className="space-y-6">
          <p className="text-sm text-mist">
            Versió del catàleg: <code>{c.version}</code>
            {c.updatedAt ? ` · última modificació ${formatDateTime(c.updatedAt)}` : ''}
            {ctx.demo ? ' · catàleg per defecte (mode demostració, només lectura)' : ''}
          </p>

          <Panel title="Configuració general">
            <ActionForm action={saveCatalogSettings} submitLabel="Desa la configuració" disabled={disabled}>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="IVA (%)">
                  <input name="vatPercent" inputMode="decimal" required pattern="[0-9]+([,.][0-9]{1,2})?" defaultValue={String(Math.round(c.vatRate * 10000) / 100).replace('.', ',')} className={inputClass} />
                </Field>
                <Field label="Hora addicional (€, sense IVA)">
                  <input name="extraHour" inputMode="decimal" required pattern="[0-9]+([,.][0-9]{1,2})?" defaultValue={centsToInput(c.terms.extraHourCents)} className={inputClass} />
                </Field>
                <Field label="Permanència estàndard de les webs (mesos)">
                  <input type="number" name="standardWebMinTermMonths" min={0} max={120} required defaultValue={c.terms.standardWebMinTermMonths} className={inputClass} />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Notes de condicions (català)" hint="Una nota per línia. Es mostren a la pàgina de preus i a les propostes.">
                  <textarea name="notesCa" rows={6} defaultValue={c.terms.notes.ca.join('\n')} className={inputClass} />
                </Field>
                <Field label="Notes de condicions (castellà)" hint="Una nota per línia.">
                  <textarea name="notesEs" rows={6} defaultValue={c.terms.notes.es.join('\n')} className={inputClass} />
                </Field>
              </div>
            </ActionForm>
          </Panel>

          <Panel title="Regles de descompte">
            <p className="mb-4 text-sm text-mist">Només s’apliquen les regles actives. La IA no pot crear descomptes. Màxim 50 %.</p>
            {c.discounts.length === 0 ? (
              <p className="mb-6 text-sm text-mist">No hi ha cap regla de descompte.</p>
            ) : (
              <div className="mb-6">
                <Table head={['Regla', 'Descompte', 'Codi', 'S’aplica a', 'Caduca', 'Estat', 'Acció']}>
                  {c.discounts.map((d) => {
                    const expired = Boolean(d.validUntil && d.validUntil < new Date().toISOString().slice(0, 10));
                    return (
                      <tr key={d.id}>
                        <td className="px-4 py-2">{d.label.ca}</td>
                        <td className="tabular px-4 py-2">{d.percent} %</td>
                        <td className="px-4 py-2">{d.code ? <code>{d.code}</code> : 'Sense codi'}</td>
                        <td className="px-4 py-2 text-xs">{d.appliesTo.map((id) => c.products.find((p) => p.id === id)?.name.ca ?? id).join(', ')}</td>
                        <td className="px-4 py-2">{d.validUntil ? formatDate(d.validUntil) : 'No caduca'}</td>
                        <td className="px-4 py-2">
                          {d.active ? <Badge tone="success">Activa</Badge> : <Badge>Inactiva</Badge>}
                          {expired ? <span className="ml-1"><Badge tone="warning">Caducada</Badge></span> : null}
                        </td>
                        <td className="px-4 py-2">
                          <ActionForm action={setDiscountRuleActive} submitLabel={d.active ? 'Desactiva' : 'Activa'} variant={d.active ? 'danger' : 'secondary'} disabled={disabled} demoNote={false}>
                            <input type="hidden" name="discountId" value={d.id} />
                            <input type="hidden" name="active" value={d.active ? '0' : '1'} />
                          </ActionForm>
                        </td>
                      </tr>
                    );
                  })}
                </Table>
              </div>
            )}

            <details className="rounded-xl border border-dashed border-sky-300 bg-sky-50/40 p-4">
              <summary className="cursor-pointer text-sm font-medium">Nova regla de descompte</summary>
              <div className="mt-4">
                <ActionForm action={createDiscountRule} submitLabel="Crea la regla" variant="secondary" disabled={disabled} resetOnSuccess>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nom (català)">
                      <input name="labelCa" required maxLength={120} className={inputClass} />
                    </Field>
                    <Field label="Nom (castellà)">
                      <input name="labelEs" required maxLength={120} className={inputClass} />
                    </Field>
                    <Field label="Percentatge (%)" hint="Entre 1 i 50">
                      <input type="number" name="percent" min={1} max={50} step={0.5} required className={inputClass} />
                    </Field>
                    <Field label="Codi (opcional)" hint="Lletres, xifres i guions. Sense codi, la regla no es pot aplicar des del configurador.">
                      <input name="code" maxLength={40} pattern="[A-Za-z0-9_-]{3,40}" className={inputClass} />
                    </Field>
                    <Field label="Caduca (opcional)">
                      <input type="date" name="validUntil" className={inputClass} />
                    </Field>
                    <label className="flex items-center gap-2 self-end pb-2 text-sm">
                      <input type="checkbox" name="active" className="size-4 accent-cyan" />
                      Activa-la ara
                    </label>
                  </div>
                  <fieldset className="rounded-xl border border-line p-3">
                    <legend className="px-1 text-sm font-medium">S’aplica a</legend>
                    <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                      {c.products.map((p) => (
                        <label key={p.id} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" name="appliesTo" value={p.id} className="size-4 accent-cyan" />
                          {p.name.ca}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </ActionForm>
              </div>
            </details>
          </Panel>

          <Panel title="Productes">
            <div className="space-y-3">
              {c.products.map((p) => (
                <details key={p.id} className="rounded-xl border border-line bg-white transition-colors open:border-sky-300 open:bg-sky-50/40 hover:border-sky-300">
                  <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3">
                    <span className="font-medium">{p.name.ca}</span>
                    <span className="text-xs text-mist">{categoryLabel[p.category] ?? p.category}</span>
                    <span className="tabular text-sm">
                      {p.priceIsFrom ? 'des de ' : ''}
                      {formatEuros(p.monthlyPriceCents)}
                      {p.billing === 'monthly' ? '/mes' : ''}
                    </span>
                    {p.active ? <Badge tone="success">Actiu</Badge> : <Badge>Inactiu</Badge>}
                    {p.requiresCustomQuote ? <Badge tone="warning">Pressupost a mida</Badge> : null}
                    {p.provisional ? <Badge tone="warning">Preu provisional</Badge> : null}
                  </summary>
                  <div className="border-t border-line p-4">
                    <ProductForm product={p} disabled={disabled} />
                  </div>
                </details>
              ))}
            </div>
            <p className="mt-3 text-xs text-mist-600">Imports mensuals sense IVA.</p>
          </Panel>
        </div>
      ) : null}
    </>
  );
}
