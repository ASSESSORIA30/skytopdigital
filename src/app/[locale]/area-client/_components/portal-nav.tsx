'use client';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { cx } from '@/components/admin/ui';
import { sectionFromSlug, portalHref, type Section } from '../_lib/sections';

export function PortalNav({ items, locale, label, menuLabel }: { items: { section: Section | null; label: string }[]; locale: 'ca' | 'es'; label: string; menuLabel: string }) {
  const segment = useSelectedLayoutSegment();
  const current = segment ? sectionFromSlug(segment) : null;
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label={label}>
      <button
        type="button"
        className="glass-soft mb-2 flex min-h-11 w-full items-center justify-between rounded-full px-4 text-left text-sm font-medium text-ink lg:hidden"
        aria-expanded={open}
        aria-controls="portal-nav-list"
        onClick={() => setOpen((v) => !v)}
      >
        {menuLabel}
        <svg viewBox="0 0 20 20" aria-hidden className={cx('h-4 w-4 text-ink-soft transition-transform', open && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5" /></svg>
      </button>
      <ul id="portal-nav-list" className={cx('glass glass-rim space-y-0.5 rounded-[1.5rem] p-2 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:block', open ? 'block' : 'hidden')}>
        {items.map((item) => {
          const active = item.section === current;
          return (
            <li key={item.section ?? 'overview'}>
              <Link
                href={portalHref(item.section, locale)}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={cx('flex min-h-10 items-center gap-2.5 rounded-full px-3.5 text-sm transition-colors', active ? 'bg-white font-medium text-ink shadow-[0_1px_0_rgb(255_255_255)_inset,0_6px_16px_-8px_rgb(0_60_140/0.45)]' : 'text-ink-soft hover:bg-white/60 hover:text-ink')}
              >
                <span aria-hidden className={cx('h-1.5 w-1.5 shrink-0 rounded-full', active ? 'bg-electric' : 'bg-[rgb(10_26_58/0.2)]')} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
