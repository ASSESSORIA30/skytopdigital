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
        className="mb-2 min-h-10 w-full rounded-md border border-line-strong px-3 text-left text-sm lg:hidden"
        aria-expanded={open}
        aria-controls="portal-nav-list"
        onClick={() => setOpen((v) => !v)}
      >
        {menuLabel}
      </button>
      <ul id="portal-nav-list" className={cx('space-y-1 lg:block', open ? 'block' : 'hidden')}>
        {items.map((item) => {
          const active = item.section === current;
          return (
            <li key={item.section ?? 'overview'}>
              <Link
                href={portalHref(item.section, locale)}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={cx('flex min-h-10 items-center rounded-md px-3 text-sm', active ? 'bg-electric/15 text-ice' : 'text-mist hover:text-ice')}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
