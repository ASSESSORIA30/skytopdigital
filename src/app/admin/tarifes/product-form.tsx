import { Field, inputClass } from '@/components/admin/ui';
import { ActionForm } from '@/components/admin/crm/action-form';
import type { Product } from '@/lib/catalog/types';
import { saveProduct } from '@/lib/crm/actions/catalog';

/** Cents → "39,90" for a euros input (display only; the server converts back with validation). */
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');

const EXTRA_LIMIT_ROWS = 2;

/** Editor for one catalog product. Every field has a visible label; prices are entered in euros, VAT excluded. */
export function ProductForm({ product, disabled }: { product: Product; disabled: boolean }) {
  const p = product;
  const fid = (k: string) => `${p.id}-${k}`;
  const limitRows = [...p.limits, ...Array.from({ length: EXTRA_LIMIT_ROWS }, () => null)];
  return (
    <ActionForm action={saveProduct} submitLabel={`Desa «${p.name.ca}»`} disabled={disabled}>
      <input type="hidden" name="productId" value={p.id} />
      <input type="hidden" name="limitCount" value={limitRows.length} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Quota mensual (€, sense IVA)" hint={p.billing === 'one_off' ? 'Pagament únic' : undefined}>
          <input name="price" inputMode="decimal" required pattern="[0-9]+([,.][0-9]{1,2})?" defaultValue={centsToInput(p.monthlyPriceCents)} className={inputClass} />
        </Field>
        <Field label="Permanència mínima (mesos)">
          <input type="number" name="minTermMonths" min={0} max={120} required defaultValue={p.minTermMonths} className={inputClass} />
        </Field>
        <Field label="Ordre" hint="Menor primer">
          <input type="number" name="sort" min={0} max={10000} required defaultValue={p.sort} className={inputClass} />
        </Field>
        <div className="flex flex-col justify-end gap-2 pb-1 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="priceIsFrom" defaultChecked={p.priceIsFrom} className="size-4 accent-cyan" />
            Preu «des de»
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="active" defaultChecked={p.active} className="size-4 accent-cyan" />
            Actiu (visible i pressupostable)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="provisional" defaultChecked={p.provisional} className="size-4 accent-cyan" />
            Preu provisional (pendent de validar)
          </label>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Inclou (català)" hint="Un element per línia">
          <textarea name="includesCa" rows={Math.max(4, p.includes.ca.length)} defaultValue={p.includes.ca.join('\n')} className={inputClass} />
        </Field>
        <Field label="Inclou (castellà)" hint="Un element per línia">
          <textarea name="includesEs" rows={Math.max(4, p.includes.es.length)} defaultValue={p.includes.es.join('\n')} className={inputClass} />
        </Field>
      </div>

      <fieldset className="rounded-md border border-line p-3">
        <legend className="px-1 text-sm font-medium">Límits</legend>
        <p className="mb-2 text-xs text-mist-600">Deixa els dos textos buits per eliminar un límit. Les files buides permeten afegir-ne de nous.</p>
        <div className="space-y-2">
          {limitRows.map((l, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              {l ? <input type="hidden" name={`limitKey_${i}`} value={l.key} /> : null}
              <label className="block">
                <span className="mb-1 block text-xs text-mist">Límit {i + 1} (català)</span>
                <input name={`limitCa_${i}`} id={fid(`limit-ca-${i}`)} defaultValue={l?.label.ca ?? ''} className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-mist">Límit {i + 1} (castellà)</span>
                <input name={`limitEs_${i}`} id={fid(`limit-es-${i}`)} defaultValue={l?.label.es ?? ''} className={inputClass} />
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      {p.units.length ? (
        <fieldset className="rounded-md border border-line p-3">
          <legend className="px-1 text-sm font-medium">Unitats escalables</legend>
          <div className="space-y-4">
            {p.units.map((u, i) => (
              <div key={u.key} className="grid gap-2 sm:grid-cols-5">
                <label className="block">
                  <span className="mb-1 block text-xs text-mist">Nom (català)</span>
                  <input name={`unitCa_${i}`} required defaultValue={u.label.ca} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-mist">Nom (castellà)</span>
                  <input name={`unitEs_${i}`} required defaultValue={u.label.es} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-mist">Incloses</span>
                  <input type="number" name={`unitIncluded_${i}`} min={0} required defaultValue={u.included} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-mist">Preu per unitat extra (€/mes)</span>
                  <input name={`unitPrice_${i}`} inputMode="decimal" required pattern="[0-9]+([,.][0-9]{1,2})?" defaultValue={centsToInput(u.unitPriceCents)} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-mist">Màxim</span>
                  <input type="number" name={`unitMax_${i}`} min={1} required defaultValue={u.max} className={inputClass} />
                </label>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-mist-600">Per sobre del màxim, el pressupost passa a ser a mida.</p>
        </fieldset>
      ) : null}
    </ActionForm>
  );
}
