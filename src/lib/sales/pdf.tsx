import 'server-only';
import { Document, Link, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { symbolPaths, wordmark } from '@/components/brand/logo-data';
import type { Catalog } from '@/lib/catalog/types';
import { formatEuros, type Quote } from '@/lib/pricing/engine';

export interface ProposalPdfData {
  locale: 'ca' | 'es';
  number: string | null;
  issuedAt: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  contact: { name: string; company?: string | null; email?: string | null; website?: string | null };
  summary?: string | null;
  quote: Quote;
  catalog: Catalog;
  acceptUrl?: string | null;
}

const L = {
  ca: {
    proposal: 'Proposta comercial',
    draft: 'Proposta personalitzada (orientativa)',
    number: 'Número',
    date: 'Data',
    valid: 'Vàlida fins al',
    for: 'Per a',
    needs: 'Resum de necessitats',
    services: 'Serveis recomanats',
    service: 'Servei',
    monthly: 'Mensual',
    base: 'Quota base',
    extra: 'addicionals',
    from: 'des de',
    custom: 'Pressupost personalitzat',
    includes: 'Inclou',
    limits: 'Límits',
    net: 'Total mensual sense IVA',
    discount: 'Descompte',
    vat: 'IVA',
    total: 'Total mensual amb IVA',
    minTerm: 'Permanència mínima',
    months: 'mesos',
    noTerm: 'Sense permanència',
    indicative: 'Hi ha serveis amb preu “des de” o pressupost personalitzat: l’import és orientatiu i el confirmarem per escrit abans de començar.',
    conditions: 'Condicions',
    accept: 'Acceptar la proposta en línia',
    acceptHint: 'Pots revisar-la i acceptar-la digitalment en aquest enllaç:',
    noAccept: 'Aquesta és una estimació generada pel configurador. Per rebre la proposta formal amb enllaç d’acceptació, envia la sol·licitud des del configurador o escriu-nos a hola@skytopdigital.com.',
    human: 'Les condicions finals les confirma sempre una persona de l’equip de SkyTopDigital.',
    page: 'Pàgina',
  },
  es: {
    proposal: 'Propuesta comercial',
    draft: 'Propuesta personalizada (orientativa)',
    number: 'Número',
    date: 'Fecha',
    valid: 'Válida hasta el',
    for: 'Para',
    needs: 'Resumen de necesidades',
    services: 'Servicios recomendados',
    service: 'Servicio',
    monthly: 'Mensual',
    base: 'Cuota base',
    extra: 'adicionales',
    from: 'desde',
    custom: 'Presupuesto personalizado',
    includes: 'Incluye',
    limits: 'Límites',
    net: 'Total mensual sin IVA',
    discount: 'Descuento',
    vat: 'IVA',
    total: 'Total mensual con IVA',
    minTerm: 'Permanencia mínima',
    months: 'meses',
    noTerm: 'Sin permanencia',
    indicative: 'Hay servicios con precio “desde” o presupuesto personalizado: el importe es orientativo y lo confirmaremos por escrito antes de empezar.',
    conditions: 'Condiciones',
    accept: 'Aceptar la propuesta en línea',
    acceptHint: 'Puedes revisarla y aceptarla digitalmente en este enlace:',
    noAccept: 'Esta es una estimación generada por el configurador. Para recibir la propuesta formal con enlace de aceptación, envía la solicitud desde el configurador o escríbenos a hola@skytopdigital.com.',
    human: 'Las condiciones finales las confirma siempre una persona del equipo de SkyTopDigital.',
    page: 'Página',
  },
} as const;

// SKYTOP AERO palette (ink, navy, electric-ink, sky-50…), aligned with the web tokens.
const C = { night: '#0a1a3a', navy: '#001852', electric: '#0a5fb0', cyan: '#31c8ff', mist: '#56657f', line: '#dbe6f3', soft: '#eef7ff' };

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 44, fontSize: 9.5, fontFamily: 'Helvetica', color: C.night, lineHeight: 1.45 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 14, marginBottom: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { textAlign: 'right', fontSize: 8.5, color: C.mist },
  h1: { fontSize: 20, lineHeight: 1.25, fontFamily: 'Helvetica-Bold', color: C.navy, marginBottom: 6 },
  h2: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: C.navy, marginTop: 18, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6 },
  muted: { color: C.mist },
  box: { backgroundColor: C.soft, borderRadius: 4, padding: 10 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 7 },
  th: { flexDirection: 'row', borderBottomWidth: 1.5, borderBottomColor: C.navy, paddingBottom: 4, fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: C.navy },
  colName: { flex: 1, paddingRight: 8 },
  colAmt: { width: 90, textAlign: 'right' },
  bold: { fontFamily: 'Helvetica-Bold' },
  small: { fontSize: 8, color: C.mist },
  totals: { marginTop: 8, marginLeft: 'auto', width: 240 },
  totRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  grand: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, marginTop: 4, borderTopWidth: 1.5, borderTopColor: C.navy, fontFamily: 'Helvetica-Bold', fontSize: 11, color: C.navy },
  bullet: { flexDirection: 'row', marginBottom: 2 },
  footer: { position: 'absolute', bottom: 24, left: 44, right: 44, flexDirection: 'row', justifyContent: 'space-between', fontSize: 7.5, color: C.mist },
  link: { color: C.electric, textDecoration: 'none' },
});

