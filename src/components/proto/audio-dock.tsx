'use client';

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import type { Concept } from './types';
import s from './proto-dock.module.css';

const PREFERENCES = 'skytop-creative-sound';
const DEFAULT_VOLUME = 0.35;
const FADE = 0.75;
const CHANGE = 'skytop-sound-change';

function readPreferences() {
  try {
    return localStorage.getItem(PREFERENCES) ?? '';
  } catch {
    return '';
  }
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

interface Track {
  source: AudioBufferSourceNode;
  gain: GainNode;
  started: number;
}

function fadeOut(track: Track, context: AudioContext) {
  const now = context.currentTime;
  const { gain, source } = track;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.min(1, (now - track.started) / FADE), now);
  gain.gain.linearRampToValueAtTime(0, now + FADE);
  source.stop(now + FADE + 0.02);
}

export function AudioDock({ concept, ca }: { concept: Concept; ca: boolean }) {
  const context = useRef<AudioContext>(null);
  const output = useRef<GainNode>(null);
  const playing = useRef<Track>(null);
  const intent = useRef(0);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const stored = useSyncExternalStore(subscribe, readPreferences, () => '');
  const storedVolume = Number.parseFloat(stored.split(':')[1] ?? '');
  const [sessionVolume, setSessionVolume] = useState<number>();
  const volume = sessionVolume ?? (storedVolume >= 0 && storedVolume <= 1 ? storedVolume : DEFAULT_VOLUME);

  async function enable() {
    const turn = ++intent.current;
    try {
      if (!context.current) {
        const ctx = new AudioContext();
        const master = ctx.createGain();
        master.connect(ctx.destination);
        output.current = master;
        context.current = ctx;
      }
      const ctx = context.current;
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
    const timer = window.setTimeout(resumePreference, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => () => {
    ++intent.current;
    const ctx = context.current;
    context.current = null;
    output.current = null;
    playing.current = null;
    if (ctx) void ctx.close().catch(() => undefined);
  }, []);

  useEffect(() => {
    const ctx = context.current;
    const master = output.current;
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(volume * volume, ctx.currentTime, 0.04);
  }, [volume, active]);

  useEffect(() => {
    const ctx = context.current;
    const master = output.current;
    if (!active || !ctx || !master) return;
    const abort = new AbortController();

    async function play(audio: AudioContext, destination: GainNode) {
      try {
        const response = await fetch(`/proto/audio/${concept}.mp3`, { signal: abort.signal });
        if (!response.ok) throw new Error('Unable to load soundtrack');
        const buffer = await audio.decodeAudioData(await response.arrayBuffer());
        if (abort.signal.aborted) return;
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        const now = audio.currentTime;
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain).connect(destination);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(1, now + FADE);
        source.start();
        if (playing.current) fadeOut(playing.current, audio);
        playing.current = { source, gain, started: now };
        setPhase('playing');
      } catch {
        if (abort.signal.aborted) return;
        if (playing.current) fadeOut(playing.current, audio);
        playing.current = null;
        setActive(false);
        setPhase('error');
      }
    }

    void play(ctx, master);
    return () => abort.abort();
  }, [active, concept]);

  function toggle() {
    if (!active) {
      void enable();
      return;
    }
    ++intent.current;
    if (playing.current && context.current) fadeOut(playing.current, context.current);
    playing.current = null;
    savePreferences(false, volume);
    setActive(false);
    setPhase('idle');
  }

  return (
    <div className={s.audio}>
      <button type="button" className={s.control} aria-pressed={active} onClick={toggle}>
        <span aria-hidden className={s.wave} data-playing={phase === 'playing'}><i /><i /><i /></span>
        <span>SOUND {active ? 'ON' : 'OFF'}</span>
      </button>
      {active ? (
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
      ) : null}
      {phase === 'error' ? (
        <span role="status" className={s.audioError}>{ca ? 'Torna a activar el so.' : 'Vuelve a activar el sonido.'}</span>
      ) : null}
    </div>
  );
}
