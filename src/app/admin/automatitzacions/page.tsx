import type { Metadata } from 'next';
import { Badge, Panel, PageHeader, Table } from '@/components/admin/ui';
import { requireStaff } from '@/lib/admin-guard';
import { demoAutomationRuns } from '@/lib/demo/sales';
import { env, features } from '@/lib/env';
import { AUTOMATIONS, getAutomationSettings, requirementMet, type Requirement } from '@/lib/sales/automations';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DryRunButton, SwitchForm } from './controls';

export const metadata: Metadata = { title: 'Automatitzacions' };

const REQ_LABEL: Record<Requirement, string> = {
  supabase: 'Base de dades',
  ai: 'IA (AI Gateway)',
  email: 'Correu (Resend)',
  whatsapp: 'WhatsApp Cloud API',
  notify_email: 'SALES_NOTIFY_EMAIL',
};

const CONSENT_RULE: Record<string, string> = {
  lead: 'Cal consentiment explícit del contacte per al canal (correu comercial o WhatsApp). L’últim registre de consentiment mana.',
  internal: 'Avís intern a l’equip: no cal consentiment del contacte.',
  none: 'No envia missatges.',
};

const runTone = { success: 'success', error: 'danger', skipped: 'neutral', dry_run: 'info' } as const;

export default async function AutomationsPage() {
  const ctx = await requireStaff({ adminOnly: true });
  const settings = await getAutomationSettings();

  let runs: { id: string; key: string; status: keyof typeof runTone; created_at: string; error: string | null; output: unknown }[] = [];
  if (ctx.demo) {
    runs = demoAutomationRuns as typeof runs;
  } else {
    const db = await createSupabaseServerClient();
    const { data } = (await db?.from('automation_runs').select('id, key, status, created_at, error, output').order('created_at', { ascending: false }).limit(40)) ?? {
      data: null,
    };
    runs = (data as typeof runs | null) ?? [];
  }
  const lastByKey = new Map<string, (typeof runs)[number]>();
  for (const r of runs) if (!lastByKey.has(r.key)) lastByKey.set(r.key, r);
  const fmt = new Intl.DateTimeFormat('ca-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });

  const creds: { label: string; ok: boolean; hint: string }[] = [
    { label: 'Supabase (service role)', ok: features.supabaseAdmin, hint: 'NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY' },
    { label: 'IA (Vercel AI Gateway)', ok: features.ai, hint: `AI_GATEWAY_API_KEY o OIDC · model ${env.aiModel}` },
    { label: 'Correu (Resend)', ok: features.email, hint: 'RESEND_API_KEY + EMAIL_FROM amb domini verificat' },
    { label: 'WhatsApp Cloud API', ok: features.whatsapp, hint: 'WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID + plantilla aprovada' },
    { label: 'Destinatari d’avisos', ok: Boolean(env.salesNotifyEmail), hint: 'SALES_NOTIFY_EMAIL' },
    { label: 'Tasca programada', ok: env.cronSecret.length >= 16, hint: 'CRON_SECRET (≥16 caràcters)' },
    { label: 'Sal de les evidències', ok: Boolean(process.env.EVIDENCE_HASH_SALT), hint: 'EVIDENCE_HASH_SALT' },
  ];

  return (
    <>
      <PageHeader
        title="Automatitzacions"
        description="Cada automatització té dos interruptors independents: si s’executa i si pot enviar missatges a l’exterior. L’enviament extern també exigeix credencials i consentiment del contacte; si falta alguna cosa, el missatge queda registrat com a bloquejat i no s’envia."
      />

      <Panel title="Credencials" className="mb-6">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {creds.map((c) => (
            <li key={c.label} className="flex items-start gap-2 text-sm">
              <Badge tone={c.ok ? 'success' : 'warning'}>{c.ok ? 'Configurat' : 'Pendent'}</Badge>
              <span>
                {c.label}
                <span className="block text-xs text-mist-600">{c.hint}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Table head={['Automatització', 'Funcionament', 'Enviament extern', 'Requisits i consentiment', 'Darrera execució', '']}>
        {AUTOMATIONS.map((a) => {
          const s = settings[a.key];
          const last = lastByKey.get(a.key);
          const sends = a.channels.length > 0;
          return (
            <tr key={a.key} className="align-top">
              <td className="px-4 py-4">
                <p className="font-medium text-ice">{a.label}</p>
                <p className="mt-1 max-w-xs text-xs text-mist">{a.description}</p>
                <p className="mt-1 text-[11px] text-mist-600">Activador: {a.trigger}</p>
              </td>
              <td className="px-4 py-4">
                <SwitchForm automationKey={a.key} field="enabled" value={s.enabled} label={`${a.label}: funcionament`} disabled={ctx.demo} />
              </td>
              <td className="px-4 py-4">
                {sends ? (
                  <SwitchForm
                    automationKey={a.key}
                    field="external_sending"
                    value={s.external_sending}
                    label={`${a.label}: enviament extern`}
                    disabled={ctx.demo}
                    needsConfirm
                  />
                ) : (
                  <span className="text-xs text-mist-600">No envia</span>
                )}
              </td>
              <td className="px-4 py-4 text-xs">
                <ul className="space-y-1">
                  {a.requires.map((r) => (
                    <li key={r}>
                      <Badge tone={requirementMet(r) ? 'success' : 'danger'}>{REQ_LABEL[r]}</Badge>
                    </li>
                  ))}
                  {a.optional.map((r) => (
                    <li key={r}>
                      <Badge tone={requirementMet(r) ? 'success' : 'neutral'}>{REQ_LABEL[r]} (opcional)</Badge>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 max-w-[14rem] text-mist">{CONSENT_RULE[a.recipient]}</p>
              </td>
              <td className="px-4 py-4 text-xs">
                {last ? (
                  <>
                    <Badge tone={runTone[last.status] ?? 'neutral'}>{last.status}</Badge>
                    <p className="mt-1 text-mist">{fmt.format(new Date(last.created_at))}</p>
                    {last.error ? <p className="mt-1 max-w-[12rem] truncate text-danger" title={last.error}>{last.error}</p> : null}
                  </>
                ) : (
                  <span className="text-mist-600">Cap</span>
                )}
              </td>
              <td className="px-4 py-4">
                <DryRunButton automationKey={a.key} />
              </td>
            </tr>
          );
        })}
      </Table>

      <Panel title="Darreres execucions" className="mt-8">
        {runs.length ? (
          <ul className="divide-y divide-line text-sm">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
                <Badge tone={runTone[r.status] ?? 'neutral'}>{r.status}</Badge>
                <span className="font-mono text-xs text-mist">{r.key}</span>
                <span className="text-xs text-mist-600">{fmt.format(new Date(r.created_at))}</span>
                {r.error ? <span className="text-xs text-danger">{r.error}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mist">Encara no hi ha execucions registrades.</p>
        )}
      </Panel>
    </>
  );
}
