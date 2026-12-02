'use client';

import { useState } from 'react';
import { FakeTag, Segmented, btn, cx, useCopy, useReduced, useTimers } from '../ui';

type DocId = 'invoice' | 'contract' | 'delivery';
type Seg = string | { f: string; t: string };
interface Doc { title: string; rows: { seg: Seg[]; className?: string }[]; fields: { key: string; label: string; conf: number }[]; kind: string; route: string }

const ca = {
  title: 'Lectura de documents',
  sub: 'Documents de mostra inclosos a la demo',
  fake: 'Dades fictícies',
  pick: 'Document',
  docs: { invoice: 'Factura', contract: 'Contracte', delivery: 'Albarà' } as Record<DocId, string>,
  read: 'Llegeix amb IA',
  reading: 'Llegint…',
  again: 'Torna a llegir',
  extracted: 'Dades extretes',
  waiting: 'Prem «Llegeix amb IA» per extreure les dades d’aquest document.',
  confidence: 'confiança',
  classified: 'Classificat com',
  route: 'Destí',
  review: 'Tot validat: no cal revisió humana.',
  note: 'Simulació determinista al teu navegador: no es puja cap fitxer.',
  paper: (d: string) => `Document de mostra: ${d}`,
  d: {
    invoice: {
      title: 'FACTURA',
      kind: 'Factura de proveïdor',
      route: 'Comptabilitat · pendent de pagament',
      rows: [
        { seg: [{ f: 'supplier', t: 'Paper Fictici SL' }], className: 'text-base font-semibold' },
        { seg: ['NIF ', { f: 'tax', t: 'B00000000' }, ' · Carrer Inventat, 3 · 08000 Exemple'] },
        { seg: ['Factura núm. ', { f: 'number', t: 'PF-2026-0193' }, '   Data: ', { f: 'date', t: '12/11/2026' }], className: 'mt-4' },
        { seg: ['Client: Estudi Demo SL'] },
        { seg: ['Paper reciclat A4 (40 paquets) .......... 980,00 €'], className: 'mt-4' },
        { seg: ['Tòner fictici (4 u.) ......................... 220,00 €'] },
        { seg: ['Base imposable: ', { f: 'base', t: '1.200,00 €' }], className: 'mt-4' },
        { seg: ['IVA 21 %: ', { f: 'vat', t: '252,00 €' }] },
        { seg: ['TOTAL: ', { f: 'total', t: '1.452,00 €' }], className: 'text-base font-semibold' },
        { seg: ['Venciment: ', { f: 'due', t: '12/12/2026' }, ' · Transferència'], className: 'mt-4' },
      ],
      fields: [
        { key: 'supplier', label: 'Proveïdor', conf: 99 }, { key: 'tax', label: 'NIF', conf: 98 }, { key: 'number', label: 'Número', conf: 99 },
        { key: 'date', label: 'Data', conf: 97 }, { key: 'base', label: 'Base imposable', conf: 96 }, { key: 'vat', label: 'IVA', conf: 96 },
        { key: 'total', label: 'Total', conf: 99 }, { key: 'due', label: 'Venciment', conf: 94 },
      ],
    },
    contract: {
      title: 'CONTRACTE DE SERVEIS',
      kind: 'Contracte de serveis',
      route: 'Legal · alerta 30 dies abans de renovar',
      rows: [
        { seg: ['Reunits d’una part ', { f: 'party1', t: 'Estudi Demo SL' }, ', i de l’altra ', { f: 'party2', t: 'Neteges Exemple SCP' }, ', acorden:'] },
        { seg: ['Primer. Objecte: ', { f: 'object', t: 'neteja de l’oficina dos cops per setmana' }, '.'], className: 'mt-4' },
        { seg: ['Segon. Inici: ', { f: 'start', t: '1 de gener de 2027' }, '. Durada: ', { f: 'term', t: '12 mesos' }, ', renovable.'] },
        { seg: ['Tercer. Preu: ', { f: 'fee', t: '380,00 € al mes' }, ' més IVA, pagadors el dia 5.'] },
        { seg: ['Quart. Qualsevol part pot resoldre’l amb un preavís de ', { f: 'notice', t: '30 dies' }, '.'] },
        { seg: ['Signat a Exemple, 20 de novembre de 2026.'], className: 'mt-6 italic' },
      ],
      fields: [
        { key: 'party1', label: 'Part contractant', conf: 98 }, { key: 'party2', label: 'Proveïdor', conf: 97 }, { key: 'object', label: 'Objecte', conf: 92 },
        { key: 'start', label: 'Data d’inici', conf: 97 }, { key: 'term', label: 'Durada', conf: 95 }, { key: 'fee', label: 'Import mensual', conf: 98 }, { key: 'notice', label: 'Preavís', conf: 93 },
      ],
    },
    delivery: {
      title: 'ALBARÀ D’ENTREGA',
      kind: 'Albarà d’entrega',
      route: 'Magatzem · conciliar amb la comanda',
      rows: [
        { seg: [{ f: 'supplier', t: 'Distribucions Mostra SL' }], className: 'text-base font-semibold' },
        { seg: ['Albarà ', { f: 'number', t: 'ALB-55120' }, ' · Comanda ', { f: 'order', t: 'C-0871' }], className: 'mt-3' },
        { seg: ['Data d’entrega: ', { f: 'date', t: '28/11/2026' }] },
        { seg: ['Destinatari: ', { f: 'to', t: 'Cafeteria Exemple' }] },
        { seg: ['Cafè en gra 1 kg ........ 12 u.'], className: 'mt-4' },
        { seg: ['Llet sencera 1 l .......... 24 u.'] },
        { seg: ['Got compostable ........ 500 u.'] },
        { seg: ['Total línies: ', { f: 'lines', t: '3' }, ' · Bultos: ', { f: 'packages', t: '6' }], className: 'mt-4' },
        { seg: ['Rebut per: signatura il·legible'], className: 'mt-6 italic' },
      ],
      fields: [
        { key: 'supplier', label: 'Proveïdor', conf: 99 }, { key: 'number', label: 'Número d’albarà', conf: 99 }, { key: 'order', label: 'Comanda', conf: 96 },
        { key: 'date', label: 'Data d’entrega', conf: 97 }, { key: 'to', label: 'Destinatari', conf: 98 }, { key: 'lines', label: 'Línies', conf: 95 }, { key: 'packages', label: 'Bultos', conf: 91 },
      ],
    },
  } as Record<DocId, Doc>,
};
const es: typeof ca = {
  title: 'Lectura de documentos',
  sub: 'Documentos de muestra incluidos en la demo',
  fake: 'Datos ficticios',
  pick: 'Documento',
  docs: { invoice: 'Factura', contract: 'Contrato', delivery: 'Albarán' },
  read: 'Lee con IA',
  reading: 'Leyendo…',
  again: 'Vuelve a leer',
  extracted: 'Datos extraídos',
  waiting: 'Pulsa «Lee con IA» para extraer los datos de este documento.',
  confidence: 'confianza',
  classified: 'Clasificado como',
  route: 'Destino',
  review: 'Todo validado: no hace falta revisión humana.',
  note: 'Simulación determinista en tu navegador: no se sube ningún archivo.',
  paper: (d) => `Documento de muestra: ${d}`,
  d: {
    invoice: {
      title: 'FACTURA',
      kind: 'Factura de proveedor',
      route: 'Contabilidad · pendiente de pago',
      rows: [
        { seg: [{ f: 'supplier', t: 'Papel Ficticio SL' }], className: 'text-base font-semibold' },
        { seg: ['NIF ', { f: 'tax', t: 'B00000000' }, ' · Calle Inventada, 3 · 08000 Ejemplo'] },
        { seg: ['Factura n.º ', { f: 'number', t: 'PF-2026-0193' }, '   Fecha: ', { f: 'date', t: '12/11/2026' }], className: 'mt-4' },
        { seg: ['Cliente: Estudio Demo SL'] },
        { seg: ['Papel reciclado A4 (40 paquetes) ...... 980,00 €'], className: 'mt-4' },
        { seg: ['Tóner ficticio (4 u.) ........................ 220,00 €'] },
        { seg: ['Base imponible: ', { f: 'base', t: '1.200,00 €' }], className: 'mt-4' },
        { seg: ['IVA 21 %: ', { f: 'vat', t: '252,00 €' }] },
        { seg: ['TOTAL: ', { f: 'total', t: '1.452,00 €' }], className: 'text-base font-semibold' },
        { seg: ['Vencimiento: ', { f: 'due', t: '12/12/2026' }, ' · Transferencia'], className: 'mt-4' },
      ],
      fields: [
        { key: 'supplier', label: 'Proveedor', conf: 99 }, { key: 'tax', label: 'NIF', conf: 98 }, { key: 'number', label: 'Número', conf: 99 },
        { key: 'date', label: 'Fecha', conf: 97 }, { key: 'base', label: 'Base imponible', conf: 96 }, { key: 'vat', label: 'IVA', conf: 96 },
        { key: 'total', label: 'Total', conf: 99 }, { key: 'due', label: 'Vencimiento', conf: 94 },
      ],
    },
    contract: {
      title: 'CONTRATO DE SERVICIOS',
      kind: 'Contrato de servicios',
      route: 'Legal · alerta 30 días antes de renovar',
      rows: [
        { seg: ['Reunidos de una parte ', { f: 'party1', t: 'Estudio Demo SL' }, ', y de la otra ', { f: 'party2', t: 'Limpiezas Ejemplo SCP' }, ', acuerdan:'] },
        { seg: ['Primero. Objeto: ', { f: 'object', t: 'limpieza de la oficina dos veces por semana' }, '.'], className: 'mt-4' },
        { seg: ['Segundo. Inicio: ', { f: 'start', t: '1 de enero de 2027' }, '. Duración: ', { f: 'term', t: '12 meses' }, ', renovable.'] },
        { seg: ['Tercero. Precio: ', { f: 'fee', t: '380,00 € al mes' }, ' más IVA, pagaderos el día 5.'] },
        { seg: ['Cuarto. Cualquier parte puede resolverlo con un preaviso de ', { f: 'notice', t: '30 días' }, '.'] },
        { seg: ['Firmado en Ejemplo, 20 de noviembre de 2026.'], className: 'mt-6 italic' },
      ],
      fields: [
        { key: 'party1', label: 'Parte contratante', conf: 98 }, { key: 'party2', label: 'Proveedor', conf: 97 }, { key: 'object', label: 'Objeto', conf: 92 },
        { key: 'start', label: 'Fecha de inicio', conf: 97 }, { key: 'term', label: 'Duración', conf: 95 }, { key: 'fee', label: 'Importe mensual', conf: 98 }, { key: 'notice', label: 'Preaviso', conf: 93 },
      ],
    },
    delivery: {
      title: 'ALBARÁN DE ENTREGA',
      kind: 'Albarán de entrega',
      route: 'Almacén · conciliar con el pedido',
      rows: [
        { seg: [{ f: 'supplier', t: 'Distribuciones Muestra SL' }], className: 'text-base font-semibold' },
        { seg: ['Albarán ', { f: 'number', t: 'ALB-55120' }, ' · Pedido ', { f: 'order', t: 'C-0871' }], className: 'mt-3' },
        { seg: ['Fecha de entrega: ', { f: 'date', t: '28/11/2026' }] },
        { seg: ['Destinatario: ', { f: 'to', t: 'Cafetería Ejemplo' }] },
        { seg: ['Café en grano 1 kg ...... 12 u.'], className: 'mt-4' },
        { seg: ['Leche entera 1 l .......... 24 u.'] },
        { seg: ['Vaso compostable ....... 500 u.'] },
        { seg: ['Total líneas: ', { f: 'lines', t: '3' }, ' · Bultos: ', { f: 'packages', t: '6' }], className: 'mt-4' },
        { seg: ['Recibido por: firma ilegible'], className: 'mt-6 italic' },
      ],
      fields: [
        { key: 'supplier', label: 'Proveedor', conf: 99 }, { key: 'number', label: 'Número de albarán', conf: 99 }, { key: 'order', label: 'Pedido', conf: 96 },
        { key: 'date', label: 'Fecha de entrega', conf: 97 }, { key: 'to', label: 'Destinatario', conf: 98 }, { key: 'lines', label: 'Líneas', conf: 95 }, { key: 'packages', label: 'Bultos', conf: 91 },
      ],
    },
  },
};

