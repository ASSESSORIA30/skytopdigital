'use client';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import { styleConfigurator } from '../styles';
import { symbolPaths } from '@/components/brand/logo-data';
import { Magnetic } from '../magnetic';
import type { ProtoCopy, ProtoProject } from '../types';
import { MQ, ScrollTrigger, SplitText, eases, gsap, useGSAP } from './setup';
import { allowsVideo, createLens, parseAxes, playOnly, stopVideo } from './kinetic';
import styles from './motion.module.css';

type Labels = { pause: string; play: string; videoPause: string; videoPlay: string };

/** Geometry of the symbol in its own 960 space (see logo-data.ts). */
const VIEWBOX = 910; // SkySymbol viewBox = "20 30 910 910"
const CENTER = { x: 475, y: 485 };
/** A point with ~212 units of solid shape around it: the portal ends zoomed on it. */
const SOLID = { x: 552, y: 515, r: 212 };
const PIECES = ['peak', 'base', 'core', 'ribbon'] as const;


/** The real ModularDom capture inside a line of the headline. Click toggles playback. */
function PillVideo({ project, labels }: { project: ProtoProject; labels: Labels }) {
  const video = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const media = project.media.desktop;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !allowsVideo()) return;
    // The headline paints and settles first; the video is fetched afterwards.
    const id = window.setTimeout(() => setArmed(true), 1600);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    const v = video.current;
    if (!armed || !v) return;
    if (paused) stopVideo(v);
    else playOnly(v);
    return () => stopVideo(v);
  }, [armed, paused]);

  if (!media) return null;
  const playing = armed && !paused;
  return (
    <button
      type="button"
      className={styles.pill}
      data-pill
      data-ready={ready ? '' : undefined}
      data-user-paused={paused ? '' : undefined}
      data-cursor={project.name}
      aria-label={`${playing ? labels.videoPause : labels.videoPlay}: ${project.name}`}
      onClick={() => {
        if (!armed) setArmed(true);
        else setPaused((p) => !p);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media.poster} alt="" width={media.width} height={media.height} decoding="async" fetchPriority="low" />
      {armed ? (
        <video ref={video} muted loop playsInline preload="none" aria-hidden tabIndex={-1} onCanPlay={() => setReady(true)}>
          {media.webm ? <source src={media.webm} type="video/webm" /> : null}
          {media.mp4 ? <source src={media.mp4} type="video/mp4" /> : null}
        </video>
      ) : null}
    </button>
  );
}

function Glyph() {
  return (
    <svg viewBox="180 30 750 600" className={styles.glyph} aria-hidden>
      <path d={symbolPaths.peak} />
    </svg>
  );
}

