'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useState } from 'react';
import { Button, Field, Panel, inputClass } from '@/components/admin/ui';
import { createPost, publishPost, runAiAction, savePost, setPostStatus, type EditorResult } from './actions';
import { CATEGORIES, CATEGORY_LABEL, PUBLISH_CHECKLIST } from './shared';

export interface EditorPost {
  id: string;
  translation_group: string;
  locale: 'ca' | 'es';
  slug: string;
  category: (typeof CATEGORIES)[number];
  title: string;
  excerpt: string;
  body_md: string;
  seo_title: string | null;
  seo_description: string | null;
  status: 'draft' | 'review' | 'published' | 'archived';
  ai_assisted: boolean;
  reviewed_by: string | null;
  published_at: string | null;
}

function Result({ r }: { r: EditorResult | null }) {
  if (!r) return null;
  return (
    <div role="status" className={`rounded-md border px-3 py-2 text-sm ${r.ok ? 'border-success/40 text-success' : 'border-danger/40 text-danger'}`}>
      <p>{r.message}</p>
      {r.ok && r.notes?.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-mist">
          {r.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Counter({ value, ideal }: { value: string; ideal: [number, number] }) {
  const n = value.length;
  const ok = n >= ideal[0] && n <= ideal[1];
  return (
    <span className={ok ? 'text-success' : 'text-mist-600'}>
      {n} caràcters (ideal {ideal[0]}–{ideal[1]})
    </span>
  );
}

export function NewPostForm() {
  const [state, action, pending] = useActionState(createPost, null);
  return (
    <form action={action} className="grid max-w-2xl gap-4">
      <Field label="Títol">
        <input name="title" required minLength={3} maxLength={160} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Idioma">
          <select name="locale" className={inputClass} defaultValue="ca">
            <option value="ca">Català</option>
            <option value="es">Castellà</option>
          </select>
        </Field>
        <Field label="Categoria">
          <select name="category" className={inputClass} defaultValue="web-design">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Slug (opcional)" hint="Si el deixes buit, es genera a partir del títol.">
        <input name="slug" maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} />
      </Field>
      <Field label="Notes o idea inicial (opcional)" hint="Pots escriure aquí les idees; l’assistent les farà servir per proposar l’esquema.">
        <textarea name="body_md" rows={6} className={inputClass} />
      </Field>
      <Result r={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Creant…' : 'Crea l’esborrany'}
        </Button>
      </div>
    </form>
  );
}

export function PostEditor({ post, readOnly, aiAvailable, hasTranslation }: { post: EditorPost; readOnly: boolean; aiAvailable: boolean; hasTranslation: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState({
    title: post.title,
    slug: post.slug,
    category: post.category,
    excerpt: post.excerpt,
    body_md: post.body_md,
    seo_title: post.seo_title ?? '',
    seo_description: post.seo_description ?? '',
  });
  const set = (k: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const [saveState, saveAction, saving] = useActionState((prev: EditorResult | null, fd: FormData) => savePost(post.id, prev, fd), null);
  const [aiState, aiAction, aiPending] = useActionState(async (prev: EditorResult | null, fd: FormData) => {
    const r = await runAiAction(post.id, prev, fd);
    if (r.ok && r.fields) setValues((v) => ({ ...v, ...r.fields }));
    if (r.ok && r.redirectTo) router.push(r.redirectTo);
    else router.refresh();
    return r;
  }, null);
  const [statusState, statusAction, statusPending] = useActionState(async (prev: EditorResult | null, fd: FormData) => {
    const r = await setPostStatus(post.id, prev, fd);
    router.refresh();
    return r;
  }, null);
  const [pubState, pubAction, publishing] = useActionState(async (prev: EditorResult | null, fd: FormData) => {
    const r = await publishPost(post.id, prev, fd);
    router.refresh();
    return r;
  }, null);

  const busy = saving || aiPending || statusPending || publishing;
  const otherLang = post.locale === 'ca' ? 'castellà' : 'català';
  const disabled = readOnly || busy;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <form action={saveAction} className="grid gap-4" aria-busy={busy}>
        <input type="hidden" name="locale" value={post.locale} />
        <Field label="Títol">
          <input name="title" value={values.title} onChange={set('title')} required maxLength={160} className={inputClass} disabled={readOnly} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Slug" hint="Minúscules, números i guions.">
            <input name="slug" value={values.slug} onChange={set('slug')} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} className={inputClass} disabled={readOnly} />
          </Field>
          <Field label="Categoria">
            <select name="category" value={values.category} onChange={set('category')} className={inputClass} disabled={readOnly}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Extracte" hint="1-2 frases per a la llista del blog.">
          <textarea name="excerpt" value={values.excerpt} onChange={set('excerpt')} rows={2} maxLength={300} className={inputClass} disabled={readOnly} />
        </Field>
        <Field label="Cos (Markdown)" hint="Sense H1: el títol ja ho és. Fes servir ## i ###.">
          <textarea name="body_md" value={values.body_md} onChange={set('body_md')} rows={24} className={`${inputClass} font-mono text-[13px] leading-relaxed`} disabled={readOnly} />
        </Field>
        <fieldset className="grid gap-4 rounded-lg border border-line p-4">
          <legend className="px-1 text-sm font-semibold">SEO ({post.locale.toUpperCase()})</legend>
          <Field label="Títol SEO">
            <input name="seo_title" value={values.seo_title} onChange={set('seo_title')} maxLength={70} className={inputClass} disabled={readOnly} />
          </Field>
          <p className="-mt-3 text-xs">
            <Counter value={values.seo_title} ideal={[45, 60]} />
          </p>
          <Field label="Meta descripció">
            <textarea name="seo_description" value={values.seo_description} onChange={set('seo_description')} rows={2} maxLength={170} className={inputClass} disabled={readOnly} />
          </Field>
          <p className="-mt-3 text-xs">
            <Counter value={values.seo_description} ideal={[130, 155]} />
          </p>
        </fieldset>
        <Result r={saveState} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={disabled}>
            {saving ? 'Desant…' : 'Desa'}
          </Button>
        </div>

        <Panel title="Assistent d’IA">
          <p className="mb-3 text-sm text-mist">
            Els resultats es guarden a l’esborrany i l’article queda marcat com a “amb IA”. Res es publica sense revisió humana.
            {!aiAvailable ? ' La IA no està configurada en aquest entorn.' : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="secondary" name="ai_action" value="outline" formAction={aiAction} disabled={disabled || !aiAvailable}>
              Proposar esquema
            </Button>
            <Button type="submit" variant="secondary" name="ai_action" value="draft" formAction={aiAction} disabled={disabled || !aiAvailable}>
              Redactar esborrany
            </Button>
            <Button type="submit" variant="secondary" name="ai_action" value="translate" formAction={aiAction} disabled={disabled || !aiAvailable}>
              Traduir al {otherLang}
            </Button>
            <Button type="submit" variant="secondary" name="ai_action" value="seo" formAction={aiAction} disabled={disabled || !aiAvailable}>
              Revisar SEO
            </Button>
          </div>
          {aiPending ? (
            <p role="status" className="mt-3 text-sm text-mist">
              L’assistent està treballant… pot trigar fins a un minut.
            </p>
          ) : null}
          <div className="mt-3">
            <Result r={aiState} />
          </div>
        </Panel>
      </form>

      <aside className="grid content-start gap-6">
        <Panel title="Estat">
          <p className="mb-3 text-sm">
            Estat actual: <strong>{{ draft: 'Esborrany', review: 'En revisió', published: 'Publicat', archived: 'Arxivat' }[post.status]}</strong>
          </p>
          <form action={statusAction} className="flex flex-wrap gap-2">
            {post.status !== 'review' && post.status !== 'published' ? (
              <Button type="submit" name="status" value="review" variant="secondary" disabled={disabled}>
                Envia a revisió
              </Button>
            ) : null}
            {post.status !== 'draft' ? (
              <Button type="submit" name="status" value="draft" variant="ghost" disabled={disabled}>
                {post.status === 'published' ? 'Despublica' : 'Torna a esborrany'}
              </Button>
            ) : null}
            {post.status !== 'archived' ? (
              <Button type="submit" name="status" value="archived" variant="ghost" disabled={disabled}>
                Arxiva
              </Button>
            ) : null}
          </form>
          <div className="mt-3">
            <Result r={statusState} />
          </div>
        </Panel>

        {post.status === 'review' ? (
          <Panel title="Publicar (revisió humana)">
            <form action={pubAction} className="grid gap-3">
              <p className="text-sm text-mist">Es publica la darrera versió desada. Confirma cada punt:</p>
              {PUBLISH_CHECKLIST.map((c) => (
                <label key={c.key} className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name={`check_${c.key}`} required className="mt-1 accent-electric" disabled={readOnly} />
                  <span>{c.label}</span>
                </label>
              ))}
              {!hasTranslation ? <p className="text-xs text-warning">Encara no hi ha versió en {otherLang}.</p> : null}
              <Result r={pubState} />
              <Button type="submit" disabled={disabled}>
                {publishing ? 'Publicant…' : 'Publica com a revisor'}
              </Button>
            </form>
          </Panel>
        ) : null}
      </aside>
    </div>
  );
}
