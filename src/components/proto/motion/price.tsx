'use client';
import { useRef } from 'react';
import { Link } from '@/i18n/navigation';
import { styleConfigurator } from '../styles';
import { Magnetic } from '../magnetic';
import type { ProtoCopy, ProtoPlan } from '../types';
import { MQ, SplitText, eases, gsap, useGSAP } from './setup';
import styles from './motion.module.css';

/** "1,28 € al dia" → ["1,28 €", "al dia"]. */
function splitAmount(text: string): [string, string] {
  const at = text.indexOf('€');
  return at < 0 ? [text, ''] : [text.slice(0, at + 1).trim(), text.slice(at + 1).trim()];
}

function Big({ id, amount, unit, full }: { id: string; amount: string; unit: string; full: string }) {
  return (
    <p className={styles.big} data-big={id}>
      <span className="sr-only">{full}</span>
      <span className={styles.bigMask} aria-hidden>
        <span className={styles.bigNum} data-num>
          {amount}
        </span>
      </span>
      <span className={styles.bigUnit} data-unit aria-hidden>
        {unit}
      </span>
    </p>
  );
}

export function Price({ copy, plans }: { copy: ProtoCopy; plans: ProtoPlan[] }) {
  const scope = useRef<HTMLElement>(null);
  const [dayAmount, dayUnit] = splitAmount(copy.perDay);

  useGSAP(
    () => {
      const el = scope.current;
      if (!el) return;
      const { flight, lift } = eases();
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();

      mm.add({ motion: MQ.motion, desktop: MQ.desktop }, (ctx) => {
        const { motion, desktop } = ctx.conditions as Record<'motion' | 'desktop', boolean>;
        if (!motion) return;

        const stage = q('[data-price-stage]')[0] as HTMLElement;
        const bigA = q('[data-big="a"]')[0] as HTMLElement;
        const bigB = q('[data-big="b"]')[0] as HTMLElement;
        const numA = bigA.querySelector('[data-num]') as HTMLElement;
        const numB = bigB.querySelector('[data-num]') as HTMLElement;
        const unitA = bigA.querySelector('[data-unit]') as HTMLElement;
        const unitB = bigB.querySelector('[data-unit]') as HTMLElement;
        const charsOf = (target: HTMLElement) => SplitText.create(target, { type: 'chars', charsClass: styles.char, tag: 'span', aria: 'none' }).chars;
        const priceChars = (q('[data-plan-price]') as HTMLElement[]).map((p) => charsOf(p));

        if (!desktop) {
          /* Small screens: no pin. The numbers change axes as they cross the screen. */
          gsap.fromTo(numA, { '--wdth': 125, '--wght': 200 }, { '--wdth': 62, '--wght': 900, ease: 'none', scrollTrigger: { trigger: bigA, start: 'top 95%', end: 'top 35%', scrub: 0.4 } });
          gsap.fromTo(numB, { '--wdth': 62, '--wght': 900 }, { '--wdth': 104, '--wght': 900, ease: 'none', scrollTrigger: { trigger: bigB, start: 'top 90%', end: 'top 30%', scrub: 0.4 } });
          priceChars.forEach((chars, n) => {
            gsap.from(chars, { yPercent: 120, duration: 0.9, ease: flight, stagger: 0.04, scrollTrigger: { trigger: q('[data-plan]')[n], start: 'top 88%' } });
          });
          return;
        }

        /* Desktop: one pinned sequence — 1,28 € al dia → 39 €/mes → the three plans. */
        stage.dataset.pinned = '';
        const a = charsOf(numA);
        const b = charsOf(numB);
        const title = q('[data-plans-title]')[0] as HTMLElement;
        const firstPrice = q('[data-plan-figure]')[0] as HTMLElement;
        // 39 €/mes does not leave: it lands as the price of the first plan (same type, smaller size).
        gsap.set(firstPrice, { autoAlpha: 0 });
        const dock = () => firstPrice.offsetHeight / bigB.offsetHeight;
        // The day price arrives wide and light, and gains weight until it is one dense block.
        gsap.fromTo(
          numA,
          { '--wdth': 125, '--wght': 180 },
          { '--wdth': 62, '--wght': 900, ease: 'none', scrollTrigger: { trigger: el, start: 'top 70%', end: 'top -10%', scrub: true } },
        );
        const titleSplit = SplitText.create(title, { type: 'lines', mask: 'lines', aria: 'none' });
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: stage, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 1.3)}`, pin: true, scrub: true, invalidateOnRefresh: true },
        });
        tl.to(a, { yPercent: -140, duration: 0.16, ease: lift, stagger: 0.02 }, 0.08)
          .to(unitA, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.1, ease: lift }, 0.08)
          .fromTo(b, { yPercent: 125 }, { yPercent: 0, duration: 0.18, ease: flight, stagger: 0.03 }, 0.15)
          .fromTo(unitB, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14, ease: flight }, 0.27)
          .to(numB, { '--wdth': 112, duration: 0.14, ease: 'sine.inOut' }, 0.33)
          .to(numB, { '--wdth': 62, duration: 0.2, ease: 'power2.inOut' }, 0.5)
          .to(
            bigB,
            {
              scale: dock,
              x: () => firstPrice.offsetLeft - bigB.offsetLeft,
              y: () => firstPrice.offsetTop - bigB.offsetTop,
              duration: 0.24,
              ease: 'power3.inOut',
            },
            0.5,
          )
          .fromTo(q('[data-plans]'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.2, ease: 'power2.inOut' }, 0.58)
          .fromTo(titleSplit.lines, { yPercent: 112 }, { yPercent: 0, duration: 0.18, ease: flight, stagger: 0.04 }, 0.6);
        priceChars.slice(1).forEach((chars, n) => {
          tl.fromTo(chars, { yPercent: 115 }, { yPercent: 0, duration: 0.16, ease: flight, stagger: 0.012 }, 0.66 + n * 0.04);
        });
        tl.fromTo(q('[data-foot] > *'), { clipPath: 'inset(0% 0% 100% 0%)', y: 24 }, { clipPath: 'inset(-20% -5% -20% -5%)', y: 0, duration: 0.14, ease: flight, stagger: 0.035 }, 0.78).to({}, { duration: 0.04 });

        return () => {
          delete stage.dataset.pinned;
        };
      });
    },
    { scope },
  );

  return (
    <section ref={scope} className={styles.price}>
      <div className={styles.priceStage} data-price-stage>
        <Big id="a" amount={dayAmount} unit={dayUnit} full={copy.perDay} />
        <Big id="b" amount={copy.price} unit={copy.perMonth} full={`${copy.price}${copy.perMonth}`} />
        <div className={styles.plansBlock}>
          <h2 className={styles.plansTitle} data-plans-title>
            {copy.plansTitle}
          </h2>
          <ul className={styles.plans} data-plans>
            {plans.map((plan) => (
              <li key={plan.id} className={styles.plan} data-plan>
                <span className={styles.planName}>{plan.name}</span>
                <span className={styles.planPrice} data-plan-figure>
                  <span className="sr-only">
                    {plan.price}
                    {copy.perMonth}
                  </span>
                  <span data-plan-price aria-hidden>
                    {plan.price}
                  </span>
                  <small aria-hidden>{copy.perMonth}</small>
                </span>
              </li>
            ))}
          </ul>
          <div className={styles.priceFoot} data-foot>
            <p className={styles.note}>{copy.plansNote}</p>
            <p className={styles.custom}>{copy.custom}</p>
            <Magnetic strength={0.3}>
              <Link href={styleConfigurator('motion')} className={`${styles.btn} ${styles.btnBig}`} data-cursor="">
                <span className={styles.btnDot} aria-hidden />
                {copy.cta}
              </Link>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
