# Stripe: facturació de subscripcions (mode de proves)

La facturació funciona **només en mode de proves** fins que el propietari autoritzi expressament la
facturació real. Hi ha tres proteccions independents:

1. `features.stripe` (`src/lib/env.ts`) només és cert amb claus `sk_test_…`. Una clau `sk_live_…` o
   `rk_live_…` es rebutja (`features.stripeLiveKeyRejected`) i tota la facturació queda desactivada.
2. `getStripe()` (`src/lib/stripe/client.ts`) retorna `null` si `features.stripe` és fals.
3. El webhook ignora qualsevol esdeveniment amb `livemode: true` mentre
   `LIVE_BILLING_AUTHORISED` (`src/lib/stripe/client.ts`) sigui `false`, i cada fila desa `livemode`.

Els preus **mai** arriben del navegador: el client només envia l’identificador del producte i les
unitats; els imports es calculen al servidor amb `computeQuote` (`src/lib/pricing/engine.ts`).

## Variables d’entorn (només servidor)

| Variable | Exemple | Ús |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | `sk_test_…` | Clau secreta de proves. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` | Secret de signatura del webhook. |
| `STRIPE_TAX_RATE_ID` | `txr_…` | Opcional. TaxRate d’IVA 21 % exclusiu aplicat a les línies del Checkout. |
| `SUPABASE_SERVICE_ROLE_KEY` | — | El webhook escriu `subscriptions` i `invoices` amb el rol de servei. |

Cap d’aquestes claus pot anar al codi ni al client.

## Posada en marxa (mode de proves)

1. Al tauler de Stripe, activa el **mode de proves** i copia la clau secreta `sk_test_…`.
2. Crea els productes i preus de proves a partir del catàleg:
   ```bash
   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-sync-products.mjs        # productes de preu fix
   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-sync-products.mjs --all  # també preus «des de»
   ```
   L’script és idempotent i imprimeix un JSON `{ "<id del catàleg>": "price_…" }`. Copia cada
   `price_…` al camp `stripePriceId` del producte (a `/admin/tarifes` o al catàleg per defecte).
   Si un producte no té `stripePriceId`, el Checkout crea el preu amb `price_data` calculat al servidor.
3. Configura l’IVA: crea un TaxRate «IVA 21 %» **exclusiu** i desa’n l’id a `STRIPE_TAX_RATE_ID`
   (o activa Stripe Tax i adapta `createSubscriptionCheckout`).
4. Configura el **Customer Portal** (Settings → Billing → Customer portal): actualització del mètode
   de pagament, historial de factures, cancel·lació **al final del període** i, si es vol, canvi de pla
   entre els preus del catàleg (amb prorrateig).
5. Crea l’endpoint del webhook: `https://<domini>/api/stripe/webhook` amb els esdeveniments de la llista
   següent i desa el secret a `STRIPE_WEBHOOK_SECRET`. En local:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   stripe trigger checkout.session.completed
   ```
6. Prova un pagament amb la targeta `4242 4242 4242 4242` i un pagament fallit amb `4000 0000 0000 0341`.

## Esdeveniments del webhook

| Esdeveniment | Acció |
| --- | --- |
| `checkout.session.completed` | Desa `clients.stripe_customer_id` i sincronitza la subscripció creada. |
| `customer.subscription.created` / `updated` / `deleted` | Upsert a `subscriptions` (estat, línies, quota mensual sense IVA, fi del període, cancel·lació, `livemode`). |
| `invoice.finalized` / `invoice.paid` | Upsert a `invoices` (número, base, IVA, total, URL allotjada i PDF, dates). |
| `invoice.payment_failed` | Upsert de la factura i la subscripció passa a `past_due` (pagament pendent). |

Detalls:

- La signatura es verifica amb el cos en brut (`request.text()`) i `STRIPE_WEBHOOK_SECRET`.
- Idempotència: tot són upserts per `stripe_subscription_id` / `stripe_invoice_id`, i els objectes es
  tornen a llegir de Stripe abans d’escriure, de manera que repeticions i esdeveniments desordenats
  acaben en l’estat més recent.
- Respostes: `400` signatura no vàlida, `503` configuració incompleta (Stripe reintentarà),
  `500` error en processar (Stripe reintentarà), `200` en la resta (inclosos els esdeveniments en mode real ignorats).
- Cada subscripció i Checkout porta `metadata.client_id` per enllaçar-los amb el client.

## Fluxos

- **Àrea de client → Ampliar serveis**: si el producte és de preu fix i mensual, `POST /api/stripe/checkout`
  crea una sessió de Checkout de subscripció. Si té preu orientatiu, necessita pressupost o Stripe no està
  configurat, es crea un tiquet `addon_request` per a l’equip.
- **Factures / Serveis → Portal de facturació**: `POST /api/stripe/portal` obre el Customer Portal del client.
- **Admin → Subscripcions**: cancel·lació al final del període (i desfer-la). Mai es cancel·la de cop.
- Canvis de pla: `changeSubscriptionPlan()` (`src/lib/stripe/billing.ts`) actualitza l’element de la
  subscripció amb `proration_behavior: 'create_prorations'`; també es poden fer des del Customer Portal.

## Passar a mode real (requereix autorització expressa del propietari)

No s’ha de fer sense una autorització escrita del propietari. Quan existeixi:

1. Revisar amb el propietari preus, condicions de subscripció, textos legals i l’IVA (Stripe Tax o TaxRate real).
2. Executar l’equivalent de `scripts/stripe-sync-products.mjs` en mode real (cal adaptar la comprovació
   `sk_test_` de l’script de manera conscient) i actualitzar els `stripePriceId`.
3. Canviar `features.stripe` a `src/lib/env.ts` perquè accepti `sk_live_` i posar
   `LIVE_BILLING_AUTHORISED = true` a `src/lib/stripe/client.ts`, en un canvi revisat i separat.
4. Crear l’endpoint del webhook en mode real amb el seu propi `STRIPE_WEBHOOK_SECRET` i configurar el
   Customer Portal en mode real.
5. Desar les claus reals només a les variables d’entorn de producció de Vercel (mai a previews ni al codi).
6. Fer un pagament real petit, comprovar la factura, el webhook i la fila a `subscriptions`/`invoices`, i reemborsar-lo.

Les dades de proves (`livemode = false`) i reals (`livemode = true`) queden separades a la base de dades.
