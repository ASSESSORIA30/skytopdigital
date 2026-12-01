'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '@/i18n/routing';

/**
 * Pages with localized slugs (services, insights) register the URL of their translation here so the
 * language switcher lands on the equivalent page instead of a 404.
 */
type Alternates = Partial<Record<Locale, string>>;
const Ctx = createContext<{ alternates: Alternates; set: (a: Alternates) => void }>({ alternates: {}, set: () => {} });

export function AlternatesProvider({ children }: { children: ReactNode }) {
  const [alternates, set] = useState<Alternates>({});
  return <Ctx.Provider value={{ alternates, set }}>{children}</Ctx.Provider>;
}
export const useAlternates = () => useContext(Ctx).alternates;

export function SetAlternates({ alternates }: { alternates: Alternates }) {
  const { set } = useContext(Ctx);
  const key = JSON.stringify(alternates);
  useEffect(() => {
    set(JSON.parse(key) as Alternates);
    return () => set({});
  }, [key, set]);
  return null;
}
