import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('common');
  return (
    <div className="blueprint flex min-h-[80vh] items-center pt-[var(--header-h)]">
      <div className="container-site">
        <p className="wdth-expanded font-extrabold [font-size:var(--text-display)] [line-height:var(--text-display--line-height)]">404</p>
        <Link href="/" className="mt-8 inline-flex rounded-full bg-action px-6 py-3.5 font-medium text-white">SkyTopDigital</Link>
        <span className="sr-only">{t('nav.label')}</span>
      </div>
    </div>
  );
}
