'use client';

import { useState, type CSSProperties } from 'react';
import { SkySymbol } from '@/components/brand/symbol';
import { FakeTag, Segmented, cx, useCopy } from '../ui';
import s from '../lab.module.css';

type Layout = 'editorial' | 'centered' | 'split';
type Palette = 'sky' | 'night' | 'glacier' | 'sand';
type Type = 'light' | 'bold' | 'wide' | 'serif';
type Motion = 'none' | 'soft' | 'lively';
type Device = 'desktop' | 'mobile';

const PALETTES: Record<Palette, { bg: string; fg: string; soft: string; accent: string; onAccent: string; orb: string; card: string; swatch: string[] }> = {
  sky: { bg: 'linear-gradient(180deg,#bfe3ff 0%,#eef7ff 70%)', fg: '#0a1a3a', soft: '#3e4e6c', accent: '#0070e0', onAccent: '#ffffff', orb: 'linear-gradient(140deg,#ffffff,#93d1ff 45%,#0085f4)', card: 'rgb(255 255 255 / 0.6)', swatch: ['#bfe3ff', '#0070e0', '#0a1a3a'] },
  night: { bg: 'radial-gradient(120% 90% at 80% 0%,#0a4fa3 0%,#001852 60%)', fg: '#ffffff', soft: '#bfe3ff', accent: '#31c8ff', onAccent: '#001852', orb: 'linear-gradient(140deg,#31c8ff,#0a4fa3 55%,#001852)', card: 'rgb(255 255 255 / 0.1)', swatch: ['#001852', '#31c8ff', '#ffffff'] },
  glacier: { bg: 'linear-gradient(160deg,#ffffff 0%,#e6f4fb 60%,#dcefff 100%)', fg: '#022a6e', soft: '#3e4e6c', accent: '#0a4fa3', onAccent: '#ffffff', orb: 'linear-gradient(160deg,#e6f4fb,#bfe3ff 50%,#7fb8e6)', card: 'rgb(255 255 255 / 0.7)', swatch: ['#e6f4fb', '#0a4fa3', '#022a6e'] },
  sand: { bg: 'linear-gradient(170deg,#fbf6ef 0%,#f1e6d6 100%)', fg: '#2b2118', soft: '#5f4b3a', accent: '#9a4a18', onAccent: '#ffffff', orb: 'linear-gradient(140deg,#fff7ea,#e8c9a2 50%,#b9784a)', card: 'rgb(255 255 255 / 0.55)', swatch: ['#f1e6d6', '#9a4a18', '#2b2118'] },
};

const TYPE: Record<Type, CSSProperties> = {
  light: { fontWeight: 300, letterSpacing: '-0.035em', fontVariationSettings: "'wdth' 100" },
  bold: { fontWeight: 700, letterSpacing: '-0.04em', fontVariationSettings: "'wdth' 100" },
  wide: { fontWeight: 600, letterSpacing: '-0.02em', fontVariationSettings: "'wdth' 125" },
  serif: { fontFamily: 'ui-serif, Georgia, "Times New Roman", serif', fontWeight: 400, letterSpacing: '-0.02em' },
};

const ca = {
  title: 'Estudi web',
  sub: 'Compon una landing per a un estudi d’arquitectura fictici',
  fake: 'Dades fictícies',
  controls: 'Controls del disseny',
  layout: 'Composició',
  layouts: { editorial: 'Editorial', centered: 'Centrada', split: 'Partida' } as Record<Layout, string>,
  palette: 'Paleta',
  palettes: { sky: 'Cel', night: 'Nit', glacier: 'Glaciar', sand: 'Sorra' } as Record<Palette, string>,
  type: 'Tipografia',
  types: { light: 'Lleugera', bold: 'Contundent', wide: 'Expandida', serif: 'Serif' } as Record<Type, string>,
  motion: 'Moviment',
  motions: { none: 'Cap', soft: 'Suau', lively: 'Viu' } as Record<Motion, string>,
  device: 'Vista',
  devices: { desktop: 'Escriptori', mobile: 'Mòbil' } as Record<Device, string>,
  preview: 'Vista prèvia de la web',
  brand: 'Estudi Demo',
  nav: ['Projectes', 'Estudi', 'Contacte'],
  headline: 'Espais que respiren llum.',
  lead: 'Arquitectura i interiorisme per a cases i locals que es fan servir cada dia.',
  cta: 'Veure projectes',
  cta2: 'Parlem',
  projects: ['Casa Pati', 'Local Brisa', 'Àtic Mar'],
  note: 'Cada combinació es mostra al moment. A la web real, la direcció d’art la definim amb tu.',
};
const es: typeof ca = {
  title: 'Estudio web',
  sub: 'Compón una landing para un estudio de arquitectura ficticio',
  fake: 'Datos ficticios',
  controls: 'Controles del diseño',
  layout: 'Composición',
  layouts: { editorial: 'Editorial', centered: 'Centrada', split: 'Partida' },
  palette: 'Paleta',
  palettes: { sky: 'Cielo', night: 'Noche', glacier: 'Glaciar', sand: 'Arena' },
  type: 'Tipografía',
  types: { light: 'Ligera', bold: 'Contundente', wide: 'Expandida', serif: 'Serif' },
  motion: 'Movimiento',
  motions: { none: 'Ninguno', soft: 'Suave', lively: 'Vivo' },
  device: 'Vista',
  devices: { desktop: 'Escritorio', mobile: 'Móvil' },
  preview: 'Vista previa de la web',
  brand: 'Estudio Demo',
  nav: ['Proyectos', 'Estudio', 'Contacto'],
  headline: 'Espacios que respiran luz.',
  lead: 'Arquitectura e interiorismo para casas y locales que se usan cada día.',
  cta: 'Ver proyectos',
  cta2: 'Hablemos',
  projects: ['Casa Patio', 'Local Brisa', 'Ático Mar'],
  note: 'Cada combinación se muestra al momento. En la web real, la dirección de arte la definimos contigo.',
};

