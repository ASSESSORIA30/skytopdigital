'use client';
import { startTransition, useActionState, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { createTicket, registerDocument, replyToTicket, requestAddon, type PortalActionState } from '../_lib/actions';
import { ACCEPT_ATTR, isAllowedUpload, MAX_UPLOAD_BYTES, safeObjectName, UPLOAD_KINDS } from '../_lib/uploads';
import { FormMessage, SelectField, SubmitButton, TextField } from './form';

const initial: PortalActionState = { status: 'idle' };

function useErrors(state: PortalActionState) {
  const t = useTranslations('portal.errors');
  return {
    form: state.status === 'error' && state.error ? t(state.error) : null,
    field: (name: string) => (state.fieldErrors?.[name] ? t(state.fieldErrors[name]) : undefined),
  };
}

export function TicketForm({
  mode,
  projects,
  disabled,
}: {
  mode: 'request' | 'question';
  projects: { id: string; name: string }[];
  disabled?: boolean;
}) {
  const t = useTranslations('portal');
  const [state, action] = useActionState(createTicket, initial);
  const errors = useErrors(state);
  const v = state.values ?? {};
  const [type, setType] = useState(v.type ?? (mode === 'question' ? 'question' : 'change_request'));
  return (
    <form action={action} className="space-y-4" noValidate key={state.nonce}>
      {errors.form ? <FormMessage tone="error">{errors.form}</FormMessage> : null}
      {state.status === 'success' ? <FormMessage tone="success">{t(mode === 'question' ? 'messages.sent' : 'requests.created')}</FormMessage> : null}
      {mode === 'question' ? (
        <input type="hidden" name="type" value="question" />
      ) : (
        <SelectField label={t('requests.type')} name="type" value={type} onChange={(e) => setType(e.target.value)} disabled={disabled}>
          {(['change_request', 'incident', 'question'] as const).map((k) => (
            <option key={k} value={k}>{t(`status.ticketType.${k}`)}</option>
          ))}
        </SelectField>
      )}
      <TextField label={t(mode === 'question' ? 'messages.subject' : 'requests.titleLabel')} name="title" required maxLength={160} defaultValue={v.title} error={errors.field('title')} disabled={disabled} />
      <TextField
        label={t(mode === 'question' ? 'messages.body' : 'requests.bodyLabel')}
        hint={mode === 'request' ? t('requests.bodyHint') : undefined}
        name="body"
        multiline
        required
        maxLength={5000}
        defaultValue={v.body}
        error={errors.field('body')}
        disabled={disabled}
      />
      {mode === 'request' && type === 'incident' ? (
        <SelectField label={t('requests.priority')} name="priority" defaultValue={v.priority ?? 'normal'} disabled={disabled}>
          {(['low', 'normal', 'high', 'urgent'] as const).map((k) => (
            <option key={k} value={k}>{t(`status.priority.${k}`)}</option>
          ))}
        </SelectField>
      ) : null}
      {mode === 'request' && projects.length ? (
        <SelectField label={t('requests.project')} name="projectId" defaultValue={v.projectId ?? ''} disabled={disabled}>
          <option value="">{t('requests.noProject')}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </SelectField>
      ) : null}
      <SubmitButton pendingLabel={t('common.sending')} disabled={disabled}>{t(mode === 'question' ? 'messages.send' : 'requests.submit')}</SubmitButton>
    </form>
  );
}

export function ReplyForm({ ticketId, disabled }: { ticketId: string; disabled?: boolean }) {
  const t = useTranslations('portal');
  const [state, action] = useActionState(replyToTicket, initial);
  const errors = useErrors(state);
  return (
    <form action={action} className="space-y-3" noValidate key={state.nonce}>
      <input type="hidden" name="ticketId" value={ticketId} />
      {errors.form ? <FormMessage tone="error">{errors.form}</FormMessage> : null}
      <TextField label={t('requests.replyLabel')} name="body" multiline required maxLength={5000} defaultValue={state.values?.body} error={errors.field('body')} disabled={disabled} />
      <SubmitButton pendingLabel={t('common.sending')} disabled={disabled}>{t('requests.reply')}</SubmitButton>
    </form>
  );
}

export function AddonRequestForm({ productId, productName, locale, disabled }: { productId: string; productName: string; locale: 'ca' | 'es'; disabled?: boolean }) {
  const t = useTranslations('portal');
  const [state, action] = useActionState(requestAddon, initial);
  const errors = useErrors(state);
  if (state.status === 'success') return <FormMessage tone="success">{t('addons.requested')}</FormMessage>;
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="locale" value={locale} />
      {errors.form ? <FormMessage tone="error">{errors.form}</FormMessage> : null}
      <TextField label={t('addons.notes', { name: productName })} name="notes" multiline rows={2} maxLength={2000} disabled={disabled} />
      <SubmitButton variant="secondary" pendingLabel={t('common.sending')} disabled={disabled}>{t('addons.request')}</SubmitButton>
    </form>
  );
}

