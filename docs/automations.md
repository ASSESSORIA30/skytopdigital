# Automatitzacions comercials

Codi: `src/lib/sales/**` · Administració: `/admin/automatitzacions` (només admin) · Taules: `automation_settings`, `automation_runs`, `communications`, `consents`, `outbox`.

## Regles generals

1. **Dos interruptors per automatització** a `automation_settings`: `enabled` (s'executa) i `external_sending` (pot enviar correu/WhatsApp fora de l'empresa). Per defecte tot està apagat excepte `lead_capture`, `human_handoff` i `proposal_acceptance` (`enabled`). Cap `external_sending` és actiu per defecte.
2. **Un enviament extern només surt si es compleix tot** (`evaluateSendGate` a `src/lib/sales/registry.ts`):
   `enabled` → `external_sending` → el canal és permès per a l'automatització → credencials del canal configurades → hi ha destinatari → per a missatges al contacte, **consentiment explícit** vigent a `consents` (`commercial_email` o `whatsapp`; mana el registre més recent).
3. Si no es pot enviar, **no s'envia**: es crea una fila a `communications` amb `status = 'blocked'` i el motiu a `meta.reason`. Cada execució queda a `automation_runs` (`success`, `skipped`, `error`, `dry_run`).
4. **Preus**: tot import surt de `computeQuote` amb el catàleg de `loadCatalog()`, recalculat al servidor. La IA no pot crear preus ni descomptes; només pot cridar l'eina `calculateQuote`.
5. **Prova en sec** (botó a l'admin): avalua interruptors i credencials sense tocar cap lead ni enviar res, i registra un `dry_run`.
6. Les credencials només viuen en variables d'entorn del servidor.

## Automatitzacions

| Clau | Què fa | Activador | Envia fora | Requereix | Consentiment |
| --- | --- | --- | --- | --- | --- |
| `lead_capture` | Desa lead, consentiments, sessió del configurador, reserva; tasca "Contactar lead nou". Si està apagada, `/api/leads` respon 503 `disabled`. | `POST /api/leads` | No | Supabase | Privadesa obligatòria (es desa amb versió del text i IP xifrada) |
| `lead_qualification` | Puntuació 0-100, encaix, urgència, pressupost, productes recomanats (només ids del catàleg), resum a l'idioma del lead. IA amb sortida estructurada; si no hi ha IA o falla, regles fixes. Si cal, deriva a una persona. | Després de capturar el lead | No | Supabase (IA opcional) | — |
| `proposal_generation` | Proposta `STD-AAAA-NNNN`, pressupost recalculat, validesa 30 dies, event `created`. | Després de capturar el lead | No | Supabase | — |
| `proposal_email` | Envia l'enllaç de la proposta (Resend). | Després de generar-la, o `sendProposal()` des de l'admin | Correu | Supabase, `RESEND_API_KEY` | `commercial_email` |
| `proposal_whatsapp` | Plantilla de WhatsApp aprovada amb l'enllaç. | `sendProposal(id, 'whatsapp')` des de l'admin | WhatsApp | Supabase, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, plantilla | `whatsapp` |
| `proposal_followup` | Recordatoris a +3 i +7 dies si la proposta no s'ha obert. Mai repeteix un pas (compta també els bloquejats). | Tasca diària | Correu | Supabase, Resend | `commercial_email` |
| `interest_detection` | Classifica l'interès (fred/tebi/calent) amb obertures, descàrregues, preguntes i respostes entrants. Calent → derivació; sense resposta 10 dies → derivació. | Tasca diària | No | Supabase | — |
| `sales_assistant` | Xat del configurador (`/api/advisor`). Sense base de dades (demo/preview) n'hi ha prou amb la IA configurada. | Visitant | No | IA | — |
| `human_handoff` | Sempre crea una tasca d'alta prioritat i marca `needs_human`; si l'enviament està permès, avisa `SALES_NOTIFY_EMAIL`. Apagada: només la tasca. | Qualificació, seguiment, acceptació, reserva | Correu intern | Supabase (Resend + `SALES_NOTIFY_EMAIL` opcionals) | No cal (avís intern) |
| `proposal_acceptance` | Acceptació digital: nom, NIF, casella de condicions, data i hora, hash d'IP amb sal (mai la IP), navegador, hash del pressupost → `acceptance_evidence`. Lead a `accepted`, event, `outbox` `proposal.accepted`, avís urgent. | `POST /api/proposals/[token]/accept` | No | Supabase | — |
| `contracting_kickoff` | Crea client, contracte en esborrany, projecte en `planning` i tasca d'inici. Pagament amb Stripe: pendent (TODO a `proposals.ts`). | Després d'una acceptació | No | Supabase | — |

## Tasca programada

`vercel.json` declara la programació estàtica `proposal-followups` (clau `schedules`, objectiu `path`, `GET`, cada dia a les 08:17 Europe/Madrid) cap a `/api/cron/followups`. La ruta exigeix `Authorization: Bearer ${CRON_SECRET}` (≥16 caràcters). A les previsualitzacions la programació comença desactivada. Prova manual:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<domini>/api/cron/followups
```

## Variables d'entorn

`SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `AI_GATEWAY_API_KEY` (o OIDC a Vercel), `AI_MODEL`, `RESEND_API_KEY`, `EMAIL_FROM`, `SALES_NOTIFY_EMAIL`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_PROPOSAL` (per defecte `proposal_ready`, paràmetres: nom, número, enllaç), `WHATSAPP_API_VERSION` (per defecte `v21.0`), `CRON_SECRET`, `EVIDENCE_HASH_SALT` (secret llarg i estable; si canvia, els hash antics no es poden recalcular), `NEXT_PUBLIC_SITE_URL`.

## Checklist per activar enviaments (go-live)

1. [ ] Domini de correu verificat a Resend (SPF, DKIM, DMARC) i `EMAIL_FROM` amb aquest domini.
2. [ ] `RESEND_API_KEY` al servidor (Production) i prova d'enviament a una bústia interna.
3. [ ] Textos de consentiment del configurador revisats per l'assessoria legal; `CONSENT_TEXT_VERSION` actualitzat a `src/app/api/leads/route.ts`.
4. [ ] Política de privadesa amb finalitats (proposta, seguiment comercial, WhatsApp, anàlisi de web) i termini de conservació.
5. [ ] Procediment de baixa: una resposta "baixa" crea un registre `consents` amb `granted = false` (manual de moment).
6. [ ] `SALES_NOTIFY_EMAIL` configurat; activar `human_handoff.external_sending` i provar-ho amb "Prova en sec".
7. [ ] Proposta de prova amb un lead intern amb consentiment: activar `proposal_email` (enabled + external_sending) i comprovar la fila `communications` com a `sent`.
8. [ ] WhatsApp: número verificat a Meta Business, plantilla `proposal_ready` aprovada en `ca` i `es`, token permanent de sistema; prova amb un número intern.
9. [ ] `CRON_SECRET` configurat; executar `/api/cron/followups` manualment i revisar el resum; activar `proposal_followup` i `interest_detection`.
10. [ ] `EVIDENCE_HASH_SALT` configurat abans de la primera acceptació real.
11. [ ] Revisar `automation_runs` i `communications` la primera setmana.

## SQL recomanat (no aplicat)

Número de proposta lligat a la seqüència existent (el codi ja el fa servir si existeix; si no, calcula el següent número i reintenta en cas de conflicte):

```sql
create or replace function public.next_proposal_number() returns text
language sql security definer set search_path = public as $$
  select 'STD-' || to_char(now() at time zone 'Europe/Madrid', 'YYYY') || '-' || lpad(nextval('public.proposal_number_seq')::text, 4, '0')
$$;
revoke all on function public.next_proposal_number() from public, anon, authenticated;
grant execute on function public.next_proposal_number() to service_role;
create index if not exists consents_ip_hash_created_idx on public.consents (ip_hash, created_at desc);
```
