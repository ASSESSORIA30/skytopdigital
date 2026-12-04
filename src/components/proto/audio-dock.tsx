'use client';

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import type { Concept } from './types';
import { MIX, TRACKS, createHoverGate, isVariant, loadBuffer, playOnce, sfxSrc, startLoop, stopLoop, type Playing, type SfxKind, type Variant } from './audio-lib';
import s from './proto-dock.module.css';

const PREFERENCES = 'skytop-creative-sound';
const TRACK = 'skytop-creative-track';
const DEFAULT_VOLUME = 0.35;
const CHANGE = 'skytop-sound-change';
/** Music filter: open while the page moves, a little darker and lower when the visitor stops. */
const OPEN = 18000;
const IDLE = 5200;

function readPreferences() {
  try {
    return localStorage.getItem(PREFERENCES) ?? '';
  } catch {
    return '';
  }
}

/** Track variant: ?pista=a|b in the address wins, then the visitor's last choice, then A. */
function readVariant(): Variant {
  const fromUrl = new URLSearchParams(window.location.search).get('pista');
  if (isVariant(fromUrl)) return fromUrl;
  try {
    const stored = localStorage.getItem(TRACK);
    if (isVariant(stored)) return stored;
  } catch {
    // storage disabled: default track
  }
  return 'a';
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGE, listener);
    window.removeEventListener('storage', listener);
  };
}

function savePreferences(enabled: boolean, volume: number) {
  try {
    localStorage.setItem(PREFERENCES, `${enabled ? 'on' : 'off'}:${volume}`);
  } catch {
    // Sound remains available for this visit when storage is disabled.
  }
  window.dispatchEvent(new Event(CHANGE));
}

function saveVariant(variant: Variant) {
  try {
    localStorage.setItem(TRACK, variant);
  } catch {
    // kept in the address below
  }
  const url = new URL(window.location.href);
  url.searchParams.set('pista', variant);
  window.history.replaceState(window.history.state, '', url);
  window.dispatchEvent(new Event(CHANGE));
}

interface Graph { ctx: AudioContext; master: GainNode; music: GainNode; tone: BiquadFilterNode; sfx: GainNode }

function createGraph(): Graph {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = IDLE;
  tone.Q.value = 0.5;
  const music = ctx.createGain();
  music.gain.value = MIX.music;
  music.connect(tone).connect(master);
  const sfx = ctx.createGain();
  sfx.gain.value = MIX.sfx;
  sfx.connect(master);
  return { ctx, master, music, tone, sfx };
}