/**
 * Uploads straight from the browser to Storage (Supabase RLS restricts the client to its own
 * folder), then registers the document with a server action that re-validates size and type.
 */
export function UploadForm({ clientId, disabled }: { clientId: string; disabled?: boolean }) {
  const t = useTranslations('portal');
  const tErr = useTranslations('portal.errors');
  const [state, action] = useActionState(registerDocument, initial);
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const errorText = localError ? tErr(localError) : state.status === 'error' && state.error ? tErr(state.error) : null;
  const maxMb = MAX_UPLOAD_BYTES / (1024 * 1024);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    const form = e.currentTarget;
    const file = fileRef.current?.files?.[0];
    if (!file) return setLocalError('file_required');
    if (file.size > MAX_UPLOAD_BYTES) return setLocalError('file_too_large');
    if (!isAllowedUpload(file.type, file.name)) return setLocalError('file_type');
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return setLocalError('upload_failed');
    setBusy(true);
    try {
      const path = `${clientId}/${Date.now()}-${safeObjectName(file.name)}`;
      const { error } = await supabase.storage.from('client-documents').upload(path, file, { contentType: file.type, upsert: false });
      if (error) return setLocalError('upload_failed');
      const fd = new FormData(form);
      fd.delete('file');
      fd.set('path', path);
      fd.set('name', file.name.slice(0, 200));
      startTransition(() => action(fd));
      form.reset();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {errorText ? <FormMessage tone="error">{errorText}</FormMessage> : null}
      {state.status === 'success' && !localError ? <FormMessage tone="success">{t('documents.uploaded')}</FormMessage> : null}
      <div>
        <label htmlFor="portal-upload" className="mb-1 block text-sm font-medium text-ice">{t('documents.file')}</label>
        <input
          ref={fileRef}
          id="portal-upload"
          name="file"
          type="file"
          accept={ACCEPT_ATTR}
          required
          disabled={disabled || busy}
          aria-describedby="portal-upload-hint"
          aria-invalid={localError ? true : undefined}
          className="block min-h-10 w-full text-sm text-mist file:mr-3 file:min-h-10 file:rounded-md file:border file:border-line-strong file:bg-night-900 file:px-3 file:text-ice"
        />
        <p id="portal-upload-hint" className="mt-1 text-xs text-mist">{t('documents.rules', { max: maxMb })}</p>
      </div>
      <SelectField label={t('documents.kind')} name="kind" defaultValue="other" disabled={disabled || busy}>
        {UPLOAD_KINDS.map((k) => (
          <option key={k} value={k}>{t(`status.docKind.${k}`)}</option>
        ))}
      </SelectField>
      <button
        type="submit"
        disabled={disabled || busy}
        className="inline-flex min-h-10 items-center justify-center rounded-md bg-electric px-4 text-sm font-medium text-white hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? t('documents.uploading') : t('documents.upload')}
      </button>
    </form>
  );
}
