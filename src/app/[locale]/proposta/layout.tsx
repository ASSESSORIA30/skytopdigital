import type { ReactNode } from 'react';
import { ScopedMessages } from '@/components/site/scoped-messages';

export default function Layout({ children }: { children: ReactNode }) {
  return <ScopedMessages namespaces={['advisor']}>{children}</ScopedMessages>;
}