function Logo() {
  return (
    <View style={s.brand}>
      <Svg width={26} height={26} viewBox="0 0 960 960">
        <Path d={symbolPaths.peak} fill="#1aa9fa" />
        <Path d={symbolPaths.base} fill="#012160" />
        <Path d={symbolPaths.crease} fill="#001a55" fillOpacity={0.55} />
        <Path d={symbolPaths.core} fill="#0a4fa3" />
        <Path d={symbolPaths.ribbon} fill="#cfefff" />
      </Svg>
      <Svg width={88} height={36} viewBox={wordmark.viewBox}>
        <Path d={wordmark.sky} fill={C.electric} />
        <Path d={wordmark.top} fill={C.navy} />
        <Path d={wordmark.digital} fill={C.navy} />
      </Svg>
    </View>
  );
}

const fmtDate = (iso: string, locale: 'ca' | 'es') =>
  new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

export function ProposalDocument({ data }: { data: ProposalPdfData }) {
  const t = L[data.locale];
  const lc = data.locale;
  const q = data.quote;
  const eur = (c: number) => formatEuros(c, lc);
  const byId = new Map(data.catalog.products.map((p) => [p.id, p]));
  return (
    <Document title={`${t.proposal}${data.number ? ` ${data.number}` : ''}`} author="SkyTopDigital" language={lc}>
      <Page size="A4" style={s.page}>
        <View style={s.header} fixed>
          <Logo />
          <View style={s.meta}>
            {data.number ? <Text>{t.number}: {data.number}</Text> : <Text>{t.draft}</Text>}
            <Text>{t.date}: {fmtDate(data.issuedAt, lc)}</Text>
            <Text>{t.valid} {fmtDate(data.validUntil, lc)}</Text>
          </View>
        </View>

        <Text style={s.h1}>{t.proposal}</Text>
        <Text style={s.muted}>
          {t.for}: {data.contact.company ? `${data.contact.company} · ` : ''}
          {data.contact.name}
          {data.contact.email ? ` · ${data.contact.email}` : ''}
          {data.contact.website ? ` · ${data.contact.website}` : ''}
        </Text>

        {data.summary ? (
          <>
            <Text style={s.h2}>{t.needs}</Text>
            <View style={s.box}>
              <Text>{data.summary}</Text>
            </View>
          </>
        ) : null}

        <Text style={s.h2}>{t.services}</Text>
        <View style={s.th}>
          <Text style={s.colName}>{t.service}</Text>
          <Text style={s.colAmt}>{t.monthly}</Text>
        </View>
        {q.lines.map((line) => {
          const product = byId.get(line.productId);
          return (
            <View key={line.productId} style={s.row} wrap={false}>
              <View style={s.colName}>
                <Text style={s.bold}>{line.name[lc]}</Text>
                {product ? <Text style={s.small}>{product.summary[lc]}</Text> : null}
                {product?.includes[lc].length ? (
                  <Text style={s.small}>
                    {t.includes}: {product.includes[lc].join(' · ')}
                  </Text>
                ) : null}
                {product?.limits.length ? (
                  <Text style={s.small}>
                    {t.limits}: {product.limits.map((l) => l.label[lc]).join(' · ')}
                  </Text>
                ) : null}
                {line.extras.map((e) => (
                  <Text key={e.key} style={s.small}>
                    + {e.quantity} {e.label[lc]} {t.extra} × {eur(e.unitPriceCents)} = {eur(e.totalCents)}
                  </Text>
                ))}
                {line.minTermMonths > 0 ? (
                  <Text style={s.small}>
                    {t.minTerm}: {line.minTermMonths} {t.months}
                  </Text>
                ) : null}
              </View>
              <Text style={s.colAmt}>
                {line.requiresCustomQuote ? t.custom : `${line.priceIsFrom ? `${t.from} ` : ''}${eur(line.monthlyCents)}`}
              </Text>
            </View>
          );
        })}

        <View style={s.totals} wrap={false}>
          {q.discount ? (
            <View style={s.totRow}>
              <Text>
                {t.discount} ({q.discount.percent}%)
              </Text>
              <Text>−{eur(q.discount.cents)}</Text>
            </View>
          ) : null}
          <View style={s.totRow}>
            <Text>{t.net}</Text>
            <Text style={s.bold}>{eur(q.netCents)}</Text>
          </View>
          <View style={s.totRow}>
            <Text>
              {t.vat} ({Math.round(q.vatRate * 100)}%)
            </Text>
            <Text>{eur(q.vatCents)}</Text>
          </View>
          <View style={s.grand}>
            <Text>{t.total}</Text>
            <Text>{eur(q.totalCents)}</Text>
          </View>
          <Text style={[s.small, { marginTop: 4, textAlign: 'right' }]}>
            {q.minTermMonths > 0 ? `${t.minTerm}: ${q.minTermMonths} ${t.months}` : t.noTerm}
          </Text>
        </View>
        {q.indicative ? <Text style={[s.small, { marginTop: 8 }]}>{t.indicative}</Text> : null}

        <Text style={s.h2}>{t.conditions}</Text>
        {data.catalog.terms.notes[lc].map((n, i) => (
          <View key={i} style={s.bullet}>
            <Text style={{ width: 10 }}>·</Text>
            <Text style={{ flex: 1 }}>{n}</Text>
          </View>
        ))}
        <View style={s.bullet}>
          <Text style={{ width: 10 }}>·</Text>
          <Text style={{ flex: 1 }}>
            {t.valid} {fmtDate(data.validUntil, lc)}. {t.human}
          </Text>
        </View>

        <View style={[s.box, { marginTop: 16 }]} wrap={false}>
          {data.acceptUrl ? (
            <>
              <Text style={s.bold}>{t.accept}</Text>
              <Text>{t.acceptHint}</Text>
              <Link src={data.acceptUrl} style={s.link}>
                {data.acceptUrl}
              </Link>
            </>
          ) : (
            <Text>{t.noAccept}</Text>
          )}
        </View>

        <View style={s.footer} fixed>
          <Text>SkyTopDigital · skytopdigital.com · hola@skytopdigital.com</Text>
          <Text render={({ pageNumber, totalPages }) => `${t.page} ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderProposalPdf(data: ProposalPdfData): Promise<Buffer> {
  return renderToBuffer(<ProposalDocument data={data} />);
}

export function pdfResponse(buf: Buffer, filename: string, download = true) {
  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${filename.replace(/[^\w.-]/g, '_')}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
