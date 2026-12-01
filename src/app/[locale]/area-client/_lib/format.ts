import { formatEuros } from '@/lib/pricing/engine';

export { formatEuros };

export function formatDate(value: string | null | undefined, locale: 'ca' | 'es', withTime = false) {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Europe/Madrid',
  }).format(d);
}

export function formatBytes(bytes: number | null | undefined, locale: 'ca' | 'es') {
  if (!bytes) return '—';
  const nf = new Intl.NumberFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { maximumFractionDigits: 1 });
  if (bytes < 1024 * 1024) return `${nf.format(bytes / 1024)} KB`;
  return `${nf.format(bytes / (1024 * 1024))} MB`;
}

/** Status-change markers stored as ticket messages ("::status::resolved"). */
export function statusMarker(body: string) {
  const m = /^::status::([a-z_]+)$/.exec(body);
  return m ? m[1]! : null;
}
