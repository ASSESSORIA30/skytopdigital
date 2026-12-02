'use client';
import { Link } from '@/i18n/navigation';
import type { Concept } from './types';

const ITEMS: { id: Concept; letter: string; name: string }[] = [
  { id: 'flow', letter: 'A', name: 'Flow' },
  { id: 'dimension', letter: 'B', name: 'Dimension' },
  { id: 'motion', letter: 'C', name: 'Motion' },
];

/** Small floating switcher shown only on prototypes, to jump between the three concepts. */
export function ProtoBar({ current }: { current: Concept }) {
  return (
    <nav aria-label="Prototips" className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-full bg-navy/90 p-1 text-xs text-white shadow-[0_12px_30px_-10px_rgb(0_24_82/0.6)] backdrop-blur">
      <Link href="/prototips" className="rounded-full px-3 py-2 text-white/70 hover:text-white">Prototips</Link>
      {ITEMS.map((i) => (
        <Link
          key={i.id}
          href={{ pathname: '/prototips/[concept]', params: { concept: i.id } }}
          aria-current={i.id === current ? 'page' : undefined}
          className={`rounded-full px-3 py-2 font-medium ${i.id === current ? 'bg-white text-navy' : 'text-white/80 hover:text-white'}`}
        >
          {i.letter}<span className="hidden sm:inline"> · {i.name}</span>
        </Link>
      ))}
    </nav>
  );
}
