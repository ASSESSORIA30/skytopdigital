'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PUBLISH_CHECKLIST } from './shared';
import { aiDraft, aiOutline, aiSeoReview, aiTranslate, CATEGORIES, slugify, type PostFields } from './ai';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const fields = z.object({
  locale: z.enum(['ca', 'es']),
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(100).regex(SLUG_RE, 'Slug: només minúscules, números i guions'),
  category: z.enum(CATEGORIES),
  excerpt: z.string().trim().max(300).default(''),
  body_md: z.string().max(60_000).default(''),
  seo_title: z.string().trim().max(70).default(''),
  seo_description: z.string().trim().max(170).default(''),
});

export type EditorResult =
  | { ok: true; message: string; fields?: Partial<PostFields>; notes?: string[]; redirectTo?: string }
  | { ok: false; message: string };

async function db() {
  const client = await createSupabaseServerClient();
  if (!client) throw new Error('Supabase no configurat');
  return client;
}

function readFields(form: FormData): PostFields {
  const raw = Object.fromEntries(['locale', 'title', 'slug', 'category', 'excerpt', 'body_md', 'seo_title', 'seo_description'].map((k) => [k, form.get(k) ?? '']));
  if (!raw.slug && typeof raw.title === 'string') raw.slug = slugify(raw.title);
  const r = fields.safeParse(raw);
  if (!r.success) throw new Error(r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · '));
  return r.data as PostFields;
}

const toRow = (f: PostFields) => ({
  locale: f.locale,
  title: f.title,
  slug: f.slug,
  category: f.category,
  excerpt: f.excerpt,
  body_md: f.body_md,
  seo_title: f.seo_title || null,
  seo_description: f.seo_description || null,
});

const errMsg = (e: unknown) => {
  const m = e instanceof Error ? e.message : 'Error';
  return m.includes('duplicate key') ? 'Ja existeix un article amb aquest slug en aquest idioma.' : m;
};

export async function createPost(_prev: EditorResult | null, form: FormData): Promise<EditorResult> {
  let id: string;
  try {
    const user = await assertStaffWrite();
    const f = readFields(form);
    const { data, error } = await (await db())
      .from('posts')
      .insert({ ...toRow(f), status: 'draft', author_id: user.id })
      .select('id')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'insert_failed');
    id = data.id;
  } catch (e) {
    return { ok: false, message: errMsg(e) };
  }
  revalidatePath('/admin/insights');
  redirect(`/admin/insights/${id}`);
}

/** Saves the form. A published post that is edited goes back to review (and loses its reviewer). */
export async function savePost(id: string, _prev: EditorResult | null, form: FormData): Promise<EditorResult> {
  try {
    await assertStaffWrite();
    const f = readFields(form);
    const client = await db();
    const { data: current } = await client.from('posts').select('status').eq('id', id).single();
    const patch: Record<string, unknown> = toRow(f);
    if (current?.status === 'published') Object.assign(patch, { status: 'review', reviewed_by: null });
    const { error } = await client.from('posts').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    revalidatePath(`/admin/insights/${id}`);
    return { ok: true, message: current?.status === 'published' ? 'Desat. L’article ha tornat a revisió.' : 'Desat.' };
  } catch (e) {
    return { ok: false, message: errMsg(e) };
  }
}

const aiAction = z.enum(['outline', 'draft', 'translate', 'seo']);

/**
 * AI assistant. Outputs land in the draft (saved immediately with `ai_assisted = true`) and never
 * change the publication status. A translation creates/updates the sibling post (same translation group).
 */
