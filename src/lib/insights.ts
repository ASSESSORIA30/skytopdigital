import 'server-only';
import { unstable_cache } from 'next/cache';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { staticPosts, insightCategories, type InsightPost, type InsightCategory } from '@/content/insights';
import type { Locale } from '@/i18n/routing';

export const INSIGHTS_TAG = 'insights';

/** Published posts from the CMS (only status = published, which requires a human reviewer). */
const loadDbPosts = unstable_cache(
  async (): Promise<InsightPost[]> => {
    const db = createSupabaseAdminClient();
    if (!db) return [];
    const { data, error } = await db
      .from('posts')
      .select('translation_group, locale, slug, category, title, excerpt, body_md, seo_title, seo_description, published_at, updated_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(200);
    if (error || !data) return [];
    return data
      .filter((p) => (insightCategories as readonly string[]).includes(p.category))
      .map((p) => ({
        translationGroup: p.translation_group,
        locale: p.locale as Locale,
        slug: p.slug,
        category: p.category as InsightCategory,
        title: p.title,
        excerpt: p.excerpt,
        body: p.body_md,
        publishedAt: (p.published_at ?? p.updated_at).slice(0, 10),
        updatedAt: p.updated_at?.slice(0, 10),
        seoTitle: p.seo_title ?? undefined,
        seoDescription: p.seo_description ?? undefined,
      }));
  },
  ['insights'],
  { tags: [INSIGHTS_TAG], revalidate: 600 },
);

export async function listPosts(locale: Locale, category?: InsightCategory) {
  const db = await loadDbPosts();
  const all = [...db, ...staticPosts.filter((s) => !db.some((d) => d.locale === s.locale && d.slug === s.slug))];
  return all
    .filter((p) => p.locale === locale && (!category || p.category === category))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getPost(locale: Locale, slug: string) {
  return (await listPosts(locale)).find((p) => p.slug === slug) ?? null;
}

export async function getTranslation(post: InsightPost, locale: Locale) {
  const db = await loadDbPosts();
  return [...db, ...staticPosts].find((p) => p.translationGroup === post.translationGroup && p.locale === locale) ?? null;
}
