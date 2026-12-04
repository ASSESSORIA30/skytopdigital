'use client';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** The homepage prototypes bring their own ending, so the global footer is hidden there. */
export function HideOnProto({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname.endsWith('/carta') || /\/prototip(s|os)\/[a-z]+/.test(pathname) ? null : <>{children}</>;
}
