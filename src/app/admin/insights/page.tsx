import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, buttonClass, cx, EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { requireStaff } from '@/lib/admin-guard';
import { demoPosts } from '@/lib/demo/sales';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CATEGORY_LABEL } from './shared';

export const metadata: Metadata = { title: 'Insights (blog)' };

const STATUSES = [
  { key: 'all', label: 'Tots' },
  { key: 'draft', label: 'Esborranys' },
  { key: 'review', label: 'En revisió' },
  { key: 'published', label: 'Publicats' },
  { key: 'archived', label: 'Arxivats' },
] as const;
const tone = { draft: 'neutral', review: 'warning', published: 'success', archived: 'neutral' } as const;
const statusLabel = { draft: 'Esborrany', review: 'En revisió', published: 'Publicat', archived: 'Arxivat' } as const;

type Row = (typeof demoPosts)[number];

export default async function InsightsList({ searchParams }: { searchParams: Promise<{ estat?: string }> }) {
  const ctx = await requireStaff();
  const { estat } = await searchParams;
  const filter = STATUSES.some((s) => s.key === estat) ? (estat as (typeof STATUSES)[number]['key']) : 'all';

  let posts: Row[] = [];
  if (ctx.demo) {
    posts = demoPosts;
  } else {
    const db = await createSupabaseServerClient();
    const { data } = (await db
      ?.from('posts')
      .select('id, translation_group, locale, slug, category, title, excerpt, body_md, seo_title, seo_description, status, ai_assisted, reviewed_by, published_at, updated_at')
      .order('updated_at', { ascending: false })
      .limit(300)) ?? { data: null };
    posts = (data as Row[] | null) ?? [];
  }
  const groups = new Map<string, string[]>();
  for (const p of posts) groups.set(p.translation_group, [...(groups.get(p.translation_group) ?? []), p.locale]);
  const shown = filter === 'all' ? posts : posts.filter((p) => p.status === filter);
  const fmt = new Intl.DateTimeFormat('ca-ES', { dateStyle: 'medium', timeZone: 'Europe/Madrid' });

  return (
    <>
      <PageHeader
        title="Insights (blog)"
        description="Articles en català i castellà. La IA pot proposar esquemes, redactar, traduir i revisar el SEO, però només una persona pot publicar."
        actions={
          ctx.demo ? null : (
            <Link href="/admin/insights/nou" className={buttonClass('primary')}>
              Nou article
            </Link>
          )
        }
      />
      <nav aria-label="Filtra per estat" className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s.key}
            href={s.key === 'all' ? '/admin/insights' : `/admin/insights?estat=${s.key}`}
            aria-current={filter === s.key ? 'page' : undefined}
            className={cx('rounded-full border px-3 py-1 text-sm', filter === s.key ? 'border-electric/40 bg-sky-100 font-medium text-electric-ink' : 'border-line-strong text-mist hover:text-ice')}
          >
            {s.label} <span className="tabular text-xs">({s.key === 'all' ? posts.length : posts.filter((p) => p.status === s.key).length})</span>
          </Link>
        ))}
      </nav>
      {shown.length === 0 ? (
        <EmptyState title="Cap article en aquest estat">Crea’n un de nou o canvia el filtre.</EmptyState>
      ) : (
        <Table head={['Títol', 'Idioma', 'Categoria', 'Estat', 'Traducció', 'Actualitzat']}>
          {shown.map((p) => {
            const other = p.locale === 'ca' ? 'es' : 'ca';
            const hasOther = groups.get(p.translation_group)?.includes(other);
            return (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <Link href={`/admin/insights/${p.id}`} className="font-medium text-ice hover:text-electric-ink">
                    {p.title}
                  </Link>
                  <span className="block text-xs text-mist-600">/{p.slug}</span>
                </td>
                <td className="px-4 py-3 uppercase">{p.locale}</td>
                <td className="px-4 py-3 text-mist">{CATEGORY_LABEL[p.category as keyof typeof CATEGORY_LABEL] ?? p.category}</td>
                <td className="px-4 py-3">
                  <span className="flex flex-wrap gap-1">
                    <Badge tone={tone[p.status as keyof typeof tone] ?? 'neutral'}>{statusLabel[p.status as keyof typeof statusLabel] ?? p.status}</Badge>
                    {p.ai_assisted ? <Badge tone="info">Amb IA</Badge> : null}
                  </span>
                </td>
                <td className="px-4 py-3">{hasOther ? <Badge tone="success">{other.toUpperCase()} ✓</Badge> : <Badge tone="warning">Falta {other.toUpperCase()}</Badge>}</td>
                <td className="px-4 py-3 text-mist">{fmt.format(new Date(p.updated_at))}</td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