export function AudioDock({ concept, ca }: { concept: Concept; ca: boolean }) {
  const graph = useRef<Graph>(null);
  const playing = useRef<Playing>(null);
  const effects = useRef<Partial<Record<SfxKind, AudioBuffer>>>({});
  const announced = useRef<Concept>(null);
  const intent = useRef(0);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const stored = useSyncExternalStore(subscribe, readPreferences, () => '');
  const variant = useSyncExternalStore(subscribe, readVariant, () => 'a' as Variant);
  const storedVolume = Number.parseFloat(stored.split(':')[1] ?? '');
  const [sessionVolume, setSessionVolume] = useState<number>();
  const volume = sessionVolume ?? (storedVolume >= 0 && storedVolume <= 1 ? storedVolume : DEFAULT_VOLUME);

  async function enable() {
    const turn = ++intent.current;
    try {
      graph.current ??= createGraph();
      const { ctx } = graph.current;
      await ctx.resume();
      if (turn !== intent.current || ctx.state !== 'running') return;
      savePreferences(true, volume);
      setPhase('loading');
      setActive(true);
    } catch {
      if (turn === intent.current) setPhase('error');
    }
  }

  const resumePreference = useEffectEvent(() => {
    // Restore a saved preference when activation is available in this document.
    if (readPreferences().startsWith('on:') && navigator.userActivation?.hasBeenActive) void enable();
  });

  useEffect(() => {
    // A shared link with ?pista=b keeps that candidate when the visitor moves to another style.
    const fromUrl = new URLSearchParams(window.location.search).get('pista');
    if (isVariant(fromUrl)) {
      try {
        localStorage.setItem(TRACK, fromUrl);
      } catch {
        // storage disabled
      }
    }
    const timer = window.setTimeout(resumePreference, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => () => {
    ++intent.current;
    const g = graph.current;
    graph.current = null;
    playing.current = null;
    if (g) void g.ctx.close().catch(() => undefined);
  }, []);

  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    g.master.gain.setTargetAtTime(volume * volume, g.ctx.currentTime, 0.04);
  }, [volume, active]);

  // Music: the selected candidate for this style, crossfaded on every style or track change.
  useEffect(() => {
    const g = graph.current;
    if (!active || !g) return;
    const abort = new AbortController();
    const info = TRACKS[concept][variant];

    async function play({ ctx, music }: Graph) {
      try {
        const buffer = await loadBuffer(ctx, info.src, abort.signal);
        if (abort.signal.aborted) return;
        const next = startLoop(ctx, buffer, info, music);
        if (playing.current) stopLoop(playing.current, ctx);
        playing.current = next;
        setPhase('playing');
      } catch {
        if (abort.signal.aborted) return;
        if (playing.current) stopLoop(playing.current, ctx);
        playing.current = null;
        setActive(false);
        setPhase('error');
      }
    }

    void play(g);
    return () => abort.abort();
  }, [active, concept, variant]);

  // Effects: loaded when sound is on, per style. A style change is announced with its select sound.
  useEffect(() => {
    const g = graph.current;
    if (!active || !g) return;
    let cancelled = false;
    effects.current = {};
    void Promise.all((['hover', 'select'] as const).map(async (kind) => [kind, await loadBuffer(g.ctx, sfxSrc(concept, kind))] as const))
      .then((loaded) => {
        if (cancelled) return;
        effects.current = Object.fromEntries(loaded);
        if (announced.current && announced.current !== concept && effects.current.select) playOnce(g.ctx, effects.current.select, g.sfx, MIX.select);
        announced.current = concept;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [active, concept]);

  // Cards: hover (mouse only, on entering, rate-limited) and select (any pointer, deliberate).
  useEffect(() => {
    const g = graph.current;
    if (!active || !g) return;
    const gate = createHoverGate();
    const card = (node: EventTarget | null) => (node instanceof Element ? node.closest('[data-sfx="card"]') : null);
    function over(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !g) return;
      const entered = card(event.target);
      if (!entered || card(event.relatedTarget) === entered) return;
      const buffer = effects.current.hover;
      const level = gate(performance.now());
      if (buffer && level) playOnce(g.ctx, buffer, g.sfx, MIX.hover * level);
    }
    function select(event: MouseEvent) {
      if (!g || !card(event.target)) return;
      const buffer = effects.current.select;
      if (buffer) playOnce(g.ctx, buffer, g.sfx, MIX.select);
    }
    document.addEventListener('pointerover', over, { passive: true });
    document.addEventListener('click', select, { passive: true });
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('click', select);
    };
  }, [active]);

  // Scroll: the music opens up while the page moves and settles (never stops) when the visitor pauses.
  useEffect(() => {
    const g = graph.current;
    if (!active || !g) return;
    let last = window.scrollY;
    let lastTime = performance.now();
    let idle = 0;
    function onScroll() {
      if (!g) return;
      const now = performance.now();
      const speed = Math.abs(window.scrollY - last) / Math.max(now - lastTime, 8); // px per ms
      last = window.scrollY;
      lastTime = now;
      const t = g.ctx.currentTime;
      g.tone.frequency.setTargetAtTime(OPEN, t, speed > 1.5 ? 0.04 : 0.12);
      g.music.gain.setTargetAtTime(MIX.music, t, 0.1);
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        const at = g.ctx.currentTime;
        g.tone.frequency.setTargetAtTime(IDLE, at, 0.7);
        g.music.gain.setTargetAtTime(MIX.music * 0.85, at, 0.7);
      }, 260);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(idle);
    };
  }, [active]);

  function toggle() {
    if (!active) {
      void enable();
      return;
    }
    ++intent.current;
    if (playing.current && graph.current) stopLoop(playing.current, graph.current.ctx);
    playing.current = null;
    announced.current = null;
    savePreferences(false, volume);
    setActive(false);
    setPhase('idle');
  }

  const other: Variant = variant === 'a' ? 'b' : 'a';
  return (
    <div className={s.audio}>
      <button type="button" className={s.control} aria-pressed={active} onClick={toggle}>
        <span aria-hidden className={s.wave} data-playing={phase === 'playing'}><i /><i /><i /></span>
        <span>SOUND {active ? 'ON' : 'OFF'}</span>
      </button>
      {active ? (
        <>
          <button
            type="button"
            className={`${s.control} ${s.track}`}
            onClick={() => saveVariant(other)}
            aria-label={ca ? `Pista ${variant.toUpperCase()}. Canvia a la pista ${other.toUpperCase()}` : `Pista ${variant.toUpperCase()}. Cambia a la pista ${other.toUpperCase()}`}
          >
            <span aria-hidden data-on={variant === 'a'}>A</span>
            <span aria-hidden data-on={variant === 'b'}>B</span>
          </button>
          <details className={s.volume}>
            <summary className={s.control} aria-label={ca ? 'Ajusta el volum' : 'Ajusta el volumen'}>
              <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10v4h4l5 4V6l-5 4H4ZM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" />
              </svg>
            </summary>
            <label className={s.slider}>
              <span>{ca ? 'Volum' : 'Volumen'}</span>
              <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => {
                const next = event.currentTarget.valueAsNumber;
                setSessionVolume(next);
                savePreferences(true, next);
              }} />
            </label>
          </details>
        </>
      ) : null}
      {phase === 'error' ? (
        <span role="status" className={s.audioError}>{ca ? 'Torna a activar el so.' : 'Vuelve a activar el sonido.'}</span>
      ) : null}
    </div>
  );
}