function Marquee({ dir, speed, className, items }: { dir: 1 | -1; speed: number; className?: string; items: string[] }) {
  return (
    <div className={`${styles.marquee} ${className}`} data-marquee={dir} data-speed={speed} aria-hidden>
      <div className={styles.track}>
        {[0, 1, 2, 3].map((copyIndex) => (
          <ul key={copyIndex} className={styles.group} data-clone={copyIndex > 0 ? '' : undefined}>
            {items.map((item) => (
              <li key={item}>
                {item}
                <Glyph />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function ActOne({ copy, projects, labels }: { copy: ProtoCopy; projects: ProtoProject[]; labels: Labels }) {
  const stage = useRef<HTMLDivElement>(null);
  const loops = useRef<gsap.core.Tween[]>([]);
  const inView = useRef(true);
  const userPaused = useRef(false);
  const [paused, setPaused] = useState(false);

  const [a1 = '', ...aRest] = copy.titleA.split(' ');
  const bWords = copy.titleB.split(' ');
  const b1 = bWords[0] ?? '';
  const bLast = bWords.length > 1 ? (bWords[bWords.length - 1] ?? '') : '';
  const bMid = bWords.slice(1, -1).join(' ');
  const locale = useLocale();
  const pillProject = projects.find((p) => p.media.desktop);

  useEffect(() => {
    userPaused.current = paused;
    for (const loop of loops.current) {
      if (paused || !inView.current) loop.pause();
      else loop.play();
    }
  }, [paused]);

  useGSAP(
    () => {
      const el = stage.current;
      if (!el) return;
      const { flight } = eases();
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();

      mm.add({ motion: MQ.motion, desktop: MQ.desktop, fine: MQ.fine }, (ctx) => {
        const { motion, desktop, fine } = ctx.conditions as Record<'motion' | 'desktop' | 'fine', boolean>;
        if (!motion) return;

        const hero = q('[data-hero]')[0] as HTMLElement;
        const blue = q('[data-blue]')[0] as HTMLElement;
        const facets = q('[data-facets]')[0] as unknown as SVGSVGElement;
        const facetGroup = q('[data-facet-group]')[0] as unknown as SVGGElement;
        const seed = q('[data-seed]')[0] as HTMLElement;
        const clipPaths = gsap.utils.toArray<SVGPathElement>('[data-portal-clip] path', el);
        const frags = q('[data-frag]') as HTMLElement[];
        el.dataset.pinned = '';

        /* ── 1 · Kinetic headline: every letter morphs towards its opposite under the pointer ── */
        const fs = parseFloat(getComputedStyle(q('[data-line]')[0] as HTMLElement).fontSize) || 160;
        const lens = createLens(fs * 0.85, fs * 0.62);
        for (const frag of frags) {
          const split = SplitText.create(frag, { type: 'chars', charsClass: styles.char, tag: 'span', aria: 'none' });
          lens.add(split.chars as HTMLElement[], parseAxes(frag.dataset.rest, [100, 400]), parseAxes(frag.dataset.peak, [100, 400]));
        }
        const state = { p: 0 };
        let pointerIn = false;
        const sweep = { x: 0 };
        // One pass of the lens across the whole headline closes the intro (also on touch devices).
        const intro = gsap.delayedCall(1.75, () => {
          if (state.p > 0.01) return;
          lens.measure();
          lens.power(1);
          gsap.fromTo(
            sweep,
            { x: -fs },
            {
              x: window.innerWidth + fs,
              duration: 2.1,
              ease: 'sine.inOut',
              onUpdate: () => {
                if (!pointerIn) lens.point(sweep.x, null);
              },
              onComplete: () => {
                if (!pointerIn) lens.power(0);
              },
            },
          );
        });
        const onMove = (e: PointerEvent) => {
          if (state.p > 0.01 || intro.progress() < 1) return;
          if (!pointerIn) {
            pointerIn = true;
            lens.measure();
          }
          lens.point(e.clientX, e.clientY);
          lens.power(1);
        };
        const onLeave = () => {
          pointerIn = false;
          lens.power(0);
        };
        if (fine) {
          hero.addEventListener('pointermove', onMove);
          hero.addEventListener('pointerleave', onLeave);
        }

        /* ── 2 · Portal: the inline symbol grows into the blue field ── */
        let seedBox: { cx: number; cy: number; s: number } | null = null;
        let W = el.clientWidth;
        let H = el.clientHeight;
        let covered = false;
        const lerp = gsap.utils.interpolate;
        const fade = gsap.utils.pipe(gsap.utils.mapRange(0.03, 0.5, 1, 0), gsap.utils.clamp(0, 1));
        const pillVideo = () => q('[data-pill] video')[0] as HTMLVideoElement | undefined;
        const render = () => {
          const p = state.p;
          if (p <= 0.0005) {
            covered = false;
            hero.style.visibility = '';
            blue.style.clipPath = '';
            blue.style.visibility = 'hidden';
            facets.style.visibility = 'hidden';
            seed.style.visibility = '';
            seedBox = null;
            return;
          }
          if (!seedBox) {
            const r = seed.getBoundingClientRect();
            const o = el.getBoundingClientRect();
            seedBox = { cx: r.left - o.left + r.width / 2, cy: r.top - o.top + r.height / 2, s: r.width / VIEWBOX };
            lens.power(0);
          }
          const full = p >= 0.999;
          if (full !== covered) {
            covered = full;
            hero.style.visibility = full ? 'hidden' : '';
            blue.style.clipPath = full ? 'none' : '';
            const v = pillVideo();
            if (full) stopVideo(v);
            else if (v && !q('[data-pill]')[0]?.hasAttribute('data-user-paused')) playOnly(v);
          }
          blue.style.visibility = 'visible';
          seed.style.visibility = 'hidden';
          if (full) {
            facets.style.visibility = 'hidden';
            return;
          }
          // Exponential zoom (constant perceived speed) from the inline symbol to a solid point of the shape.
          const s1 = (Math.hypot(W, H) / 2 / SOLID.r) * 1.08;
          const s = seedBox.s * Math.pow(s1 / seedBox.s, p);
          const tx = lerp(seedBox.cx, W / 2, p) - s * lerp(CENTER.x, SOLID.x, p);
          const ty = lerp(seedBox.cy, H / 2, p) - s * lerp(CENTER.y, SOLID.y, p);
          const matrix = `matrix(${s.toFixed(4)} 0 0 ${s.toFixed(4)} ${tx.toFixed(2)} ${ty.toFixed(2)})`;
          for (const path of clipPaths) path.setAttribute('transform', matrix);
          facetGroup.setAttribute('transform', matrix);
          const alpha = fade(p);
          facets.style.visibility = alpha > 0 ? 'visible' : 'hidden';
          facets.style.opacity = alpha.toFixed(3);
        };

        const words = SplitText.create(q('[data-manifesto]'), { type: 'words', aria: 'none' });
        const lineShift = [-10, 13, -7, 16];
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * (desktop ? 1.85 : 1.6))}`,
            pin: true,
            scrub: desktop ? true : 0.25,
            invalidateOnRefresh: true,
            onRefresh: () => {
              W = el.clientWidth;
              H = el.clientHeight;
              seedBox = null;
              render();
            },
          },
        });
        tl.to(state, { p: 1, duration: 0.44, ease: 'power1.in', onUpdate: render }, 0)
          .to(q('[data-line]'), { xPercent: (n) => lineShift[n] ?? 0, duration: 0.42, ease: 'power1.in' }, 0)
          // Offsets (not the axes themselves): the CSS intro animates --wdth, these stay independent of it.
          .fromTo(
            frags,
            { '--dw': 0, '--dg': 0 },
            {
              '--dw': (_n: number, frag: HTMLElement) => parseAxes(frag.dataset.peak, [100, 400])[0] - parseAxes(frag.dataset.rest, [100, 400])[0],
              '--dg': (_n: number, frag: HTMLElement) => parseAxes(frag.dataset.peak, [100, 400])[1] - parseAxes(frag.dataset.rest, [100, 400])[1],
              duration: 0.34,
              ease: 'sine.inOut',
            },
            0,
          )
          .fromTo(q('[data-manifesto]'), { yPercent: 16, scale: 1.06 }, { yPercent: 0, scale: 1, duration: 0.38, ease: flight, transformOrigin: '0% 50%' }, 0.08)
          .fromTo(words.words, { opacity: 0.2 }, { opacity: 1, duration: 0.07, stagger: { amount: 0.4 } }, 0.47)
          .to({}, { duration: 0.06 });

        /* ── 3 · Marquees: opposite directions, speed / skew / width follow scroll velocity ── */
        const tracks = q('[data-marquee]').map((mq) => {
          const dir = Number((mq as HTMLElement).dataset.marquee);
          const track = mq.firstElementChild as HTMLElement;
          const loop = gsap.fromTo(
            track,
            { xPercent: dir < 0 ? 0 : -25 },
            { xPercent: dir < 0 ? -25 : 0, duration: Number((mq as HTMLElement).dataset.speed), ease: 'none', repeat: -1 },
          );
          return { dir, track, loop, skew: gsap.quickTo(track, 'skewX', { duration: 0.6, ease: 'power3' }) };
        });
        loops.current = tracks.map((t) => t.loop);
        const speed = { v: 0 };
        const norm = gsap.utils.pipe((v: number) => v / 2600, gsap.utils.clamp(-1, 1));
        const speedTo = gsap.quickTo(speed, 'v', {
          duration: 0.5,
          ease: 'power2',
          onUpdate: () => {
            const boost = Math.abs(speed.v);
            for (const t of tracks) {
              t.loop.timeScale(1 + boost * 7);
              // The outline line (extended) compresses with speed, the solid one (condensed) opens up.
              t.track.style.setProperty('--wdth', (t.dir < 0 ? 125 - boost * 45 : 62 + boost * 40).toFixed(1));
            }
          },
        });
        const calm = () => {
          speedTo(0);
          for (const t of tracks) t.skew(0);
        };
        ScrollTrigger.addEventListener('scrollEnd', calm);
        ScrollTrigger.create({
          start: 0,
          end: () => (tl.scrollTrigger?.end ?? 0) + window.innerHeight,
          onUpdate: (self) => {
            const v = norm(self.getVelocity());
            speedTo(v);
            for (const t of tracks) t.skew(v * -16 * t.dir);
          },
          onToggle: (self) => {
            inView.current = self.isActive;
            for (const t of tracks) {
              if (self.isActive && !userPaused.current) t.loop.play();
              else t.loop.pause();
            }
          },
        });

        const remeasure = () => {
          if (state.p < 0.01 && !pointerIn) lens.measure();
        };
        ScrollTrigger.addEventListener('refresh', remeasure);
        return () => {
          hero.removeEventListener('pointermove', onMove);
          hero.removeEventListener('pointerleave', onLeave);
          ScrollTrigger.removeEventListener('scrollEnd', calm);
          ScrollTrigger.removeEventListener('refresh', remeasure);
          lens.kill();
          loops.current = [];
          delete el.dataset.pinned;
          hero.style.visibility = '';
          blue.style.visibility = '';
          blue.style.clipPath = '';
          seed.style.visibility = '';
          facets.style.visibility = '';
        };
      });

      // Trigger positions depend on the display font.
      void document.fonts.ready.then(() => ScrollTrigger.refresh());
    },
    { scope: stage },
  );

  return (
    <div ref={stage} className={styles.stage}>
      <section className={styles.hero} data-hero>
        <h1 className={styles.title}>
          <span className="sr-only">
            {copy.titleA} {copy.titleB}
          </span>
          <span className={`${styles.line} ${styles.l1}`} data-line>
            <span className={styles.lineIn}>
              <span aria-hidden className={`${styles.frag} ${styles.condBlack}`} data-frag data-rest="62,900" data-peak="116,900">
                {a1}
              </span>
              <span className={styles.seed} data-seed>
                <svg viewBox="20 30 910 910" aria-hidden>
                  <path fill="#FF5122" d={symbolPaths.peak} />
                  <path fill="#161616" d={symbolPaths.base} />
                  <path fill="#FF5122" d={symbolPaths.core} />
                  <path fill="#FFCE42" d={symbolPaths.ribbon} />
                </svg>
              </span>
            </span>
          </span>
          <span className={`${styles.line} ${styles.l2}`} data-line>
            <span className={styles.lineIn}>
              <span aria-hidden className={`${styles.frag} ${styles.extThin}`} data-frag data-rest="125,230" data-peak="74,820">
                {aRest.join(' ')}
              </span>
            </span>
          </span>
          <span className={`${styles.line} ${styles.l3}`} data-line>
            <span className={styles.lineIn}>
              <span aria-hidden className={`${styles.frag} ${styles.extBlack}`} data-frag data-rest="125,900" data-peak="70,900">
                {b1}
              </span>
              {pillProject ? <PillVideo project={pillProject} labels={labels} /> : null}
              {bMid ? (
                <span aria-hidden className={`${styles.frag} ${styles.condThin}`} data-frag data-rest="62,230" data-peak="118,760">
                  {bMid}
                </span>
              ) : null}
            </span>
          </span>
          <span className={`${styles.line} ${styles.l4}`} data-line>
            <span className={styles.lineIn}>
              <span aria-hidden className={`${styles.frag} ${styles.condBlack}`} data-frag data-rest="62,900" data-peak="116,900">
                {bLast}
              </span>
              <Link href="/plans" className={styles.tag} data-cursor="">
                <small>{copy.from}</small>
                <span>
                  {copy.price}
                  {copy.perMonth}
                </span>
              </Link>
            </span>
          </span>
        </h1>
        <p className={styles.claim}>
          {copy.claim}
          <Link href="/plans" className={styles.mobilePrice}>{copy.from} {copy.price}{copy.perMonth}</Link>
        </p>
        <div className={styles.cta}>
          <Magnetic strength={0.25}>
            <Link
              href={styleConfigurator('motion')}
              className={`${styles.btn} min-h-14! gap-3! border-2 border-[#161616] bg-[#ffce42]! px-4! font-bold shadow-[3px_3px_0_#161616] hover:shadow-none focus-visible:outline-offset-4`}
              data-cursor=""
            >
              {locale === 'ca' ? 'Demana pressupost' : 'Pide presupuesto'}
              <span aria-hidden className="shrink-0 rounded-full bg-[#161616] px-2.5 py-1.5 text-[#ffce42]">↗</span>
            </Link>
          </Magnetic>
          <a href="#projectes" className={styles.textLink} data-cursor="">
            {copy.ctaWork}
          </a>
        </div>
      </section>

      <svg className={styles.defs} aria-hidden focusable="false">
        <defs>
          <clipPath id="flight-portal" clipPathUnits="userSpaceOnUse" data-portal-clip>
            {PIECES.map((piece) => (
              <path key={piece} d={symbolPaths[piece]} />
            ))}
          </clipPath>
        </defs>
      </svg>

      <section className={styles.blue} data-blue data-tone="blue">
        <h2 className="sr-only">{copy.servicesTitle}</h2>
        <ul className="sr-only">
          {copy.services.map((s) => (
            <li key={s.name}>
              {s.name}. {s.text}
            </li>
          ))}
        </ul>
        <Marquee dir={-1} speed={46} className={styles.mqTop} items={copy.services.map((s) => s.name)} />
        <p className={styles.manifesto}>
          <span className="sr-only">{copy.manifesto}</span>
          <span aria-hidden data-manifesto>
            {copy.manifesto}
          </span>
        </p>
        <div className={styles.blueFoot}>
          <button type="button" className={styles.pause} onClick={() => setPaused((p) => !p)}>
            <svg viewBox="0 0 10 10" aria-hidden>
              {paused ? <path d="M1 0l9 5-9 5z" /> : <path d="M1 0h3v10H1zM6 0h3v10H6z" />}
            </svg>
            {paused ? labels.play : labels.pause}
          </button>
          <Marquee dir={1} speed={34} className={styles.mqBottom} items={[copy.claim, `${copy.from} ${copy.price}${copy.perMonth}`]} />
        </div>
      </section>

      {/* The symbol itself, drawn over the portal while it is still small; it dissolves into the blue. */}
      <svg className={styles.facets} data-facets aria-hidden focusable="false">
        <defs>
          <linearGradient id="flight-p" x1="620" y1="60" x2="200" y2="620" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFCE42" />
            <stop offset="1" stopColor="#FF5122" />
          </linearGradient>
          <linearGradient id="flight-r" x1="300" y1="520" x2="780" y2="770" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#F7F7F2" />
            <stop offset=".55" stopColor="#FFCE42" />
            <stop offset="1" stopColor="#FF5122" />
          </linearGradient>
          <linearGradient id="flight-c" x1="640" y1="400" x2="850" y2="700" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#B7B7B7" />
            <stop offset="1" stopColor="#161616" />
          </linearGradient>
          <linearGradient id="flight-b" x1="40" y1="930" x2="860" y2="680" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#161616" />
            <stop offset="1" stopColor="#FF5122" />
          </linearGradient>
        </defs>
        <g data-facet-group>
          <path fill="url(#flight-p)" d={symbolPaths.peak} />
          <path fill="url(#flight-b)" d={symbolPaths.base} />
          <path fill="#161616" opacity=".45" d={symbolPaths.crease} />
          <path fill="url(#flight-c)" d={symbolPaths.core} />
          <path fill="url(#flight-r)" d={symbolPaths.ribbon} />
        </g>
      </svg>
    </div>
  );
}
