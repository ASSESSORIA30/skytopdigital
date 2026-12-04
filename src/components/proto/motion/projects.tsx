'use client';
import { useRef } from 'react';
import { Link } from '@/i18n/navigation';
import type { ProtoCopy, ProtoProject } from '../types';
import { MQ, ScrollTrigger, SplitText, eases, gsap, useGSAP } from './setup';
import { allowsVideo, createLens, parseAxes, playOnly, stopVideo, type Lens } from './kinetic';
import styles from './motion.module.css';

/** Each row has its own voice: alignment, axes at rest, axes under the pointer and reveal of the media. */
const ROWS = [
  { align: 'start', rest: '62,900', peak: '112,900', from: 'inset(0% 100% 0% 0%)', to: 'inset(0% 0% 0% 0%)' },
  { align: 'end', rest: '125,220', peak: '76,820', from: 'inset(100% 0% 0% 0%)', to: 'inset(0% 0% 0% 0%)' },
  { align: 'indent', rest: '62,900', peak: '108,900', from: 'circle(0% at 50% 50%)', to: 'circle(75% at 50% 50%)' },
  { align: 'end', rest: '92,330', peak: '122,800', from: 'inset(0% 0% 0% 100%)', to: 'inset(0% 0% 0% 0%)' },
  { align: 'start', rest: '62,900', peak: '92,900', from: 'inset(0% 0% 100% 0%)', to: 'inset(0% 0% 0% 0%)' },
] as const;
const rowStyle = (n: number) => ROWS[n % ROWS.length]!;

function Soon({ index, text }: { index: string; text: string }) {
  return (
    <>
      <span className={styles.soonNum} aria-hidden>
        {index}
      </span>
      <p className={styles.soonText}>{text}</p>
    </>
  );
}

function Media({ project, lazySrc }: { project: ProtoProject; lazySrc?: boolean }) {
  const video = project.media.desktop;
  const cover = project.media.cover;
  if (!cover) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...(lazySrc ? { 'data-src': cover.src } : { src: cover.src, loading: 'lazy' as const })} alt="" width={cover.width} height={cover.height} decoding="async" />
      {video ? (
        <video muted loop playsInline preload="none" aria-hidden tabIndex={-1}>
          {video.webm ? <source src={video.webm} type="video/webm" /> : null}
          {video.mp4 ? <source src={video.mp4} type="video/mp4" /> : null}
        </video>
      ) : null}
    </>
  );
}

