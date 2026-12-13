import type { Locale } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { CONCEPTS, type Concept } from './types';
import { creativeStyles, styleConfigurator } from './styles';
import s from './creative-showcase.module.css';

const proposals = {
  flow: {
    ca: { title: 'Elegant, fluid i premium', suited: 'Per a marques de serveis, tecnologia i arquitectura.', sample: 'Tot flueix.', sub: 'Una experiència que inspira confiança.' },
    es: { title: 'Elegante, fluido y premium', suited: 'Para marcas de servicios, tecnología y arquitectura.', sample: 'Todo fluye.', sub: 'Una experiencia que inspira confianza.' },
  },
  dimension: {
    ca: { title: 'Immersiu, tridimensional i diferencial', suited: 'Per a productes, projectes singulars i marques innovadores.', sample: 'Més enllà.', sub: 'Dona una nova dimensió a la teva marca.' },
    es: { title: 'Inmersivo, tridimensional y diferencial', suited: 'Para productos, proyectos singulares y marcas innovadoras.', sample: 'Más allá.', sub: 'Dale una nueva dimensión a tu marca.' },
  },
  motion: {
    ca: { title: 'Dinàmic, atrevit i memorable', suited: 'Per a comerços, restauració i marques que volen destacar.', sample: 'FES-TE VEURE.', sub: 'Ritme, caràcter i energia.' },
    es: { title: 'Dinámico, atrevido y memorable', suited: 'Para comercios, restauración y marcas que quieren destacar.', sample: 'HAZTE VER.', sub: 'Ritmo, carácter y energía.' },
  },
} satisfies Record<Concept, Record<Locale, { title: string; suited: string; sample: string; sub: string }>>;

export function CreativeShowcase({ locale, standalone = false }: { locale: Locale; standalone?: boolean }) {
  const ca = locale === 'ca';
  const Heading = standalone ? 'h1' : 'h2';

  return (
    <section id="estils" aria-labelledby="estils-heading" className={s.section} data-standalone={standalone}>
      <div className="container-site">
        <div className={s.intro}>
          <div>
            <p className={s.kicker}><span>01</span> / {ca ? 'PROPOSTES DE DISSENY WEB' : 'PROPUESTAS DE DISEÑO WEB'}</p>
            <Heading id="estils-heading" className={s.heading}>{ca ? 'Imagina la teva web' : 'Imagina tu web'}</Heading>
          </div>
          <p className={s.introText}>{ca ? 'Tres direccions creatives per a la mateixa web. Tria l’estil que millor representi el teu negoci, prova’l en una demo real o combina’n els efectes. El disseny s’adaptarà a la teva marca.' : 'Tres direcciones creativas para la misma web. Elige el estilo que mejor represente tu negocio, pruébalo en una demo real o combina sus efectos. El diseño se adaptará a tu marca.'}</p>
        </div>
        <div className={s.proposals}>
          {CONCEPTS.map((concept, index) => {
            const style = creativeStyles[concept];
            const proposal = proposals[concept][locale];
            return (
              <article key={concept} className={s.row} data-style={concept}>
                <div className={s.body}>
                  <span className={s.index}>{ca ? 'ESTIL' : 'ESTILO'} / {String(index + 1).padStart(2, '0')}</span>
                  <h3 className={s.name}>{style.name}</h3>
                  <p className={s.descriptor}>{proposal.title}</p>
                  <p className={s.description}>{style[locale]}</p>
                  <p className={s.suited}>{proposal.suited}</p>
                  <div className={s.swatches} aria-hidden>{style.palette.map(color => <span key={color} style={{ backgroundColor: color }} />)}</div>
                  <div className={s.actions}>
                    <Link prefetch={false} href={{ pathname: '/prototips/[concept]', params: { concept } }} className={s.explore} aria-label={'Explora ' + style.name}>
                      {ca ? 'Veure demo interactiva' : 'Ver demo interactiva'} <span aria-hidden>↗</span>
                    </Link>
                    <Link href={styleConfigurator(concept)} className={s.select}>
                      {ca ? 'Vull una web amb aquest estil' : 'Quiero una web con este estilo'} <span aria-hidden>↗</span>
                    </Link>
                  </div>
                </div>
                <Link prefetch={false} href={{ pathname: '/prototips/[concept]', params: { concept } }} className={s.preview}
                  aria-label={(ca ? 'Obre la demo de ' : 'Abrir la demo de ') + style.name} data-preview-link={concept}>
                  <div className={s.browser} aria-hidden="true">
                    <div className={s.browserBar}><i/><i/><i/><span>SKYTOP / {style.name}</span></div>
                    <div className={s.mockPage}>
                      <div className={s.art}><span/><span/><span/></div>
                      <div className={s.mockNav}><b>BRAND.</b><span>{ca ? 'Inici · Projectes · Contacte' : 'Inicio · Proyectos · Contacto'}</span><b>↗</b></div>
                      <div className={s.mockContent}>
                        <span className={s.mockEyebrow}>{ca ? 'CONCEPTE DE DISSENY' : 'CONCEPTO DE DISEÑO'} / 0{index + 1}</span>
                        <strong>{proposal.sample}</strong>
                        <span className={s.mockSub}>{proposal.sub}</span>
                        <span className={s.mockButton}>{ca ? 'Descobreix més' : 'Descubre más'} ↗</span>
                      </div>
                    </div>
                  </div>
                  <span className={s.previewLabel}>{ca ? 'EXEMPLE VISUAL · PERSONALITZABLE' : 'EJEMPLO VISUAL · PERSONALIZABLE'}</span>
                  <span className={s.previewAction} aria-hidden="true">{ca ? 'Obre la demo' : 'Abrir la demo'} <b>↗</b></span>
                </Link>
              </article>
            );
          })}
        </div>
        <div className={s.combine}>
          <div><h3>{ca ? 'No t’has de quedar amb un de sol.' : 'No tienes que quedarte con uno solo.'}</h3><p>{ca ? 'Podem combinar els efectes dels tres estils i crear una proposta completament teva.' : 'Podemos combinar los efectos de los tres estilos y crear una propuesta completamente tuya.'}</p></div>
          <Link href={{ pathname: '/configurador', query: { estil: 'combina' } }} className={s.combineLink}>
            {ca ? 'Combina idees d’estils diferents' : 'Combina ideas de distintos estilos'} <span aria-hidden>↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
