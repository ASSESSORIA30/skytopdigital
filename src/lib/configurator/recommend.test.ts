import { describe, expect, it } from 'vitest';
import { recommend } from './recommend';
import { computeQuote } from '@/lib/pricing/engine';
import { defaultCatalog } from '@/lib/catalog/default-catalog';

describe('recommend', () => {
  it('always recommends exactly one web plan', () => {
    const r = recommend({ goals: [], processes: [] });
    expect(r.items.filter((i) => i.productId.startsWith('web-'))).toHaveLength(1);
    expect(r.items[0]!.productId).toBe('web-essential');
  });
  it('recommends CRM and automations when contacts and quotes are manual', () => {
    const r = recommend({ goals: ['leads'], processes: ['contacts', 'quotes'], teamSize: '2-5' });
    expect(r.items.map((i) => i.productId)).toEqual(['web-premium', 'crm', 'automation']);
    expect(r.opportunities).toEqual(['auto_lead_capture', 'auto_quotes_pdf']);
  });
  it('recommends AI agents for 24h support', () => {
    const r = recommend({ goals: ['support_24h'], processes: [], sector: 'hospitality' });
    expect(r.items.map((i) => i.productId)).toContain('ai-whatsapp-agent');
  });
  it('produces combinations the pricing engine accepts without issues', () => {
    const r = recommend({ goals: ['brand', 'organise', 'support_24h', 'save_time'], processes: ['contacts', 'quotes', 'invoicing', 'documents', 'internal_comms', 'support'], teamSize: '21-50', sector: 'retail' });
    const q = computeQuote({ items: r.items }, defaultCatalog);
    expect(q.issues).toEqual([]);
    // 20 CRM users and 5 workflows exceed Business 360's inclusions: no bundle suggestion.
    expect(q.suggestions).toEqual([]);
  });
});