export function Projects({ copy, projects }: { copy: ProtoCopy; projects: ProtoProject[] }) {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = scope.current;
      if (!el) return;
      const { flight, lift } = eases();
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();

      mm.add({ motion: MQ.motion, fine: MQ.fine }, (ctx) => {
        const { motion, fine } = ctx.conditions as Record<'motion' | 'fine', boolean>;
        if (!motion) return;

        const list = q('[data-list]')[0] as HTMLElement;
        const rows = q('[data-row]') as HTMLElement[];
        const names = q('[data-name]') as HTMLElement[];
        const video = allowsVideo();

        /* Section title: the word opens from condensed to extended while it crosses the viewport. */
        gsap.fromTo(
          q('[data-work-title]'),
          { '--wdth': 62, '--wght': 800 },
          { '--wdth': 125, '--wght': 240, ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: true } },
        );
        SplitText.create(q('[data-work-lead]'), {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          aria: 'none',
          onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 0.9, ease: flight, stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 62%' } }),
        });

        /* Names: split once into characters (words keep them from breaking on small screens). */
        const lenses: Lens[] = names.map((name, n) => {
          const split = SplitText.create(name, { type: 'words,chars', wordsClass: styles.word, charsClass: styles.char, tag: 'span', aria: 'none' });
          const lens = createLens(name.offsetHeight * 1.5, 1);
          lens.add(split.chars as HTMLElement[], parseAxes(rowStyle(n).rest, [100, 400]), parseAxes(rowStyle(n).peak, [100, 400]));
          return lens;
        });

        /* Summaries: masked lines that rise when the row takes focus. */
        let active = -1;
        const seen = new Set<number>();
        const sums = rows.map((row, n) =>
          SplitText.create(row.querySelector('[data-sum]'), {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'none',
            onSplit: (self) => {
              gsap.set(self.lines, { yPercent: n === active || seen.has(n) ? 0 : 115 });
            },
          }),
        );
        const summary = (n: number, show: boolean) => {
          const lines = sums[n]?.lines;
          if (!lines?.length) return;
          gsap.to(lines, show ? { yPercent: 0, duration: 0.8, ease: flight, stagger: 0.07, overwrite: true } : { yPercent: 115, duration: 0.35, ease: 'power2.in', overwrite: true });
        };

        /* Scroll velocity: condensed names open up, extended names compress, all lean with the scroll. */
        const squeeze = { v: 0 };
        const squeezeTo = gsap.quickTo(squeeze, 'v', {
          duration: 0.45,
          ease: 'power2',
          onUpdate: () => {
            list.style.setProperty('--sq', (Math.abs(squeeze.v) * 30).toFixed(2));
            list.style.setProperty('--lean', `${(squeeze.v * -7).toFixed(2)}deg`);
          },
        });
        const norm = gsap.utils.pipe((v: number) => v / 2400, gsap.utils.clamp(-1, 1));
        const calm = () => squeezeTo(0);
        ScrollTrigger.addEventListener('scrollEnd', calm);
        ScrollTrigger.create({ trigger: list, start: 'top bottom', end: 'bottom top', onUpdate: (self) => squeezeTo(norm(self.getVelocity())), onLeave: calm, onLeaveBack: calm });

        let cleanup = () => undefined as void;

        if (fine) {
          /* ── Fine pointer: a frame attached to the cursor carries the media of the focused row ── */
          const frame = q('[data-frame]')[0] as HTMLElement;
          const panels = q('[data-panel]') as HTMLElement[];
          const xTo = gsap.quickTo(frame, 'x', { duration: 0.6, ease: 'power3' });
          const yTo = gsap.quickTo(frame, 'y', { duration: 0.6, ease: 'power3' });
          const tiltTo = gsap.quickTo(frame, 'rotation', { duration: 0.7, ease: 'power3' });
          const settle = gsap.delayedCall(0.14, () => tiltTo(0)).pause();
          const tilt = gsap.utils.clamp(-7, 7);
          let placed = false;

          ScrollTrigger.create({
            trigger: el,
            start: 'top 160%',
            once: true,
            onEnter: () => {
              for (const img of q('[data-frame] img[data-src]') as HTMLImageElement[]) img.src = img.dataset.src ?? '';
            },
          });

          // The frame trails the pointer but never sits on the name being read: it keeps to the free
          // side of the row, or drops below the line when the name leaves no room.
          let nameBox = { left: 0, right: 0, top: 0, bottom: 0 };
          const place = (n: number, x: number, y: number, jump: boolean) => {
            const fw = frame.offsetWidth;
            const fh = frame.offsetHeight;
            const end = rowStyle(n).align === 'end';
            const wanted = end ? Math.min(x - 34 - fw, nameBox.left - 30 - fw) : Math.max(x + 34, nameBox.right + 30);
            const tx = gsap.utils.clamp(16, window.innerWidth - fw - 16, wanted);
            const overlap = end ? tx + fw - nameBox.left : nameBox.right - tx;
            const wantedY = overlap > 40 ? nameBox.bottom + 16 + (y - nameBox.top) * 0.12 : y - fh * 0.45;
            const ty = gsap.utils.clamp(88, window.innerHeight - fh - 16, wantedY);
            if (jump) gsap.set(frame, { x: tx, y: ty });
            else {
              xTo(tx);
              yTo(ty);
            }
          };
          const readName = (n: number) => {
            const r = (names[n] as HTMLElement).getBoundingClientRect();
            nameBox = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
          };
          const show = (n: number) => {
            if (n === active) return;
            const prev = active;
            active = n;
            list.dataset.hot = '';
            rows.forEach((row, k) => row.toggleAttribute('data-active', k === n));
            if (prev >= 0) {
              summary(prev, false);
              lenses[prev]?.power(0);
              stopVideo(panels[prev]?.querySelector('video'));
            }
            summary(n, true);
            const panel = panels[n];
            if (!panel) return;
            gsap.set(frame, { visibility: 'visible' });
            panels.forEach((p, k) => gsap.set(p, { zIndex: k === n ? 2 : k === prev ? 1 : 0 }));
            gsap.killTweensOf(panel);
            gsap.set(panel, { visibility: 'visible' });
            gsap.fromTo(
              panel,
              { clipPath: rowStyle(n).from },
              {
                clipPath: rowStyle(n).to,
                duration: 0.75,
                ease: lift,
                onComplete: () => panels.forEach((p, k) => k !== n && gsap.set(p, { visibility: 'hidden' })),
              },
            );
            if (panel.firstElementChild) gsap.fromTo(panel.firstElementChild, { scale: 1.3 }, { scale: 1, duration: 1.1, ease: flight, overwrite: true });
            if (video) playOnly(panel.querySelector('video'));
          };
          const hide = () => {
            if (active < 0) return;
            const n = active;
            active = -1;
            placed = false;
            delete list.dataset.hot;
            rows.forEach((row) => row.removeAttribute('data-active'));
            summary(n, false);
            lenses[n]?.power(0);
            const panel = panels[n];
            stopVideo(panel?.querySelector('video'));
            if (!panel) return;
            gsap.killTweensOf(panel);
            gsap.to(panel, {
              clipPath: rowStyle(n).from,
              duration: 0.45,
              ease: lift,
              onComplete: () => {
                gsap.set(panels, { visibility: 'hidden' });
                gsap.set(frame, { visibility: 'hidden' });
              },
            });
          };

          const handlers = rows.map((row, n) => {
            const hit = row.querySelector('[data-hit]') as HTMLElement;
            const enter = (e: PointerEvent) => {
              readName(n);
              place(n, e.clientX, e.clientY, !placed);
              placed = true;
              lenses[n]?.measure();
              lenses[n]?.point(e.clientX, null);
              lenses[n]?.power(1);
              show(n);
            };
            const move = (e: PointerEvent) => {
              readName(n);
              place(n, e.clientX, e.clientY, false);
              tiltTo(tilt(e.movementX * 0.35));
              settle.restart(true);
              lenses[n]?.point(e.clientX, null);
            };
            const focus = () => {
              if (!hit.matches(':focus-visible')) return;
              // Keyboard: park the frame beside the name.
              readName(n);
              place(n, (nameBox.left + nameBox.right) / 2, (nameBox.top + nameBox.bottom) / 2, !placed);
              placed = true;
              lenses[n]?.measure();
              lenses[n]?.point((nameBox.left + nameBox.right) / 2, null);
              lenses[n]?.power(0.8);
              show(n);
            };
            row.addEventListener('pointerenter', enter);
            row.addEventListener('pointermove', move);
            hit.addEventListener('focus', focus);
            hit.addEventListener('blur', hide);
            return () => {
              row.removeEventListener('pointerenter', enter);
              row.removeEventListener('pointermove', move);
              hit.removeEventListener('focus', focus);
              hit.removeEventListener('blur', hide);
            };
          });
          list.addEventListener('pointerleave', hide);
          cleanup = () => {
            handlers.forEach((off) => off());
            list.removeEventListener('pointerleave', hide);
            delete list.dataset.hot;
            rows.forEach((row) => row.removeAttribute('data-active'));
          };
        } else {
          /* ── Touch / small screens: the row nearest to the centre takes focus while scrolling ── */
          rows.forEach((row, n) => {
            const name = names[n] as HTMLElement;
            const rest = parseAxes(rowStyle(n).rest, [100, 400]);
            const peak = parseAxes(rowStyle(n).peak, [100, 400]);
            const media = row.querySelector('[data-inline]') as HTMLElement | null;
            const clip = row.querySelector('[data-inline-clip]') as HTMLElement | null;
            if (clip) gsap.set(clip, { clipPath: rowStyle(n).from });
            // The name breathes towards its peak axes as the row crosses the centre of the screen.
            gsap.fromTo(
              name,
              { '--wdth': rest[0], '--wght': rest[1] },
              {
                '--wdth': rest[0] + (peak[0] - rest[0]) * 0.3,
                '--wght': rest[1] + (peak[1] - rest[1]) * 0.6,
                ease: 'sine.inOut',
                repeat: 1,
                yoyo: true,
                scrollTrigger: { trigger: row, start: 'top 82%', end: 'bottom 18%', scrub: 0.4 },
              },
            );
            ScrollTrigger.create({
              trigger: row,
              start: 'top 66%',
              end: 'bottom 34%',
              onToggle: (self) => {
                const v = media?.querySelector('video');
                if (!self.isActive) {
                  stopVideo(v);
                  return;
                }
                active = n;
                if (!seen.has(n)) {
                  seen.add(n);
                  summary(n, true);
                  if (clip) gsap.to(clip, { clipPath: rowStyle(n).to, duration: 1, ease: lift });
                  if (clip?.firstElementChild) gsap.from(clip.firstElementChild, { scale: 1.25, duration: 1.3, ease: flight });
                }
                if (video && v) playOnly(v);
              },
            });
          });
        }

        return () => {
          cleanup();
          ScrollTrigger.removeEventListener('scrollEnd', calm);
          lenses.forEach((lens) => lens.kill());
          list.style.removeProperty('--sq');
          list.style.removeProperty('--lean');
        };
      });
    },
    { scope },
  );

  return (
    <section ref={scope} id="projectes" className={styles.work}>
      <header className={styles.workHead}>
        <h2 className={styles.workTitle} data-work-title>
          {copy.workTitle}
        </h2>
        <p className={styles.workLead} data-work-lead>
          {copy.workLead}
        </p>
      </header>

      <ol className={styles.list} data-list>
        {projects.map((project, n) => {
          const v = rowStyle(n);
          const hasPage = Boolean(project.media.cover);
          const sumId = `flight-sum-${project.slug}`;
          const inner = (
            <>
              <span className="sr-only">
                {project.name}, {project.kind}
              </span>
              <span className={styles.rowName} data-name aria-hidden>
                {project.name}
              </span>
              <span className={styles.rowMeta} aria-hidden>
                <span>{project.index}</span>
                <span>{project.kind}</span>
              </span>
            </>
          );
          return (
            <li key={project.slug} className={styles.row} data-sfx="card" data-row data-v={n % ROWS.length} data-align={v.align}>
              {hasPage ? (
                <Link href={{ pathname: '/projectes/[slug]', params: { slug: project.slug } }} className={styles.rowHit} data-hit data-cursor="media" aria-describedby={sumId}>
                  {inner}
                </Link>
              ) : (
                <button type="button" className={styles.rowHit} data-hit data-cursor="media" aria-describedby={sumId}>
                  {inner}
                </button>
              )}
              <p id={sumId} className={styles.rowSum} data-sum>
                {project.summary}
              </p>
              {hasPage ? (
                <div className={styles.rowMedia} data-inline>
                  <div data-inline-clip style={{ position: 'absolute', inset: 0 }}>
                    <Media project={project} />
                  </div>
                </div>
              ) : (
                <div className={styles.rowSoon}>
                  <Soon index={project.index} text={copy.soon} />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Cursor-attached media (fine pointers only; hidden for assistive tech: same content as the rows). */}
      <div className={styles.frame} data-frame aria-hidden>
        {projects.map((project) => (
          <div key={project.slug} className={styles.panel} data-panel>
            {project.media.cover ? (
              <div style={{ position: 'absolute', inset: 0 }}>
                <Media project={project} lazySrc />
              </div>
            ) : (
              <div className={styles.soon}>
                <Soon index={project.index} text={copy.soon} />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
