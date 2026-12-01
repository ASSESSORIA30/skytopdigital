/** Date helpers for the admin. Everything is displayed in the agency's time zone. */
export const TZ = 'Europe/Madrid';

const dateFmt = new Intl.DateTimeFormat('ca-ES', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('ca-ES', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

/** Request time in ms. Server components render once per request, so reading the clock here is intended. */
export function requestTime() {
  return new Date().getTime();
}

/** YYYY-MM-DD of a date in the agency's time zone. */
export function isoDay(d: Date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Offset (ms) of the agency's time zone relative to UTC at a given instant. */
function tzOffsetMs(d: Date) {
  return Date.parse(d.toLocaleString('en-US', { timeZone: TZ })) - Date.parse(d.toLocaleString('en-US', { timeZone: 'UTC' }));
}

/** UTC instant for the end of today (23:59:59.999) in the agency's time zone. */
export function endOfTodayUtc(now: Date = new Date()) {
  const [y, m, d] = isoDay(now).split('-').map(Number) as [number, number, number];
  const local = Date.UTC(y, m - 1, d, 23, 59, 59, 999);
  return new Date(local - tzOffsetMs(new Date(local)));
}

/** Converts a `datetime-local` value (agency time zone) to an ISO UTC string. */
export function localDateTimeToIso(value: string) {
  const asUtc = new Date(`${value.length === 16 ? `${value}:00` : value}Z`);
  if (Number.isNaN(asUtc.getTime())) return null;
  return new Date(asUtc.getTime() - tzOffsetMs(asUtc)).toISOString();
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} kB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function percent(part: number, total: number) {
  if (!total) return '—';
  return `${Math.round((part / total) * 100)} %`;
}

/** Adds months to a YYYY-MM-DD date. */
export function addMonths(date: string | null, months: number) {
  if (!date || !months) return null;
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
