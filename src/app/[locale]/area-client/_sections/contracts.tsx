import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader, Panel, Table } from '@/components/admin/ui';
import { StatusBadge } from '../_components/status';
import { loadContracts, loadDocuments, signedUrls } from '../_lib/data';
import { formatDate, formatEuros } from '../_lib/format';
import type { SectionProps } from './types';

export async function ContractsSection({ ctx, locale }: SectionProps) {
  const t = await getTranslations('portal');
  const [contracts, documents] = await Promise.all([loadContracts(ctx), loadDocuments(ctx)]);
  const contractDocs = documents.filter((d) => d.kind === 'contract' || d.kind === 'proposal');
  const urls = await signedUrls(ctx, [
    ...contracts.map((c) => c.document_path).filter((p): p is string => Boolean(p)),
    ...contractDocs.map((d) => d.storage_path),
  ]);
  const download = (path: string | null, label: string) => {
    const url = path ? urls.get(path) : undefined;
    return url ? (
      <a href={url} className="inline-flex min-h-6 items-center text-electric-ink underline underline-offset-4">
        {t('common.download')}<span className="sr-only"> {label}</span>
      </a>
    ) : (
      <span className="text-mist">—</span>
    );
  };
  return (
    <>
      <PageHeader title={t('contracts.title')} description={t('contracts.description')} />
      {!contracts.length ? (
        <EmptyState title={t('contracts.empty')} />
      ) : (
        <Table head={[t('contracts.name'), t('contracts.status'), t('contracts.start'), t('contracts.minTerm'), t('contracts.monthly'), t('contracts.signed'), t('contracts.document')]}>
          {contracts.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3">{c.title}</td>
              <td className="px-4 py-3"><StatusBadge status={c.status} label={t(`status.contract.${c.status}`)} /></td>
              <td className="px-4 py-3">{formatDate(c.start_date, locale)}</td>
              <td className="px-4 py-3">{c.min_term_months ? t('contracts.months', { count: c.min_term_months }) : '—'}</td>
              <td className="tabular px-4 py-3">{formatEuros(c.monthly_net_cents, locale)} <span className="text-xs text-mist">{t('common.exclVat')}</span></td>
              <td className="px-4 py-3">{formatDate(c.signed_at, locale)}</td>
              <td className="px-4 py-3">{download(c.document_path, c.title)}</td>
            </tr>
          ))}
        </Table>
      )}
      {contractDocs.length ? (
        <Panel title={t('contracts.relatedDocs')} className="mt-6">
          <ul className="divide-y divide-line">
            {contractDocs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{d.name} <span className="text-xs text-mist">· {t(`status.docKind.${d.kind}`)} · {formatDate(d.created_at, locale)}</span></span>
                {download(d.storage_path, d.name)}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
