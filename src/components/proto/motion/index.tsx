'use client';
import type { ProtoProps } from '../types';
import { ProtoSmoothScroll } from '../smooth';
import { ActOne } from './act-one';
import { Cursor } from './cursor';
import { archivoFlight } from './font';
import { Price } from './price';
import { Projects } from './projects';
import { ui } from './ui';
import styles from './motion.module.css';

/**
 * Prototype C — MOTION, "type in flight".
 * No 3D scene: Archivo's width and weight axes, masks cut from the symbol and scroll velocity are the
 * whole art direction. Three acts: headline → portal into the blue manifesto, projects as a list of
 * giant names, and the price as a pinned sequence of numbers.
 */
export function MotionPrototype({ locale, copy, plans, projects }: ProtoProps) {
  return (
    <div className={`${archivoFlight.variable} ${styles.root}`}>
      <ProtoSmoothScroll />
      <ActOne copy={copy} projects={projects} labels={ui[locale]} />
      <Projects copy={copy} projects={projects} />
      <Price copy={copy} plans={plans} />
      <Cursor />
    </div>
  );
}
