'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { SkySymbol } from '@/components/brand/symbol';
import { wordmark } from '@/components/brand/logo-data';
import { adminNav } from './nav';
import { cx, DemoBanner } from './ui';

/**
 * Admin chrome in SKYTOP AERO: light canvas with a soft sky wash at the top, a floating glass sidebar
 * (desktop) / drawer (mobile) and a glass topbar with breadcrumb and a quick "jump to section" field.
 */
export function AdminShell({ children, role, userName, demo }: { children: ReactNode; role: string; userName: string; demo: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const listId = useId();
  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));
  const groups = adminNav.map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly || role === 'admin') }));
  const flat = groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })));
  const current = flat.filter((i) => isActive(i.href)).sort((a, b) => b.href.length - a.href.length)[0];

  useEffect(() => {
    if (!open) return;
    // Mobile drawer: move focus into it, and return it to the toggle on Escape.
    document.querySelector<HTMLAnchorElement>('#admin-sidebar a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      document.querySelector<HTMLButtonElement>('[aria-controls="admin-sidebar"]')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const jump = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLocaleLowerCase('ca');
    if (!q) return;
    const hit = flat.find((i) => i.label.toLocaleLowerCase('ca') === q) ?? flat.find((i) => i.label.toLocaleLowerCase('ca').includes(q));
    if (hit) {
      setQuery('');
      router.push(hit.href);
    }
  };

  const initial = (userName || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="relative min-h-dvh bg-canvas lg:grid lg:grid-cols-[17.5rem_1fr]">
      {/* Sky wash: decorative, fades into the canvas so content below stays on a neutral surface. */}
      <div
        aria-hidden
        className="sky-backdrop pointer-events-none absolute inset-x-0 top-0 h-[26rem] opacity-50 [mask-image:linear-gradient(to_bottom,#000_0%,rgb(0_0_0/0.55)_45%,transparent_100%)]"
      />
      <a href="#admin-main" className="sr-only-focusable fixed top-2 left-2 z-[60] rounded-full bg-action px-4 py-2 text-sm font-medium text-white">Salta al contingut</a>

      {open ? <button type="button" aria-label="Tanca el menú" className="fixed inset-0 z-40 bg-navy/25 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} /> : null}

      <aside
        id="admin-sidebar"
        className={cx(
          'z-50 p-3 lg:sticky lg:top-0 lg:block lg:h-dvh',
          open ? 'fixed inset-y-0 left-0 block w-[18rem] max-w-[85vw]' : 'hidden',
        )}
      >
        <div className="glass glass-rim flex h-full flex-col overflow-hidden rounded-[1.5rem]">
          <Link href="/admin" className="flex items-center gap-2.5 px-5 pt-5 pb-4" aria-label="SkyTopDigital · Administració">
            <SkySymbol className="h-8 w-8 shrink-0" />
            <svg viewBox={wordmark.viewBox} className="h-6 w-auto" aria-hidden>
              <path fill="#0085F4" d={wordmark.sky} />
              <path fill="#001852" d={wordmark.top} />
              <path fill="#001852" d={wordmark.digital} />
            </svg>
            <span className="ml-auto rounded-full bg-sky-100 px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide text-electric-ink uppercase">Admin</span>
          </Link>
          <nav aria-label="Administració" className="flex-1 overflow-y-auto px-3 pb-3">
            {groups.map((g) => (
              <div key={g.group} className="mt-3 first:mt-0">
                <p className="px-3 pb-1.5 text-[0.68rem] font-semibold tracking-[0.08em] text-ink-faint uppercase">{g.group}</p>
                <ul className="space-y-0.5">
                  {g.items.map((i) => {
                    const active = current?.href === i.href;
                    return (
                      <li key={i.href}>
                        <Link
                          href={i.href}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setOpen(false)}
                          className={cx(
                            'flex min-h-9 items-center gap-2.5 rounded-full px-3 text-sm transition-colors',
                            active
                              ? 'bg-white font-medium text-ink shadow-[0_1px_0_rgb(255_255_255)_inset,0_6px_16px_-8px_rgb(0_60_140/0.45)]'
                              : 'text-ink-soft hover:bg-white/60 hover:text-ink',
                          )}
                        >
                          <span aria-hidden className={cx('h-1.5 w-1.5 shrink-0 rounded-full', active ? 'bg-electric' : 'bg-[rgb(10_26_58/0.2)]')} />
                          {i.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="flex items-center gap-3 border-t border-white/70 px-4 py-3">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,#31c8ff,#0070e0)] text-sm font-semibold text-white">{initial}</span>
            <p className="min-w-0 text-sm leading-tight">
              <span className="block truncate font-medium text-ink">{userName}</span>
              <span className="block text-xs text-ink-soft">{role}</span>
            </p>
          </div>
        </div>
      </aside>

      <div className="relative min-w-0">
        <div className="sticky top-0 z-30 px-3 pt-3 lg:px-6">
          <div className="glass-soft flex min-h-14 items-center gap-3 rounded-full py-2 pr-2 pl-4">
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-medium text-ink shadow-[0_1px_2px_rgb(0_40_100/0.08)] lg:hidden"
              aria-expanded={open}
              aria-controls="admin-sidebar"
              onClick={() => setOpen((v) => !v)}
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 6h14M3 10h14M3 14h14" /></svg>
              Menú
            </button>
            <p className="min-w-0 flex-1 truncate text-sm">
              {current ? (
                <>
                  <span className="hidden text-ink-soft sm:inline">{current.group} <span aria-hidden>/</span> </span>
                  <span className="font-semibold text-ink">{current.label}</span>
                </>
              ) : (
                <span className="font-semibold text-ink">Administració</span>
              )}
            </p>
            <form role="search" onSubmit={jump} className="relative hidden md:block">
              <label htmlFor="admin-jump" className="sr-only">Vés a una secció</label>
              <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="9" r="5.5" /><path d="m13.5 13.5 3 3" /></svg>
              <input
                id="admin-jump"
                type="search"
                list={listId}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Vés a una secció…"
                autoComplete="off"
                className="h-10 w-64 rounded-full border border-[rgb(10_26_58/0.12)] bg-white/80 pr-3 pl-9 text-sm text-ink placeholder:text-ink-faint focus:border-action focus:ring-4 focus:ring-sky-200/70 focus:outline-none"
              />
              <datalist id={listId}>{flat.map((i) => <option key={i.href} value={i.label} />)}</datalist>
            </form>
            {demo ? <span className="hidden rounded-full bg-[#fdf0dc] px-2.5 py-1 text-xs font-medium text-warning sm:inline">Demo</span> : null}
          </div>
        </div>
        <main id="admin-main" className="relative mx-auto max-w-7xl px-4 pt-8 pb-16 lg:px-10">
          {demo ? <DemoBanner /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
