import type { PortalContext } from '../_lib/data';

export type SectionProps = {
  ctx: Extract<PortalContext, { mode: 'demo' | 'live' }>;
  locale: 'ca' | 'es';
  searchParams: Record<string, string | string[] | undefined>;
};

export function param(sp: SectionProps['searchParams'], key: string) {
  const v = sp[key];
  return typeof v === 'string' ? v : undefined;
}
