import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

export const metadata: Metadata = { title: 'Prototips de portada', robots: { index: false, follow: false } };

const CONCEPTS = [
  {
    id: 'flow', letter: 'A', name: 'Flow',
    ca: 'Una cinta de vidre líquid, nascuda del plec del logotip, que flueix per tota la pàgina, reacciona al cursor i es transforma amb el scroll.',
    es: 'Una cinta de vidrio líquido, nacida del pliegue del logotipo, que fluye por toda la página, reacciona al cursor y se transforma con el scroll.',
  },
  {
    id: 'dimension', letter: 'B', name: 'Dimension',
    ca: 'Un espai arquitectònic tridimensional construït amb les peces del símbol. La càmera el recorre mentre fas scroll.',
    es: 'Un espacio arquitectónico tridimensional construido con las piezas del símbolo. La cámara lo recorre mientras haces scroll.',
  },
  {
    id: 'motion', letter: 'C', name: 'Motion',
    ca: 'Tipografia cinètica a gran format, màscares i composició editorial. El moviment és la direcció d’art.',
    es: 'Tipografía cinética a gran formato, máscaras y composición editorial. El movimiento es la dirección de arte.',
  },
] as const;

export default async function PrototypesIndex({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="container-site min-h-screen pb-24 pt-[calc(var(--header-h)+5rem)]">
      <h1 className="max-w-4xl font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
        {locale === 'ca' ? 'Tres direccions per a la portada.' : 'Tres direcciones para la portada.'}
      </h1>
      <p className="mt-6 max-w-[60ch] text-lg text-ink-soft">
        {locale === 'ca'
          ? 'Cada prototip és interactiu: mou el cursor i fes scroll. Millor en un ordinador amb targeta gràfica; al mòbil es mostren versions adaptades.'
          : 'Cada prototipo es interactivo: mueve el cursor y haz scroll. Mejor en un ordenador con tarjeta gráfica; en el móvil se muestran versiones adaptadas.'}
      </p>
      <ul className="mt-16 border-t border-line">
        {CONCEPTS.map((c) => (
          <li key={c.id} className="border-b border-line">
            <Link href={{ pathname: '/prototips/[concept]', params: { concept: c.id } }} className="group grid gap-4 py-10 md:grid-cols-[8rem_1fr_1.2fr] md:items-baseline">
              <span className="tabular text-sm text-electric-ink">{locale === 'ca' ? 'Prototip' : 'Prototipo'} {c.letter}</span>
              <span className="font-light tracking-[-0.04em] text-ink transition-colors group-hover:text-action [font-size:clamp(2.6rem,1.5rem+4vw,6rem)] [line-height:0.95]">{c.name}</span>
              <span className="max-w-[48ch] text-lg text-ink-soft">{c[locale]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
