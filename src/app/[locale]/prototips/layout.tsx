import type { ReactNode } from 'react';
import { ProtoBar } from '@/components/proto/proto-bar';

export default function PrototypeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <ProtoBar />
    </>
  );
}
