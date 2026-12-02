import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ScenePreview } from './preview';

/** Development-only page used by e2e/tools/poster.mjs to render the hero posters. */
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <Suspense>
      <ScenePreview />
    </Suspense>
  );
}
