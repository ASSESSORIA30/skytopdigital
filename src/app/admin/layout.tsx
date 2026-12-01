import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/shell';
import { requireStaff } from '@/lib/admin-guard';
import { archivo } from '@/fonts';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'Administració', template: '%s · SkyTopDigital Admin' },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await requireStaff();
  return (
    <html lang="ca" className={archivo.variable}>
      <body className="bg-night-900 text-ice">
        <AdminShell role={ctx.demo ? 'admin' : ctx.user.role} userName={ctx.demo ? 'Demo' : (ctx.user.fullName ?? ctx.user.email ?? '')} demo={ctx.demo}>
          {children}
        </AdminShell>
      </body>
    </html>
  );
}
