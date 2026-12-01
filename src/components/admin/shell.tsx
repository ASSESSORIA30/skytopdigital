'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { adminNav } from './nav';
import { cx, DemoBanner } from './ui';

export function AdminShell({ children, role, userName, demo }: { children: ReactNode; role: string; userName: string; demo: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a href="#admin-main" className="sr-only-focusable fixed left-2 top-2 z-50 rounded bg-electric px-3 py-2">Salta al contingut</a>
      <aside className={cx('border-r border-line bg-night-950 lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto', open ? 'block' : 'hidden')}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <img src="/brand/symbol.svg" alt="" width={28} height={28} />
          <span className="wdth-semi font-semibold">SkyTop <span className="text-mist">Admin</span></span>
        </div>
        <nav aria-label="Administració" className="p-3">
          {adminNav.map((g) => (
            <div key={g.group} className="mb-4">
              <p className="px-2 pb-1 text-xs text-mist-600">{g.group}</p>
              <ul>
                {g.items.filter((i) => !i.adminOnly || role === 'admin').map((i) => (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      aria-current={isActive(i.href) ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      className={cx('block rounded-md px-2 py-1.5 text-sm', isActive(i.href) ? 'bg-electric/15 text-ice' : 'text-mist hover:text-ice')}
                    >
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="border-t border-line px-5 py-3 text-xs text-mist-600">{userName} · {role}</p>
      </aside>
      <div>
        <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <span className="font-semibold">SkyTop Admin</span>
          <button type="button" className="rounded border border-line-strong px-3 py-1 text-sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>Menú</button>
        </div>
        <main id="admin-main" className="mx-auto max-w-7xl p-5 lg:p-10">
          {demo ? <DemoBanner /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