export default function DocumentAiDemo() {
  const c = useCopy({ ca, es });
  const reduced = useReduced();
  const { later, clear } = useTimers();
  const [docId, setDocId] = useState<DocId>('invoice');
  const [found, setFound] = useState<string[]>([]);
  const [phase, setPhase] = useState<'idle' | 'reading' | 'done'>('idle');
  const doc = c.d[docId];
  const value = (key: string) => {
    for (const r of doc.rows) for (const s of r.seg) if (typeof s !== 'string' && s.f === key) return s.t;
    return '';
  };
  const current = phase === 'reading' ? doc.fields[found.length]?.key : undefined;
  const step = reduced ? 160 : 520;

  const read = () => {
    clear();
    setFound([]);
    setPhase('reading');
    doc.fields.forEach((f, i) => later(() => setFound((x) => [...x, f.key]), 500 + i * step));
    later(() => setPhase('done'), 700 + doc.fields.length * step);
  };
  const pick = (d: DocId) => {
    clear();
    setDocId(d);
    setFound([]);
    setPhase('idle');
  };
  const scanTop = phase === 'idle' ? 0 : phase === 'done' ? 100 : Math.min(96, (found.length / doc.fields.length) * 100 + 4);

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(80%_70%_at_0%_0%,#ffffff_0%,transparent_60%),radial-gradient(70%_70%_at_100%_100%,#93d1ff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm text-ink-soft">{c.sub}<FakeTag>{c.fake}</FakeTag></p>
            <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Segmented legend={c.pick} name="doc-pick" value={docId} onChange={pick} options={(['invoice', 'contract', 'delivery'] as DocId[]).map((d) => ({ value: d, label: c.docs[d] }))} className="min-w-[16rem] flex-1" />
          <button type="button" onClick={read} disabled={phase === 'reading'} className={cx(btn.primary, 'min-h-11')}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M10 2.5l1.7 4.3 4.3 1.7-4.3 1.7L10 14.5l-1.7-4.3L4 8.5l4.3-1.7z" fill="currentColor" /></svg>
            {phase === 'reading' ? c.reading : phase === 'done' ? c.again : c.read}
          </button>
        </div>
        <article aria-label={c.paper(c.docs[docId])} className="relative mx-auto w-full max-w-xl overflow-hidden rounded-md bg-white px-6 py-7 font-serif text-[13px] leading-relaxed text-ink shadow-[var(--shadow-float)] sm:px-9 sm:py-9 [font-family:ui-serif,Georgia,serif]">
          <p className="mb-5 font-sans text-xs font-bold tracking-[0.2em] text-ink-soft">{doc.title}</p>
          {doc.rows.map((r, i) => (
            <p key={`${docId}-${i}`} className={r.className}>
              {r.seg.map((s, k) =>
                typeof s === 'string' ? (
                  <span key={k}>{s}</span>
                ) : (
                  <mark
                    key={k}
                    className={cx(
                      'rounded-[3px] px-0.5 text-inherit transition-[background-color,box-shadow] duration-500',
                      found.includes(s.f) ? 'bg-brand-cyan/30' : 'bg-transparent',
                      current === s.f && 'shadow-[0_0_0_2px_var(--color-action)]',
                    )}
                  >
                    {s.t}
                  </mark>
                ),
              )}
            </p>
          ))}
          {phase !== 'idle' ? (
            <span
              aria-hidden
              className={cx('pointer-events-none absolute inset-x-0 h-14 -translate-y-1/2 bg-linear-to-b from-transparent via-brand-cyan/25 to-transparent transition-[top,opacity] ease-linear', phase === 'done' ? 'opacity-0 duration-700' : 'opacity-100')}
              style={{ top: `${scanTop}%`, transitionDuration: phase === 'reading' ? `${step}ms` : undefined }}
            />
          ) : null}
        </article>
      </div>

      <section className="glass glass-rim flex flex-col gap-3 self-start rounded-[1.6rem] p-5 lg:sticky lg:top-0" aria-labelledby="doc-out">
        <h3 id="doc-out" className="text-sm font-semibold text-ink">{c.extracted}</h3>
        {phase === 'idle' ? <p className="text-sm text-ink-soft">{c.waiting}</p> : null}
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" aria-live="polite">
          {doc.fields.filter((f) => found.includes(f.key)).map((f) => (
            <div key={`${docId}-${f.key}`} className="aero-pop rounded-xl bg-white/80 p-3">
              <dt className="flex justify-between gap-2 text-xs text-ink-faint">
                {f.label}
                <span className="tabular">{f.conf} % {c.confidence}</span>
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">{value(f.key)}</dd>
            </div>
          ))}
        </dl>
        {phase === 'done' ? (
          <div className="aero-pop rounded-2xl bg-navy p-4 text-white" role="status">
            <p className="text-xs text-sky-200">{c.classified}</p>
            <p className="font-semibold">{doc.kind}</p>
            <p className="mt-2 text-xs text-sky-200">{c.route}</p>
            <p className="font-medium">{doc.route}</p>
            <p className="mt-2 text-xs text-sky-200">{c.review}</p>
          </div>
        ) : null}
        <p className="text-xs text-ink-faint">{c.note}</p>
      </section>
    </div>
  );
}
