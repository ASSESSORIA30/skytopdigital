import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader, Panel, Table } from '@/components/admin/ui';
import { UploadForm } from '../_components/portal-forms';
import { loadDocuments, signedUrls } from '../_lib/data';
import { formatBytes, formatDate } from '../_lib/format';
import type { SectionProps } from './types';

export async function DocumentsSection({ ctx, locale }: SectionProps) {
  const t = await getTranslations('portal');
  const documents = await loadDocuments(ctx);
  const urls = await signedUrls(ctx, documents.map((d) => d.storage_path));
  return (
    <>
      <PageHeader title={t('documents.title')} description={t('documents.description')} />
      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <Panel title={t('documents.uploadTitle')}>
          <UploadForm clientId={ctx.mode === 'live' ? ctx.clientId : ''} disabled={ctx.mode === 'demo'} />
        </Panel>
        {!documents.length ? (
          <EmptyState title={t('documents.empty')} />
        ) : (
          <Table head={[t('documents.name'), t('documents.kind'), t('documents.size'), t('documents.date'), t('documents.action')]}>
            {documents.map((d) => {
              const url = urls.get(d.storage_path);
              return (
                <tr key={d.id}>
                  <td className="max-w-xs truncate px-4 py-3" title={d.name}>{d.name}</td>
                  <td className="px-4 py-3">{t(`status.docKind.${d.kind}`)}</td>
                  <td className="tabular px-4 py-3">{formatBytes(d.size_bytes, locale)}</td>
                  <td className="px-4 py-3">{formatDate(d.created_at, locale)}</td>
                  <td className="px-4 py-3">
                    {url ? (
                      <a href={url} className="inline-flex min-h-6 items-center text-electric-ink underline underline-offset-4">
                        {t('common.download')}<span className="sr-only"> {d.name}</span>
                      </a>
                    ) : (
                      <span className="text-mist">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </div>
    </>
  );
}
