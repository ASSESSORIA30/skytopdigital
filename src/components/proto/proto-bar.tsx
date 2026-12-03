'use client';

import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { AudioDock } from './audio-dock';
import { creativeStyles, selectedStyles } from './styles';
import { CONCEPTS } from './types';
import s from './proto-dock.module.css';

export function ProtoBar() {
  const pathname = usePathname();
  const ca = useLocale() === 'ca';
  const [current] = selectedStyles(pathname.split('/').filter(Boolean).at(-1));

  if (!current) return null;
  return (
    <div className={s.dock} data-style={current}>
      <nav className={s.links} aria-label={ca ? 'Estils creatius' : 'Estilos creativos'}>
        <Link href="/prototips" className={s.control}>
          {ca ? 'Estils' : 'Estilos'}
        </Link>
        {CONCEPTS.map((concept, index) => (
          <Link
            key={concept}
            prefetch={false}
            href={{ pathname: '/prototips/[concept]', params: { concept } }}
            aria-current={concept === current ? 'page' : undefined}
            aria-label={creativeStyles[concept].name}
            className={s.control}
          >
            <span className={s.short}>{'ABC'[index]}</span>
            <span className={s.long}>{creativeStyles[concept].name}</span>
          </Link>
        ))}
      </nav>
      <AudioDock concept={current} ca={ca} />
    </div>
  );
}
