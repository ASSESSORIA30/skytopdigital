import type { CSSProperties, ReactNode } from 'react';
import { SkySymbol } from '@/components/brand/symbol';

/**
 * SKYTOP AERO device and UI mockups, drawn in HTML/CSS (crisp at any size, no screenshots).
 * All content shown inside them is illustrative and labelled as a demo where it looks like data.
 */

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

/** A liquid-glass browser window. */
export function BrowserWindow({ children, url = 'skytopdigital.com', className, style }: { children: ReactNode; url?: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('glass glass-rim overflow-hidden rounded-[1.4rem]', className)} style={style}>
      <div className="flex items-center gap-2 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
        <span className="ml-3 flex-1 truncate rounded-full bg-white/70 px-3 py-1 text-center text-[11px] text-ink-faint">{url}</span>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

/** Miniature premium landing page used inside browser mockups. */
export function MiniSite({ headline, tone = 'sky' }: { headline: string; tone?: 'sky' | 'navy' | 'ice' }) {
  const bg = tone === 'navy' ? 'bg-navy text-white' : tone === 'ice' ? 'bg-glacier text-ink' : 'bg-linear-to-b from-sky-200 to-sky-50 text-ink';
  return (
    <div className={cx('relative aspect-[16/10] overflow-hidden', bg)}>
      <div className="absolute inset-x-5 top-4 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold"><SkySymbol className="h-4 w-4" />Studio</span>
        <span className="flex gap-2">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-6 rounded-full bg-current opacity-30" />)}</span>
      </div>
      <div className="absolute left-5 top-[30%] max-w-[55%]">
        <p className="text-[clamp(0.9rem,2.2vw,1.6rem)] font-light leading-[1.05] tracking-tight">{headline}</p>
        <span className="mt-3 inline-block rounded-full bg-action px-3 py-1 text-[9px] font-medium text-white">Explore</span>
      </div>
      <div className="absolute -right-6 bottom-[-18%] h-[85%] w-[48%] rounded-[40%] bg-linear-to-br from-white/90 via-sky-200 to-electric/60 blur-[1px]" />
      <div className="absolute bottom-4 right-[18%] h-[38%] w-[22%] rounded-2xl border border-white/80 bg-white/40 backdrop-blur-sm" />
    </div>
  );
}

/** A phone frame in glass. */
export function Phone({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('rounded-[2.4rem] bg-linear-to-b from-white to-sky-100 p-[7px] shadow-[var(--shadow-float)]', className)} style={style}>
      <div className="relative overflow-hidden rounded-[2rem] bg-canvas">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink/90" />
        {children}
      </div>
    </div>
  );
}

/** WhatsApp-like AI chat inside a phone. `animate` plays the typing sequence with CSS only. */
export function ChatScreen({ name, messages, typing, demo }: { name: string; messages: { me: boolean; text: string }[]; typing?: string; demo?: string }) {
  return (
    <div className="flex h-full min-h-[22rem] flex-col">
      <div className="flex items-center gap-2 bg-white/80 px-4 pb-3 pt-9 backdrop-blur">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-sky-100"><SkySymbol className="h-5 w-5" /></span>
        <span className="text-xs font-semibold text-ink">{name}</span>
        {demo ? <span className="ml-auto rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-medium text-electric-ink">{demo}</span> : null}
      </div>
      <ul className="flex-1 space-y-2 bg-[linear-gradient(180deg,#eef7ff,#ffffff)] p-3">
        {messages.map((m, i) => (
          <li
            key={i}
            className={cx('aero-pop max-w-[82%] rounded-2xl px-3 py-2 text-[11px] leading-snug', m.me ? 'ml-auto rounded-br-md bg-action text-white' : 'rounded-bl-md bg-white text-ink shadow-sm')}
            style={{ animationDelay: `${0.6 + i * 1.1}s` }}
          >
            {m.text}
          </li>
        ))}
        {typing ? (
          <li className="aero-pop flex w-16 items-center gap-1 rounded-2xl rounded-bl-md bg-white px-3 py-2.5 shadow-sm" style={{ animationDelay: `${0.6 + messages.length * 1.1}s` }} aria-label={typing}>
            {[0, 1, 2].map((d) => <span key={d} className="aero-dot h-1.5 w-1.5 rounded-full bg-ink-faint" style={{ animationDelay: `${d * 0.15}s` }} />)}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/** Compact glass dashboard card with an animated sparkline. Values are illustrative. */
export function DashCard({ title, label, value, demo, className, style }: { title: string; label: string; value: string; demo?: string; className?: string; style?: CSSProperties }) {
  const pts = [8, 14, 11, 19, 16, 25, 22, 31, 28, 36];
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i / (pts.length - 1)) * 200} ${60 - p * 1.4}`).join(' ');
  return (
    <div className={cx('glass glass-rim rounded-[1.4rem] p-4', className)} style={style}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-ink">{title}</p>
        {demo ? <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-medium text-electric-ink">{demo}</span> : null}
      </div>
      <p className="mt-2 text-[11px] text-ink-faint">{label}</p>
      <p className="tabular text-2xl font-semibold tracking-tight text-ink">{value}</p>
      <svg viewBox="0 0 200 64" className="mt-2 w-full" aria-hidden>
        <defs>
          <linearGradient id="dash-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#31c8ff" stopOpacity=".35" /><stop offset="1" stopColor="#31c8ff" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={`${d} L200 64 L0 64 Z`} fill="url(#dash-fill)" />
        <path d={d} fill="none" stroke="#0085f4" strokeWidth="2.5" strokeLinecap="round" className="aero-draw" pathLength={1} />
      </svg>
      <div className="mt-3 flex gap-1.5">
        {['#0085f4', '#31c8ff', '#93d1ff', '#dcefff'].map((c, i) => <span key={c} className="h-1.5 rounded-full" style={{ background: c, flex: 4 - i }} />)}
      </div>
    </div>
  );
}

/** Notification toast in glass. */
export function Toast({ title, sub, className, style }: { title: string; sub: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('glass glass-rim flex items-center gap-3 rounded-2xl px-4 py-3', className)} style={style}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#28c840]/15 text-[#0f7a55]" aria-hidden>
        <svg viewBox="0 0 20 20" className="h-4 w-4"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span>
        <span className="block text-xs font-semibold text-ink">{title}</span>
        <span className="block text-[11px] text-ink-faint">{sub}</span>
      </span>
    </div>
  );
}

/** A CSS-built laptop (lid + base). `open` 0..1 drives the lid angle (used by the MacBook scroll). */
export function Laptop({ children, className, lidStyle }: { children: ReactNode; className?: string; lidStyle?: CSSProperties }) {
  return (
    <div className={cx('relative mx-auto w-full [perspective:2400px]', className)}>
      <div className="relative origin-bottom [transform-style:preserve-3d]" style={lidStyle}>
        <div className="rounded-t-[1.6rem] bg-linear-to-b from-[#e9eef5] to-[#cfd8e3] p-[1.2%] shadow-[var(--shadow-float)]">
          <div className="overflow-hidden rounded-[1rem] bg-ink">
            <div className="aspect-[16/10] overflow-hidden">{children}</div>
          </div>
        </div>
      </div>
      <div className="relative -mt-px h-[3.2%] min-h-3 rounded-b-[40%_100%] bg-linear-to-b from-[#dfe6ef] to-[#b7c3d1] shadow-[0_30px_50px_-30px_rgb(0_40_100/0.6)]">
        <div className="absolute left-1/2 top-0 h-1/2 w-[14%] -translate-x-1/2 rounded-b-xl bg-[#c3ccd8]" />
      </div>
    </div>
  );
}
