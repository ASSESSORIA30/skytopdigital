import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lintMessage } from './lint';
import type { Channel, PlaybookLocale, Stage } from './types';

/**
 * On-demand reviewer for a draft written by a person or by the `sales-copilot` agent.
 * Skipped in the normal test run. Usage:
 *
 *   DRAFT=/ruta/esborrany.txt LOCALE=ca CHANNEL=email STAGE=first_contact \
 *   SIGNALS="La web no té versió en castellà" SUBJECT="..." OPT_OUT=1 \
 *   npx vitest run src/lib/sales/playbook/review-draft
 */
const env = process.env;
describe('revisió d’un esborrany', () => {
  it.skipIf(!env.DRAFT)('passa el linter del playbook', () => {
    const text = readFileSync(env.DRAFT!, 'utf8');
    const r = lintMessage(text, {
      locale: (env.LOCALE as PlaybookLocale) ?? 'ca',
      channel: (env.CHANNEL as Channel) ?? 'email',
      stage: (env.STAGE as Stage) ?? 'first_contact',
      subject: env.SUBJECT,
      signalFacts: env.SIGNALS ? env.SIGNALS.split('|') : [],
      requireOptOut: env.OPT_OUT === '1',
      allowPrice: env.ALLOW_PRICE === '1',
    });
    console.log(JSON.stringify(r, null, 2));
    expect(r.issues.filter((i) => i.severity === 'block')).toEqual([]);
  });
});