export default function WebStudioDemo() {
  const c = useCopy({ ca, es });
  const [layout, setLayout] = useState<Layout>('editorial');
  const [palette, setPalette] = useState<Palette>('sky');
  const [type, setType] = useState<Type>('light');
  const [motion, setMotion] = useState<Motion>('soft');
  const [device, setDevice] = useState<Device>('desktop');
  const p = PALETTES[palette];
  const mobile = device === 'mobile';
  const orbMotion = motion === 'none' ? '' : motion === 'soft' ? s.floatSlow : s.float;
  const t = 'transition-[background,color,border-color,box-shadow] duration-700 ease-[var(--ease-altitude)]';

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(80%_70%_at_100%_0%,#ffffff_0%,transparent_60%),radial-gradient(60%_60%_at_0%_100%,#93d1ff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
      <section className="glass glass-rim flex flex-col gap-4 rounded-[1.6rem] p-4 lg:order-none" aria-labelledby="ws-controls">
        <div>
          <h2 id="ws-controls" className="text-xl font-light tracking-[-0.02em] text-ink">{c.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{c.sub}</p>
          <FakeTag className="mt-2">{c.fake}</FakeTag>
        </div>
        <Segmented legend={c.layout} name="ws-layout" value={layout} onChange={setLayout} size="sm" options={(['editorial', 'centered', 'split'] as Layout[]).map((v) => ({ value: v, label: c.layouts[v] }))} />
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-ink-soft">{c.palette}</legend>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(PALETTES) as Palette[]).map((k) => (
              <label key={k} className="relative flex cursor-pointer flex-col items-center gap-1">
                <input type="radio" name="ws-palette" value={k} checked={palette === k} onChange={() => setPalette(k)} className="peer sr-only" />
                <span className={cx('flex h-11 w-full overflow-hidden rounded-xl ring-1 ring-ink/10 transition-shadow peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action', palette === k && 'shadow-[0_0_0_2px_white,0_0_0_4px_var(--color-action)]')} aria-hidden>
                  {PALETTES[k].swatch.map((sw) => <span key={sw} className="flex-1" style={{ background: sw }} />)}
                </span>
                <span className={cx('text-xs', palette === k ? 'font-semibold text-ink' : 'text-ink-soft')}>{c.palettes[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Segmented legend={c.type} name="ws-type" value={type} onChange={setType} size="sm" options={(['light', 'bold', 'wide', 'serif'] as Type[]).map((v) => ({ value: v, label: c.types[v] }))} />
        <Segmented legend={c.motion} name="ws-motion" value={motion} onChange={setMotion} size="sm" options={(['none', 'soft', 'lively'] as Motion[]).map((v) => ({ value: v, label: c.motions[v] }))} />
        <Segmented legend={c.device} name="ws-device" value={device} onChange={setDevice} size="sm" options={(['desktop', 'mobile'] as Device[]).map((v) => ({ value: v, label: c.devices[v] }))} />
        <p className="mt-auto text-xs leading-relaxed text-ink-faint">{c.note}</p>
      </section>

      <div className="flex min-h-[30rem] items-center justify-center rounded-[1.6rem] p-1 sm:p-3">
        <div
          role="img"
          aria-label={`${c.preview}: ${c.layouts[layout]}, ${c.palettes[palette]}, ${c.types[type]}, ${c.motions[motion]}`}
          className={cx('glass glass-rim w-full overflow-hidden transition-[max-width,border-radius] duration-700 ease-[var(--ease-altitude)]', mobile ? 'max-w-[20rem] rounded-[2.2rem]' : 'max-w-[60rem] rounded-[1.4rem]')}
        >
          <div className={cx('flex items-center gap-1.5 px-4 py-2.5', mobile && 'justify-center')} aria-hidden>
            {mobile ? <span className="h-4 w-16 rounded-full bg-ink/85" /> : (
              <>
                {['#ff6159', '#ffbd2e', '#28c840'].map((col) => <span key={col} className="h-2.5 w-2.5 rounded-full opacity-80" style={{ background: col }} />)}
                <span className="ml-3 flex-1 truncate rounded-full bg-white/70 px-3 py-1 text-center text-[11px] text-ink-faint">estudi-demo.test</span>
              </>
            )}
          </div>
          <div className={cx('@container relative overflow-hidden', t, mobile ? 'min-h-[34rem]' : 'aspect-[16/10] min-h-[22rem]')} style={{ background: p.bg, color: p.fg }} aria-hidden>
            {/* Nav */}
            <div className="relative z-10 flex items-center justify-between px-[5%] pt-[3.5%]">
              <span className="flex items-center gap-2 text-sm font-semibold"><SkySymbol className="h-6 w-6" />{c.brand}</span>
              {mobile ? (
                <span className="flex flex-col gap-1"><span className="h-[2px] w-5 rounded bg-current" /><span className="h-[2px] w-5 rounded bg-current" /></span>
              ) : (
                <span className="hidden gap-5 text-xs @lg:flex" style={{ color: p.soft }}>{c.nav.map((n) => <span key={n}>{n}</span>)}</span>
              )}
            </div>

            <div key={`${layout}-${mobile}`} className={cx('relative z-10 px-[5%]', motion === 'lively' && 'aero-pop', layout === 'centered' && 'text-center', layout === 'split' && !mobile && 'grid grid-cols-2 items-center gap-8')}>
              <div className={cx(layout === 'centered' ? 'mx-auto mt-[6%] max-w-[80%]' : layout === 'split' && !mobile ? 'mt-[4%]' : 'mt-[7%] max-w-[64%]', mobile && 'mt-10 max-w-full')}>
                <p className={cx('leading-[0.98]', mobile ? 'text-[2.4rem]' : layout === 'editorial' ? 'text-[clamp(1.5rem,7.4cqw,4.4rem)]' : layout === 'split' ? 'text-[clamp(1.4rem,5.4cqw,3.6rem)]' : 'text-[clamp(1.5rem,6.4cqw,3.6rem)]')} style={TYPE[type]}>
                  {c.headline}
                </p>
                <p className={cx('mt-4 hidden text-sm leading-relaxed @xs:block max-w-[min(38ch,100%)]', layout === 'centered' && 'mx-auto')} style={{ color: p.soft }}>{c.lead}</p>
                <div className={cx('mt-5 flex gap-2', layout === 'centered' && 'justify-center')}>
                  <span className={cx('rounded-full px-4 py-2 text-xs font-semibold', t)} style={{ background: p.accent, color: p.onAccent }}>{c.cta}</span>
                  <span className={cx('rounded-full border px-4 py-2 text-xs font-medium', t)} style={{ borderColor: p.soft }}>{c.cta2}</span>
                </div>
              </div>
              {layout === 'split' && !mobile ? (
                <div className={cx('relative mt-[4%] aspect-square w-[80%] justify-self-center rounded-[38%_62%_55%_45%]', orbMotion, t)} style={{ background: p.orb }} />
              ) : null}
            </div>

            {layout !== 'split' || mobile ? (
              <div
                className={cx('absolute rounded-[42%_58%_60%_40%]', orbMotion, t, layout === 'centered' ? 'bottom-[-38%] left-1/2 h-[70%] w-[60%] -translate-x-1/2 opacity-90' : 'bottom-[-14%] right-[-6%] h-[78%] w-[44%]', mobile && 'bottom-[-10%] right-[-20%] h-[40%] w-[90%]')}
                style={{ background: p.orb }}
              />
            ) : null}

            {!mobile ? (
              <div className={cx('absolute bottom-[6%] z-10 hidden gap-3 @2xl:flex', layout === 'centered' ? '@2xl:hidden' : 'right-[4%]')}>
                {c.projects.map((n, i) => (
                  <span key={n} className={cx('rounded-xl px-3 pb-2 pt-10 text-[11px] font-medium backdrop-blur-md', t, motion === 'lively' && s.float)} style={{ background: p.card, animationDelay: `${i * 0.6}s` }}>
                    {n}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
