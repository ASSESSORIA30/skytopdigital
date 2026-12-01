# SkyTopDigital 2.0

Nou web de skytopdigital.com: web pública, configurador comercial amb IA, CRM propi, àrea de clients i subscripcions.
Projecte independent de la web actual. **No està connectat al domini definitiu.**

- Branca de desenvolupament: `feature/skytopdigital-v2` (Vercel la desplega a `skytopdigital.vercel.app`).
- Proposta de la fase 1: [`docs/fase-1-proposta.md`](docs/fase-1-proposta.md).
- Automatitzacions: [`docs/automations.md`](docs/automations.md) · Stripe: [`docs/stripe.md`](docs/stripe.md).

## Estat de seguretat per defecte

| Element | Estat |
|---|---|
| Indexació a cercadors | Desactivada fins a `SITE_LIVE=true` |
| Supabase | Sense configurar → mode demostració amb dades fictícies |
| Stripe | Només claus `sk_test_`; les claus live es rebutgen |
| Enviaments per correu o WhatsApp | Desactivats (dos interruptors per automatització + consentiment) |
| IA | Necessita AI Gateway (OIDC a Vercel o `AI_GATEWAY_API_KEY`) |

## Desenvolupament

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Proves

```bash
npm run test:all      # tipus, proves unitàries, RLS de Supabase (PGlite), paritat ca/es
npm run build && npm run test:e2e   # E2E + accessibilitat (axe) a escriptori, tauleta i mòbil
```

## Base de dades

Migracions a `supabase/migrations`, dades inicials del catàleg a `supabase/seed.sql` (`node scripts/gen-seed.mjs`).
Aplicar-les a un projecte Supabase **nou i independent**:

```bash
supabase link --project-ref <ref>
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```

Per donar accés d'administrador a un usuari: `update public.profiles set role = 'admin' where id = '<uuid>';`

## Estructura

- `src/app/[locale]` — web pública (ca per defecte, `/es`), àrea de clients, accés i proposta pública
- `src/app/admin` — CRM i administració (només català)
- `src/app/api` — pressupost, leads, assessor IA, anàlisi web, PDF, Stripe, tasques programades
- `src/lib/catalog`, `src/lib/pricing` — catàleg editable i motor de preus (l'únic lloc on es calculen imports)
- `src/lib/sales` — motor comercial i automatitzacions · `src/lib/stripe` — subscripcions · `src/lib/crm` — dades del CRM
- `brand/`, `public/brand/` — logotip original i versions vectorials (`npm run brand:build`)
