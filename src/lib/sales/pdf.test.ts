import { describe, expect, it, vi } from 'vitest';
import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { computeQuote } from '@/lib/pricing/engine';

vi.mock('server-only', () => ({}));

describe('renderProposalPdf', () => {
  it('renders a branded PDF in both languages', async () => {
    const { renderProposalPdf } = await import('./pdf');
    const quote = computeQuote({ items: [{ productId: 'web-premium' }, { productId: 'automation' }] }, defaultCatalog);
    for (const locale of ['ca', 'es'] as const) {
      const buf = await renderProposalPdf({
        locale,
        number: 'STD-2026-0001',
        issuedAt: '2026-12-01',
        validUntil: '2026-12-31',
        contact: { name: 'Marta Exemple', company: 'Fusteria Exemple SL' },
        summary: 'Resum fictici.',
        quote,
        catalog: defaultCatalog,
        acceptUrl: 'https://skytopdigital.com/proposta/abc',
      });
      expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(buf.length).toBeGreaterThan(3000);
    }
  }, 30_000);
});
