import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, PageHeader } from '@/components/admin/ui';
import { requireStaff } from '@/lib/admin-guard';
import { demoPosts } from '@/lib/demo/sales';
import { features } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PostEditor, type EditorPost } from '../editor';

export const metadata: Metadata = { title: 'Editor d’article' };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireStaff();
  let post: EditorPost | null = null;
  let siblings: { id: string; locale: string; status: string }[] = [];
  let reviewer: string | null = null;

  if (ctx.demo) {
    const p = demoPosts.find((x) => x.id === id);
    if (p) post = { ...p, locale: p.locale as 'ca' | 'es', category: p.category as EditorPost['category'], status: p.status as EditorPost['status'] };
  } else if (/^[0-9a-f-]{36}$/i.test(id)) {
    const db = await createSupabaseServerClient();
    const { data } = (await db
      ?.from('posts')
      .select('id, translation_group, locale, slug, category, title, excerpt, body_md, seo_title, seo_description, status, ai_assisted, reviewed_by, published_at')
      .eq('id', id)
      .maybeSingle()) ?? { data: null };
    post = (data as EditorPost | null) ?? null;
    if (post && db) {
      const { data: sib } = await db.from('posts').select('id, locale, status').eq('translation_group', post.translation_group).neq('id', post.id);
      siblings = sib ?? [];
      if (post.reviewed_by) {
        const { data: prof } = await db.from('profiles').select('full_name').eq('id', post.reviewed_by).maybeSingle();
        reviewer = prof?.full_name ?? null;
      }
    }
  }
  if (!post) notFound();

  return (
    <>
      <PageHeader
        title={post.title}
        description={`/${post.locale === 'es' ? 'es/' : ''}insights/${post.slug}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {siblings.map((s) => (
              <Link key={s.id} href={`/admin/insights/${s.id}`} className="text-sm text-electric-ink hover:underline">
                Versió {s.locale.toUpperCase()} ({s.status})
              </Link>
            ))}
            {post.ai_assisted ? <Badge tone="info">Amb IA</Badge> : null}
            {post.status === 'published' ? <Badge tone="success">Publicat{reviewer ? ` · revisat per ${reviewer}` : ''}</Badge> : null}
          </div>
        }
      />
      <PostEditor post={post} readOnly={ctx.demo} aiAvailable={features.ai} hasTranslation={siblings.length > 0} />
    </>
  );
}
