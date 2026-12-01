import type { MetadataRoute } from 'next';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { services } from '@/content/services';
import { projects } from '@/content/projects';
import { listPosts } from '@/lib/insights';

type Href = Parameters<typeof absoluteUrl>[0];

function entry(hrefFor: (l: Locale) => Href, priority: number, lastModified?: string): MetadataRoute.Sitemap[number] {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(hrefFor(l), l)]));
  return { url: absoluteUrl(hrefFor('ca'), 'ca'), lastModified: lastModified ?? new Date(), priority, alternates: { languages } };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics: [Href, number][] = [
    ['/', 1], ['/serveis', 0.9], ['/plans', 0.9], ['/configurador', 0.9], ['/projectes', 0.7], ['/insights', 0.7],
    ['/nosaltres', 0.6], ['/contacte', 0.6], ['/avis-legal', 0.2], ['/privadesa', 0.2], ['/cookies', 0.2], ['/condicions', 0.3],
  ];
  const out = statics.map(([href, p]) => entry(() => href, p));
  for (const s of services) out.push(entry((l) => ({ pathname: '/serveis/[slug]', params: { slug: s.slug[l] } }), 0.8));
  // Only published cases are indexed.
  for (const p of projects.filter((x) => x.status !== 'pending')) out.push(entry(() => ({ pathname: '/projectes/[slug]', params: { slug: p.slug } }), 0.6));
  for (const locale of routing.locales) {
    for (const post of await listPosts(locale)) {
      out.push({ url: absoluteUrl({ pathname: '/insights/[slug]', params: { slug: post.slug } }, locale), lastModified: post.updatedAt ?? post.publishedAt, priority: 0.6 });
    }
  }
  return out;
}
