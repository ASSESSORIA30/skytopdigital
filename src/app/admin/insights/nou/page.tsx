import type { Metadata } from 'next';
import { PageHeader, DemoBanner } from '@/components/admin/ui';
import { requireStaff } from '@/lib/admin-guard';
import { NewPostForm } from '../editor';

export const metadata: Metadata = { title: 'Nou article' };

export default async function NewPostPage() {
  const ctx = await requireStaff();
  return (
    <>
      <PageHeader title="Nou article" description="Comença amb el títol, l’idioma i la categoria. Després podràs fer servir l’assistent d’IA." />
      {ctx.demo ? <DemoBanner>Mode demostració: no es poden crear articles.</DemoBanner> : <NewPostForm />}
    </>
  );
}
