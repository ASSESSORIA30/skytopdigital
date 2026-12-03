import type { Locale } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { CONCEPTS } from './types';
import { creativeStyles, styleConfigurator } from './styles';
import s from './creative-showcase.module.css';

export function CreativeShowcase({ locale, standalone = false }: { locale: Locale; standalone?: boolean }) {
  const ca = locale === 'ca';
  const Heading = standalone ? 'h1' : 'h2';

  return (
    <section id="estils" aria-labelledby="estils-heading" className={`container-site pb-24 md:pb-32 ${standalone ? 'pt-[calc(var(--header-h)+4rem)]' : 'pt-20 md:pt-28'}`}>
      <Heading id="estils-heading" className="font-light tracking-[-0.05em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
        {ca ? 'Imagina la teva web' : 'Imagina tu web'}
      </Heading>
      <p className="mt-5 max-w-[54ch] text-lg text-ink-soft">
        {ca ? 'Explora tres demostracions de disseny i combina les idees que t’agradaria portar al teu projecte.' : 'Explora tres demostraciones de diseño y combina las ideas que te gustaría llevar a tu proyecto.'}
      </p>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {CONCEPTS.map((concept) => {
          const style = creativeStyles[concept];
          return (
            <article key={concept} className={s.card} data-style={concept}>
              <div aria-hidden className={s.art}><span /><span /><span /></div>
              <div className={s.body}>
                <h3 className="text-3xl font-semibold tracking-tight">{style.name}</h3>
                <p className="mt-3 min-h-[3em] leading-normal">{style[locale]}</p>
                <div className={s.swatches} aria-hidden>{style.palette.map((color) => <span key={color} style={{ backgroundColor: color }} />)}</div>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Link prefetch={false} href={{ pathname: '/prototips/[concept]', params: { concept } }} className={s.explore}>
                    Explora {style.name}
                  </Link>
                  <Link href={styleConfigurator(concept)} className="rounded-sm font-medium underline underline-offset-4">
                    {ca ? 'Vull una web amb aquest estil' : 'Quiero una web con este estilo'}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <Link href={{ pathname: '/configurador', query: { estil: 'combina' } }} className="mt-8 inline-flex rounded-full border border-line-strong px-6 py-3 font-medium text-ink hover:bg-sky-50">
        {ca ? 'Combina idees d’estils diferents' : 'Combina ideas de distintos estilos'}
      </Link>
    </section>
  );
}
