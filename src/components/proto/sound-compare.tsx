'use client';

import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { MIX, TRACKS, VARIANTS, loadBuffer, playOnce, sfxSrc, startLoop, stopLoop, type Playing, type SfxKind, type Variant } from './audio-lib';
import { creativeStyles } from './styles';
import { CONCEPTS, type Concept } from './types';

type Key = `${Concept}-${Variant}`;

const T = {
  ca: {
    title: 'Música i efectes dels prototips',
    lead: 'Sis pistes candidates, dues per estil, i els efectes d’interacció. Cada pista és un bucle de 16 compassos que torna al compàs 1 sense salt. Escolta-les aquí o obre la demo amb la pista triada.',
    origin: 'Primera versió sintetitzada al projecte (Web Audio, sense mostres de tercers). Les variants amb ElevenLabs queden pendents d’aprovació.',
    play: 'Escolta',
    stop: 'Atura',
    seam: 'Escolta l’empalmament',
    seamHint: 'Comença 4 s abans del final del bucle',
    open: 'Obre la demo',
    loop: 'bucle',
    effects: 'Efectes',
    hover: 'Passar per sobre',
    select: 'Seleccionar',
    volume: 'Volum',
    loading: 'Carregant…',
    error: 'No s’ha pogut carregar l’àudio.',
  },
  es: {
    title: 'Música y efectos de los prototipos',
    lead: 'Seis pistas candidatas, dos por estilo, y los efectos de interacción. Cada pista es un bucle de 16 compases que vuelve al compás 1 sin salto. Escúchalas aquí o abre la demo con la pista elegida.',
    origin: 'Primera versión sintetizada en el proyecto (Web Audio, sin muestras de terceros). Las variantes con ElevenLabs quedan pendientes de aprobación.',
    play: 'Escucha',
    stop: 'Para',
    seam: 'Escucha el empalme',
    seamHint: 'Empieza 4 s antes del final del bucle',
    open: 'Abre la demo',
    loop: 'bucle',
    effects: 'Efectos',
    hover: 'Pasar por encima',
    select: 'Seleccionar',
    volume: 'Volumen',
    loading: 'Cargando…',
    error: 'No se ha podido cargar el audio.',
  },
} as const;

interface Graph { ctx: AudioContext; master: GainNode; music: GainNode; sfx: GainNode }

/**
 * Listening room for the six candidate tracks: one plays at a time, on the same loop points and
 * mix as the demos, plus a "seam" start a few seconds before the loop end to judge the join.
 */
export function SoundCompare({ locale }: { locale: Locale }) {
  const t = T[locale];
  const graph = useRef<Graph>(null);
  const current = useRef<Playing>(null);
  const [playing, setPlaying] = useState<Key | null>(null);
  const [loading, setLoading] = useState<Key | null>(null);
  const [error, setError] = useState(false);
  const [volume, setVolume] = useState(0.6);

  function audio(): Graph {
    if (!graph.current) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = volume * volume;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      music.gain.value = MIX.music;
      music.connect(master);
      const sfx = ctx.createGain();
      sfx.gain.value = MIX.sfx;
      sfx.connect(master);
      graph.current = { ctx, master, music, sfx };
    }
    return graph.current;
  }

  useEffect(() => () => {
    const g = graph.current;
    graph.current = null;
    if (g) void g.ctx.close().catch(() => undefined);
  }, []);

  useEffect(() => {
    const g = graph.current;
    if (g) g.master.gain.setTargetAtTime(volume * volume, g.ctx.currentTime, 0.04);
  }, [volume]);

  function stop() {
    const g = graph.current;
    if (current.current && g) stopLoop(current.current, g.ctx, 0.25);
    current.current = null;
    setPlaying(null);
  }

  async function play(concept: Concept, variant: Variant, seam = false) {
    const key: Key = `${concept}-${variant}`;
    const g = audio();
    setError(false);
    try {
      await g.ctx.resume();
      setLoading(key);
      const info = TRACKS[concept][variant];
      const buffer = await loadBuffer(g.ctx, info.src);
      const next = startLoop(g.ctx, buffer, info, g.music, seam ? info.loopEnd - info.loopStart - 4 : 0);
      if (current.current) stopLoop(current.current, g.ctx, 0.25);
      current.current = next;
      setPlaying(key);
    } catch {
      setError(true);
    } finally {
      setLoading(null);
    }
  }

  async function effect(concept: Concept, kind: SfxKind) {
    const g = audio();
    try {
      await g.ctx.resume();
      const buffer = await loadBuffer(g.ctx, sfxSrc(concept, kind));
      playOnce(g.ctx, buffer, g.sfx, kind === 'hover' ? MIX.hover : MIX.select);
    } catch {
      setError(true);
    }
  }

  return (
    <section aria-labelledby="sound-title" className="container-site pb-28 pt-[calc(var(--header-h)+3.5rem)]">
      <h1 id="sound-title" className="font-light tracking-[-0.05em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t.title}</h1>
      <p className="mt-5 max-w-[60ch] text-lg text-ink-soft">{t.lead}</p>
      <p className="mt-3 max-w-[60ch] text-sm text-ink-faint">{t.origin}</p>

      <label className="mt-8 flex max-w-xs items-center gap-4 text-sm font-medium text-ink">
        {t.volume}
        <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(e.currentTarget.valueAsNumber)} className="w-full accent-[#0864d7]" />
      </label>
      {error ? <p role="alert" className="mt-4 text-sm font-medium text-[#b42318]">{t.error}</p> : null}

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {CONCEPTS.map((concept) => {
          const style = creativeStyles[concept];
          return (
            <article key={concept} aria-labelledby={`sound-${concept}`} className="rounded-[1.75rem] bg-white p-6 shadow-[0_0_0_1px_rgb(10_26_58/0.08),0_40px_80px_-60px_rgb(0_50_130/0.45)] md:p-7">
              <h2 id={`sound-${concept}`} className="text-2xl font-semibold tracking-tight text-ink">{style.name}</h2>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {VARIANTS.map((variant) => {
                  const key: Key = `${concept}-${variant}`;
                  const info = TRACKS[concept][variant];
                  const name = `${style.name} ${variant.toUpperCase()}`;
                  const on = playing === key;
                  return (
                    <li key={variant} className="py-4" data-track={key}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold text-ink">{name}</h3>
                        <p className="text-sm tabular-nums text-ink-soft">{info.bpm} BPM · {t.loop} {(info.loopEnd - info.loopStart).toFixed(1)} s</p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => (on ? stop() : void play(concept, variant))}
                          className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium ${on ? 'bg-navy text-white' : 'bg-sky-50 text-navy hover:bg-sky-100'}`}
                        >
                          {loading === key ? t.loading : on ? `${t.stop} ${name}` : `${t.play} ${name}`}
                        </button>
                        <button type="button" title={t.seamHint} onClick={() => void play(concept, variant, true)} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-navy underline underline-offset-4">
                          {t.seam}
                        </button>
                        <Link
                          prefetch={false}
                          href={{ pathname: '/prototips/[concept]', params: { concept }, query: { pista: variant } }}
                          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-navy underline underline-offset-4"
                        >
                          {t.open} {name}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-ink-soft">{t.effects}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['hover', 'select'] as const).map((kind) => (
                    <button key={kind} type="button" onClick={() => void effect(concept, kind)} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-navy shadow-[inset_0_0_0_1px_rgb(0_24_82/0.2)] hover:bg-sky-50">
                      {kind === 'hover' ? t.hover : t.select} · {style.name}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