export async function runAiAction(id: string, _prev: EditorResult | null, form: FormData): Promise<EditorResult> {
  try {
    const user = await assertStaffWrite();
    const action = aiAction.parse(form.get('ai_action'));
    const f = readFields(form);
    const client = await db();
    const { data: post } = await client.from('posts').select('id, status, translation_group').eq('id', id).single();
    if (!post) throw new Error('Article no trobat');
    const draftPatch = (extra: Record<string, unknown>) => ({
      ...toRow(f),
      ...extra,
      ai_assisted: true,
      ...(post.status === 'published' ? { status: 'review', reviewed_by: null } : {}),
    });

    if (action === 'outline') {
      const outline = await aiOutline(f);
      const body_md = f.body_md.trim() ? `${outline}\n\n---\n\n${f.body_md}` : outline;
      await client.from('posts').update(draftPatch({ body_md })).eq('id', id);
      revalidatePath(`/admin/insights/${id}`);
      return { ok: true, message: 'Esquema afegit al principi de l’esborrany.', fields: { body_md } };
    }
    if (action === 'draft') {
      const out = await aiDraft(f);
      const patch = { body_md: out.body_md, excerpt: f.excerpt || out.excerpt.slice(0, 300) };
      await client.from('posts').update(draftPatch(patch)).eq('id', id);
      revalidatePath(`/admin/insights/${id}`);
      return { ok: true, message: 'Esborrany redactat. Revisa’l sencer: marca i verifica les [DADA PENDENT].', fields: patch };
    }
    if (action === 'seo') {
      const out = await aiSeoReview(f);
      const patch = { seo_title: out.seo_title, seo_description: out.seo_description };
      await client.from('posts').update(draftPatch(patch)).eq('id', id);
      revalidatePath(`/admin/insights/${id}`);
      return { ok: true, message: 'Revisió SEO feta. Camps SEO actualitzats.', fields: patch, notes: out.notes };
    }

    // translate
    const target = f.locale === 'ca' ? 'es' : 'ca';
    await client.from('posts').update(toRow(f)).eq('id', id);
    const tr = await aiTranslate(f, target);
    const { data: sibling } = await client
      .from('posts')
      .select('id, status')
      .eq('translation_group', post.translation_group)
      .eq('locale', target)
      .maybeSingle();
    let slug = SLUG_RE.test(tr.slug) ? tr.slug : slugify(tr.title);
    const { data: clash } = await client.from('posts').select('id').eq('locale', target).eq('slug', slug).maybeSingle();
    if (clash && clash.id !== sibling?.id) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const row = {
      locale: target,
      title: tr.title.slice(0, 160),
      slug,
      category: f.category,
      excerpt: tr.excerpt.slice(0, 300),
      body_md: tr.body_md,
      seo_title: tr.seo_title.slice(0, 70) || null,
      seo_description: tr.seo_description.slice(0, 170) || null,
      ai_assisted: true,
    };
    let siblingId = sibling?.id as string | undefined;
    if (sibling) {
      const { error } = await client
        .from('posts')
        .update({ ...row, ...(sibling.status === 'published' ? { status: 'review', reviewed_by: null } : {}) })
        .eq('id', sibling.id);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await client
        .from('posts')
        .insert({ ...row, translation_group: post.translation_group, status: 'draft', author_id: user.id })
        .select('id')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'insert_failed');
      siblingId = data.id;
    }
    revalidatePath('/admin/insights');
    return {
      ok: true,
      message: `Traducció ${target === 'es' ? 'al castellà' : 'al català'} desada com a esborrany. Cal revisar-la abans de publicar.`,
      redirectTo: `/admin/insights/${siblingId}`,
    };
  } catch (e) {
    return { ok: false, message: errMsg(e) };
  }
}

export async function setPostStatus(id: string, _prev: EditorResult | null, form: FormData): Promise<EditorResult> {
  try {
    await assertStaffWrite();
    const status = z.enum(['draft', 'review', 'archived']).parse(form.get('status'));
    const { error } = await (await db()).from('posts').update({ status, reviewed_by: null }).eq('id', id);
    if (error) throw new Error(error.message);
    revalidatePath(`/admin/insights/${id}`);
    revalidatePath('/admin/insights');
    revalidatePath('/[locale]/insights', 'layout');
    return { ok: true, message: status === 'review' ? 'Enviat a revisió.' : status === 'archived' ? 'Arxivat.' : 'Tornat a esborrany.' };
  } catch (e) {
    return { ok: false, message: errMsg(e) };
  }
}


/** Human publication: requires the full checklist; sets `reviewed_by` to the current user (DB constraint). */
export async function publishPost(id: string, _prev: EditorResult | null, form: FormData): Promise<EditorResult> {
  try {
    const user = await assertStaffWrite();
    const missing = PUBLISH_CHECKLIST.filter((c) => form.get(`check_${c.key}`) !== 'on');
    if (missing.length) return { ok: false, message: 'Cal marcar tots els punts de la llista de comprovació.' };
    const client = await db();
    const { data: post } = await client.from('posts').select('status, title, slug, excerpt, body_md, seo_title, seo_description, published_at').eq('id', id).single();
    if (!post) throw new Error('Article no trobat');
    if (post.status !== 'review') return { ok: false, message: 'Envia l’article a revisió abans de publicar-lo.' };
    if (/\[DADA PENDENT|\[DATO PENDIENTE/i.test(post.body_md)) return { ok: false, message: 'Encara hi ha marques [DADA PENDENT] al text.' };
    if (post.body_md.trim().length < 300) return { ok: false, message: 'El cos és massa curt per publicar.' };
    if (!post.excerpt || !post.seo_title || !post.seo_description) return { ok: false, message: 'Falten l’extracte o els camps SEO. Desa’ls abans de publicar.' };
    const { error } = await client
      .from('posts')
      .update({ status: 'published', reviewed_by: user.id, published_at: post.published_at ?? new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message);
    revalidatePath(`/admin/insights/${id}`);
    revalidatePath('/admin/insights');
    revalidatePath('/[locale]/insights', 'layout');
    return { ok: true, message: 'Publicat. Revisió humana registrada.' };
  } catch (e) {
    return { ok: false, message: errMsg(e) };
  }
}
