/*
 * SkyTopDigital — prototype soundtrack synthesiser (runs in a browser page, Web Audio, offline).
 *
 * Every sound here is synthesised: oscillators, filtered noise and inharmonic partials. No samples,
 * no third-party audio. `render.mjs` loads this file in headless Chromium and calls
 * `window.renderTrack(id)` / `window.renderSfx(id)`.
 *
 * Loop strategy: a composition is a 16-bar cycle. It is rendered three times in a row and only the
 * middle cycle is kept, so reverb tails, delays and the compressor are in steady state at both ends
 * and the cycle joins itself without a seam.
 */
(() => {
  const SR = 44100;
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function curve(fn, n = 2048) {
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = fn((i / (n - 1)) * 2 - 1);
    return c;
  }
  const soft = (k) => curve((x) => Math.tanh(k * x) / Math.tanh(k));
  const crush = (steps) => curve((x) => Math.round(x * steps) / steps);

  function impulse(ctx, seconds, decay, seed) {
    const r = rng(seed);
    const len = Math.floor(seconds * ctx.sampleRate);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  /** The studio: buses, sends and the instruments that play into them. */
  function engine(ctx, { bpm, seed = 1, verbTime = 2.2, master = {}, linear = false, cuts = [] }) {
    const r = rng(seed);
    const beat = 60 / bpm;
    const s16 = beat / 4;

    const noise = ctx.createBuffer(1, SR * 2, SR);
    {
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    }

    // master: glue compression, soft saturation
    const mix = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = master.threshold ?? -16;
    comp.ratio.value = master.ratio ?? 3;
    comp.knee.value = 8;
    comp.attack.value = 0.012;
    comp.release.value = 0.18;
    const sat = ctx.createWaveShaper();
    sat.curve = soft(master.drive ?? 1.3);
    sat.oversample = '4x';
    const out = ctx.createGain();
    out.gain.value = master.gain ?? 0.85;
    // `gate` is the master cut used for MOTION's digital stops.
    const gate = ctx.createGain();
    if (linear) mix.connect(ctx.destination);
    else mix.connect(comp).connect(sat).connect(gate).connect(out).connect(ctx.destination);

    const verb = ctx.createConvolver();
    verb.buffer = impulse(ctx, verbTime, 3, seed + 7);
    const verbIn = ctx.createGain();
    const verbHp = ctx.createBiquadFilter();
    verbHp.type = 'highpass';
    verbHp.frequency.value = 280;
    verbIn.connect(verbHp).connect(verb).connect(mix);

    // tempo-synced ping-pong delay (dotted eighth by default)
    function delayLine(time, feedback, tone) {
      const input = ctx.createGain();
      const l = ctx.createDelay(2);
      const rr = ctx.createDelay(2);
      l.delayTime.value = time;
      rr.delayTime.value = time;
      const fb = ctx.createGain();
      fb.gain.value = feedback;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = tone;
      const merge = ctx.createChannelMerger(2);
      input.connect(l);
      l.connect(rr);
      rr.connect(lp).connect(fb).connect(l);
      l.connect(merge, 0, 0);
      rr.connect(merge, 0, 1);
      const ret = ctx.createGain();
      ret.gain.value = 0.55;
      merge.connect(ret).connect(mix);
      return input;
    }
    const delay = delayLine(s16 * 3, 0.38, 4200);

    /** A mixer channel: level, pan, sends, optional side-chain ducking on the kick. */
    function bus({ gain = 1, pan = 0, reverb = 0, echo = 0, duck = 0, hp = 0 } = {}) {
      const input = ctx.createGain();
      const level = ctx.createGain();
      level.gain.value = gain;
      let node = input;
      if (hp) {
        const f = ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = hp;
        node.connect(f);
        node = f;
      }
      const ducker = ctx.createGain();
      node.connect(ducker).connect(level);
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      level.connect(p).connect(mix);
      if (reverb) {
        const s = ctx.createGain();
        s.gain.value = reverb;
        level.connect(s).connect(verbIn);
      }
      if (echo) {
        const s = ctx.createGain();
        s.gain.value = echo;
        level.connect(s).connect(delay);
      }
      return { input, ducker, duck };
    }
    const ducked = [];
    function sidechain(t, amount = 1, hold = 0.05, release = beat * 0.55) {
      for (const b of ducked) {
        const g = b.ducker.gain;
        const depth = 1 - b.duck * amount;
        g.setValueAtTime(1, t);
        g.linearRampToValueAtTime(depth, t + 0.006);
        g.setValueAtTime(depth, t + hold);
        g.setTargetAtTime(1, t + hold, release / 4);
      }
    }
    function busDucked(opts) {
      const b = bus(opts);
      if (b.duck) ducked.push(b);
      return b;
    }

    function env(g, t, a, peak, d, sustain = 0, hold = 0, rel = 0.05) {
      g.setValueAtTime(0.0001, t);
      g.linearRampToValueAtTime(peak, t + a);
      if (hold > 0) {
        g.setTargetAtTime(Math.max(peak * sustain, 0.0001), t + a, d / 3);
        g.setValueAtTime(Math.max(peak * sustain, 0.0001), t + a + hold);
        g.setTargetAtTime(0.0001, t + a + hold, rel / 3);
      } else {
        g.setTargetAtTime(0.0001, t + a, d / 4);
      }
    }

    function noiseSrc(t, len) {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.start(t, r() * 1.4, len + 0.05);
      return s;
    }
    function filt(type, f, q = 0.7) {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    }

    // ───────── drums ─────────
    function kick(t, out, { vel = 1, f0 = 165, f1 = 46, sweep = 0.075, decay = 0.42, click = 0.35, drive = 0 } = {}) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
      const g = ctx.createGain();
      env(g.gain, t, 0.002, vel, decay);
      let n = o.connect(g);
      if (drive) {
        const w = ctx.createWaveShaper();
        w.curve = soft(drive);
        n = n.connect(w);
      }
      n.connect(out);
      o.start(t);
      o.stop(t + decay * 2 + 0.1);
      if (click) {
        const s = noiseSrc(t, 0.01);
        const g2 = ctx.createGain();
        env(g2.gain, t, 0.0005, vel * click, 0.012);
        s.connect(filt('highpass', 1800)).connect(g2).connect(out);
      }
    }
    function snare(t, out, { vel = 1, tone = 190, decay = 0.2, bright = 2200, body = 0.5 } = {}) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(tone * 1.3, t);
      o.frequency.exponentialRampToValueAtTime(tone, t + 0.03);
      const g = ctx.createGain();
      env(g.gain, t, 0.001, vel * body, 0.11);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.4);
      const s = noiseSrc(t, decay * 2);
      const g2 = ctx.createGain();
      env(g2.gain, t, 0.001, vel * 0.9, decay);
      s.connect(filt('bandpass', bright, 0.7)).connect(filt('highpass', 700)).connect(g2).connect(out);
    }
    function clap(t, out, { vel = 1, f = 1150, decay = 0.17 } = {}) {
      const bp = filt('bandpass', f, 1.1);
      const g = ctx.createGain();
      bp.connect(g).connect(out);
      g.gain.setValueAtTime(0.0001, t);
      for (const [i, dt] of [0, 0.011, 0.023].entries()) {
        g.gain.setValueAtTime(vel * (0.75 + i * 0.1), t + dt);
        g.gain.setTargetAtTime(0.0001, t + dt + 0.001, 0.004);
      }
      g.gain.setValueAtTime(vel, t + 0.034);
      g.gain.setTargetAtTime(0.0001, t + 0.035, decay / 4);
      noiseSrc(t, decay * 2 + 0.05).connect(bp);
    }
    function hat(t, out, { vel = 1, open = false, decay, tone = 8200 } = {}) {
      const d = decay ?? (open ? 0.26 : 0.042);
      const g = ctx.createGain();
      env(g.gain, t, 0.0008, vel, d);
      noiseSrc(t, d * 2).connect(filt('highpass', tone, 0.6)).connect(filt('peaking', 11000, 1)).connect(g).connect(out);
    }
    function shaker(t, out, { vel = 1 } = {}) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.018);
      g.gain.setTargetAtTime(0.0001, t + 0.02, 0.018);
      noiseSrc(t, 0.12).connect(filt('bandpass', 6500, 1.4)).connect(g).connect(out);
    }
    function tom(t, out, { f = 110, vel = 1, decay = 0.55, skin = 0.25 } = {}) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f * 1.7, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      const g = ctx.createGain();
      env(g.gain, t, 0.002, vel, decay);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay * 2 + 0.1);
      const s = noiseSrc(t, 0.2);
      const g2 = ctx.createGain();
      env(g2.gain, t, 0.001, vel * skin, 0.08);
      s.connect(filt('lowpass', 900)).connect(g2).connect(out);
    }
    /** Struck metal: inharmonic partials, each with its own decay (anvil, plate, gong). */
    function metal(t, out, { f = 420, vel = 1, decay = 0.6, ratios = [1, 2.76, 5.4, 8.93, 11.2], bright = 0.5, knock = 0.3 } = {}) {
      ratios.forEach((k, i) => {
        const o = ctx.createOscillator();
        o.frequency.value = f * k * (1 + (r() - 0.5) * 0.004);
        const g = ctx.createGain();
        const a = vel * (i === 0 ? 0.55 : bright * Math.pow(0.72, i));
        env(g.gain, t, 0.0008, a, decay * Math.pow(0.78, i));
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + decay * 2.2 + 0.1);
      });
      if (knock) {
        const g = ctx.createGain();
        env(g.gain, t, 0.0005, vel * knock, 0.025);
        noiseSrc(t, 0.05).connect(filt('bandpass', f * 4, 0.8)).connect(g).connect(out);
      }
    }
    /** 808-style six-square metallic noise (ride / bell tick). */
    function cymbal(t, out, { vel = 1, decay = 0.9, base = 330, tone = 7000 } = {}) {
      const g = ctx.createGain();
      env(g.gain, t, 0.001, vel, decay);
      const hp = filt('highpass', tone, 0.7);
      hp.connect(g).connect(out);
      for (const k of [2, 3, 4.16, 5.43, 6.79, 8.21]) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = base * k;
        const og = ctx.createGain();
        og.gain.value = 0.18;
        o.connect(og).connect(hp);
        o.start(t);
        o.stop(t + decay * 2 + 0.1);
      }
    }
    function crash(t, out, { vel = 1, decay = 2.2 } = {}) {
      const g = ctx.createGain();
      env(g.gain, t, 0.002, vel, decay);
      noiseSrc(t, Math.min(decay * 1.6, 1.9)).connect(filt('highpass', 4200, 0.5)).connect(g).connect(out);
      cymbal(t, out, { vel: vel * 0.5, decay: decay * 0.8, base: 410, tone: 5200 });
    }

    // ───────── tonal ─────────
    function voice(type, f, detune = 0) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      return o;
    }
    /** Bass with a resonant filter envelope; `glide` bends into the note for an elastic attack. */
    function bass(t, n, dur, out, { vel = 1, wave = 'sawtooth', cut = 380, env: amt = 5, q = 6, decay = 0.16, sub = 0.6, glide = 0, drive = 0, release = 0.03 } = {}) {
      const f = hz(n);
      const lp = filt('lowpass', cut, q);
      lp.frequency.setValueAtTime(cut * amt, t);
      lp.frequency.setTargetAtTime(cut, t + 0.002, decay / 3);
      const g = ctx.createGain();
      env(g.gain, t, 0.004, vel, 0.3, 0.85, Math.max(dur - 0.004, 0.01), release);
      let tail = lp;
      if (drive) {
        const w = ctx.createWaveShaper();
        w.curve = soft(drive);
        w.oversample = '2x';
        tail = lp.connect(w);
      }
      tail.connect(g).connect(out);
      const end = t + dur + release * 3 + 0.05;
      for (const [type, mult, level, det] of [[wave, 1, 0.7, -6], [wave, 1, 0.5, 6], ['sine', 0.5, sub, 0]]) {
        const o = voice(type, f * mult, det);
        if (glide) {
          o.frequency.setValueAtTime(f * mult * Math.pow(2, glide / 12), t);
          o.frequency.setTargetAtTime(f * mult, t, 0.018);
        }
        const og = ctx.createGain();
        og.gain.value = level;
        o.connect(og).connect(type === 'sine' ? g : lp);
        o.start(t);
        o.stop(end);
      }
    }
    /** Detuned-saw bass with a slow filter movement and grit (reese). */
    function reese(t, n, dur, out, { vel = 1, cut = 520, to = 1400, drive = 3.2, sub = 0.7 } = {}) {
      const f = hz(n);
      const lp = filt('lowpass', cut, 3.5);
      lp.frequency.setValueAtTime(cut, t);
      lp.frequency.linearRampToValueAtTime(to, t + dur * 0.6);
      lp.frequency.linearRampToValueAtTime(cut, t + dur);
      const w = ctx.createWaveShaper();
      w.curve = soft(drive);
      w.oversample = '2x';
      const g = ctx.createGain();
      env(g.gain, t, 0.005, vel, 0.4, 0.9, Math.max(dur - 0.005, 0.01), 0.02);
      lp.connect(w).connect(g).connect(out);
      for (const det of [-17, 0, 14]) {
        const o = voice('sawtooth', f, det);
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.15);
      }
      const s = voice('sine', f / 2);
      const sg = ctx.createGain();
      sg.gain.value = sub;
      s.connect(sg).connect(g);
      s.start(t);
      s.stop(t + dur + 0.15);
    }
    function pluck(t, n, out, { vel = 1, decay = 0.22, cut = 900, bright = 7500, wave = 'sawtooth', square = 0.35 } = {}) {
      const f = hz(n);
      const lp = filt('lowpass', cut, 2.2);
      lp.frequency.setValueAtTime(bright, t);
      lp.frequency.setTargetAtTime(cut, t + 0.001, decay / 3);
      const g = ctx.createGain();
      env(g.gain, t, 0.002, vel, decay);
      lp.connect(g).connect(out);
      for (const [type, det, lvl] of [[wave, -8, 0.5], [wave, 8, 0.5], ['square', 0, square]]) {
        const o = voice(type, f, det);
        const og = ctx.createGain();
        og.gain.value = lvl;
        o.connect(og).connect(lp);
        o.start(t);
        o.stop(t + decay * 2 + 0.1);
      }
    }
    function pad(t, notes, dur, out, { vel = 1, cut = 1700, attack = 0.35, release = 0.6, voices = [-11, 0, 11] } = {}) {
      const lp = filt('lowpass', cut, 0.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + attack);
      g.gain.setValueAtTime(vel, t + dur);
      g.gain.setTargetAtTime(0.0001, t + dur, release / 3);
      lp.connect(g).connect(out);
      for (const n of notes) {
        for (const det of voices) {
          const o = voice('sawtooth', hz(n), det + (r() - 0.5) * 3);
          const og = ctx.createGain();
          og.gain.value = 0.22 / notes.length;
          o.connect(og).connect(lp);
          o.start(t);
          o.stop(t + dur + release * 2 + 0.1);
        }
      }
    }
    /** Bowed string section: detuned saws, slow vibrato, a bow-like filter swell. Short = spiccato. */
    function strings(t, n, dur, out, { vel = 1, short = false, cut = 2600, tremolo = 0 } = {}) {
      const f = hz(n);
      const lp = filt('lowpass', cut, 0.9);
      const g = ctx.createGain();
      if (short) {
        env(g.gain, t, 0.008, vel, Math.min(dur, 0.16));
        lp.frequency.setValueAtTime(cut * 1.6, t);
        lp.frequency.setTargetAtTime(cut * 0.6, t, 0.05);
      } else {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vel, t + Math.min(0.25, dur * 0.3));
        g.gain.setValueAtTime(vel, t + dur);
        g.gain.setTargetAtTime(0.0001, t + dur, 0.12);
      }
      let tail = lp.connect(g);
      if (tremolo) {
        const trem = ctx.createGain();
        trem.gain.value = 0.55;
        const lfo = ctx.createOscillator();
        lfo.type = 'square';
        lfo.frequency.value = tremolo;
        const depth = ctx.createGain();
        depth.gain.value = 0.42;
        lfo.connect(depth).connect(trem.gain);
        lfo.start(t);
        lfo.stop(t + dur + 0.6);
        tail = tail.connect(trem);
      }
      tail.connect(out);
      const end = t + dur + (short ? 0.4 : 0.6);
      for (const det of [-9, -3, 4, 10]) {
        const o = voice('sawtooth', f, det);
        if (!short) {
          const vib = ctx.createOscillator();
          vib.frequency.value = 5.2 + r() * 0.6;
          const vd = ctx.createGain();
          vd.gain.value = 7;
          vib.connect(vd).connect(o.detune);
          vib.start(t);
          vib.stop(end);
        }
        const og = ctx.createGain();
        og.gain.value = 0.25;
        o.connect(og).connect(lp);
        o.start(t);
        o.stop(end);
      }
    }
    /** Low brass-like swell ("braam"): saws through a filter that opens with the swell. */
    function braam(t, notes, dur, out, { vel = 1 } = {}) {
      const lp = filt('lowpass', 220, 1.4);
      lp.frequency.setValueAtTime(220, t);
      lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.35);
      lp.frequency.setTargetAtTime(380, t + dur * 0.4, dur * 0.3);
      const w = ctx.createWaveShaper();
      w.curve = soft(2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.06);
      g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.25);
      lp.connect(w).connect(g).connect(out);
      for (const n of notes) {
        for (const det of [-8, 0, 8]) {
          const o = voice('sawtooth', hz(n), det);
          const og = ctx.createGain();
          og.gain.value = 0.3 / notes.length;
          o.connect(og).connect(lp);
          o.start(t);
          o.stop(t + dur + 0.6);
        }
      }
    }
    /** Short digital tone: square through an amplitude-quantising shaper (bit-crushed). */
    function blip(t, n, out, { vel = 1, dur = 0.05, steps = 6, wave = 'square', to } = {}) {
      const o = voice(wave, hz(n));
      if (to !== undefined) o.frequency.exponentialRampToValueAtTime(hz(to), t + dur);
      const w = ctx.createWaveShaper();
      w.curve = crush(steps);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vel, t);
      g.gain.setValueAtTime(vel, t + dur * 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(w).connect(g).connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
    function zap(t, out, { vel = 1, from = 2600, to = 90, dur = 0.12 } = {}) {
      const o = voice('sine', from);
      o.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = ctx.createGain();
      env(g.gain, t, 0.001, vel, dur);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dur * 2 + 0.05);
    }
    /** Master cut: the whole mix drops out for `len` seconds (a hard digital stop). */
    function cut(t, len) {
      if (linear) {
        cuts.push([t, len]);
        return;
      }
      const g = gate.gain;
      g.setValueAtTime(1, t);
      g.linearRampToValueAtTime(0.0001, t + 0.003);
      g.setValueAtTime(0.0001, t + len - 0.003);
      g.linearRampToValueAtTime(1, t + len);
    }

    return { ctx, beat, s16, r, master: { comp, sat, gate, out }, bus, busDucked, sidechain, kick, snare, clap, hat, shaker, tom, metal, cymbal, crash, bass, reese, pluck, pad, strings, braam, blip, zap, cut };
  }

  // chord helpers: notes as MIDI numbers
  const triad = (root, minor) => [root, root + (minor ? 3 : 4), root + 7];

  /*
   * ───────── compositions ─────────
   * Each one gets the engine and the cycle start time t0, and schedules 16 bars.
   * Rhythm starts on the very first beat: kick, bass and percussion are present in every bar.
   */
  const TRACKS = {
    /* FLOW A — 122 BPM, F# minor. Four-on-the-floor, elastic offbeat bass, bright 16th arpeggios. */
    'flow-a': {
      bpm: 122, bars: 16, seed: 11,
      master: { threshold: -15, drive: 1.25, gain: 0.82 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const drums = e.bus({ gain: 0.95 });
        const kickB = e.bus({ gain: 1 });
        const hats = e.bus({ gain: 0.42, pan: 0.18, hp: 400 });
        const bassB = e.busDucked({ gain: 0.62, duck: 0.65 });
        const arp = e.busDucked({ gain: 0.26, echo: 0.42, reverb: 0.22, pan: -0.1, duck: 0.35 });
        const arp2 = e.busDucked({ gain: 0.15, echo: 0.5, reverb: 0.3, pan: 0.25, duck: 0.35 });
        const padB = e.busDucked({ gain: 0.34, reverb: 0.4, duck: 0.7 });
        const chords = [[54, true], [50, false], [57, false], [52, false]]; // F#m D A E
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const [root, minor] = chords[b % 4];
          const tones = triad(root, minor);
          if (b === 0) e.crash(t, drums.input, { vel: 0.32 });
          for (let q = 0; q < 4; q++) {
            e.kick(t + q * beat, kickB.input, { vel: 1, f0: 170, f1: 47, decay: 0.38 });
            e.sidechain(t + q * beat);
          }
          for (const q of [1, 3]) {
            e.clap(t + q * beat, drums.input, { vel: 0.62 });
            e.snare(t + q * beat, drums.input, { vel: 0.28, decay: 0.12 });
          }
          for (let i = 0; i < 16; i++) {
            const off = i % 4 === 2;
            e.hat(t + i * s16, hats.input, { vel: off ? 0.75 : i % 2 ? 0.42 : 0.3, open: off && b % 2 === 1 && i === 14 });
            if (off) e.hat(t + i * s16, hats.input, { vel: 0.38, open: true, decay: 0.16 });
          }
          // elastic bass: offbeat push with octave jumps and a bend into each note
          const low = root - 24;
          const steps = [[0, 0, 1], [2, 0, 1], [3, 12, 1], [6, 0, 1], [7, 7, 1], [10, 0, 1], [11, 12, 1], [14, 0, 1], [15, 10, 1]];
          for (const [i, d] of steps) {
            e.bass(t + i * s16, low + d, s16 * (i === 0 ? 1.4 : 0.9), bassB.input, { vel: i === 0 ? 0.75 : 0.95, cut: 260, env: 9, q: 9, decay: 0.12, glide: d ? 1.5 : 0.8, drive: 1.4 });
          }
          // arpeggio: up through the chord, two octaves, bright pluck into a dotted-eighth echo
          const arpNotes = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[0] + 24, tones[2] + 12, tones[1] + 24, tones[0] + 24, tones[2] + 24];
          for (let i = 0; i < 16; i++) {
            const n = arpNotes[(i + (b % 2) * 3) % arpNotes.length];
            e.pluck(t + i * s16, n, arp.input, { vel: i % 4 === 0 ? 1 : 0.72, decay: 0.2, cut: 1100, bright: 8800 });
            if (b >= 8 && i % 2 === 0) e.pluck(t + i * s16 + s16 * 0.5, n + 12, arp2.input, { vel: 0.7, decay: 0.12, cut: 2200, bright: 11000, wave: 'square', square: 0.2 });
          }
          e.pad(t, tones.map((n) => n + 12), bar - 0.05, padB.input, { vel: 0.9, cut: 1900, attack: 0.08, release: 0.3 });
          if (b === 7 || b === 15) {
            for (let i = 12; i < 16; i++) e.snare(t + i * s16, drums.input, { vel: 0.25 + (i - 12) * 0.12, decay: 0.09 });
          }
        }
      },
    },

    /* FLOW B — 120 BPM, B minor. Swung groove with a skipped kick, rolling 16th bass, up-down arp. */
    'flow-b': {
      bpm: 120, bars: 16, seed: 23,
      master: { threshold: -15, drive: 1.25, gain: 0.82 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const swing = s16 * 0.16;
        const at = (t, i) => t + i * s16 + (i % 2 ? swing : 0);
        const drums = e.bus({ gain: 0.9 });
        const kickB = e.bus({ gain: 1 });
        const hats = e.bus({ gain: 0.4, pan: -0.15, hp: 400 });
        const perc = e.bus({ gain: 0.32, pan: 0.3, reverb: 0.15 });
        const bassB = e.busDucked({ gain: 0.6, duck: 0.6 });
        const arp = e.busDucked({ gain: 0.25, echo: 0.48, reverb: 0.25, duck: 0.3 });
        const stab = e.busDucked({ gain: 0.2, reverb: 0.35, echo: 0.2, duck: 0.5 });
        const chords = [[47, true], [43, false], [50, false], [45, false]]; // Bm G D A
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const [root, minor] = chords[b % 4];
          const tones = triad(root, minor);
          if (b === 0 || b === 8) e.crash(t, drums.input, { vel: 0.28 });
          for (const i of [0, 4, 8, 11, 12]) {
            if (i === 11 && b % 2 === 0) continue;
            e.kick(at(t, i), kickB.input, { vel: i === 11 ? 0.7 : 1, f0: 160, f1: 45, decay: 0.36 });
            e.sidechain(at(t, i), i === 11 ? 0.6 : 1);
          }
          for (const q of [1, 3]) e.clap(t + q * beat, drums.input, { vel: 0.66, f: 1300 });
          for (let i = 0; i < 16; i++) {
            e.hat(at(t, i), hats.input, { vel: [0.32, 0.5, 0.75, 0.5][i % 4], open: i === 6 || i === 14, decay: i === 6 || i === 14 ? 0.18 : undefined });
            if ([3, 7, 10, 13].includes(i)) e.shaker(at(t, i), perc.input, { vel: 0.8 });
          }
          e.tom(at(t, 7), perc.input, { f: 260, vel: 0.35, decay: 0.15 });
          // rolling bass: every 16th, root with octave on the off-sixteenths, accent on the beat
          const low = root - 24;
          for (let i = 0; i < 16; i++) {
            const d = i % 4 === 3 ? 12 : i % 8 === 6 ? 7 : 0;
            e.bass(at(t, i), low + d, s16 * 0.7, bassB.input, { vel: i % 4 === 0 ? 0.75 : 0.95, cut: 300 + (i % 4) * 60, env: 7, q: 8, decay: 0.1, glide: i % 4 === 2 ? 1.2 : 0, drive: 1.2 });
          }
          const pattern = [0, 1, 2, 3, 2, 1, 3, 2];
          const ladder = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[0] + 24];
          for (let i = 0; i < 16; i++) {
            const n = ladder[pattern[i % 8]] + (b % 4 === 3 && i >= 8 ? 12 : 0);
            e.pluck(at(t, i), n, arp.input, { vel: i % 2 ? 0.65 : 0.95, decay: 0.24, cut: 1300, bright: 9500 });
          }
          if (b >= 4) {
            for (const i of [2, 6, 10, 13]) e.pad(at(t, i), tones.map((n) => n + 24), s16 * 0.8, stab.input, { vel: 1, cut: 4200, attack: 0.004, release: 0.12, voices: [-14, -5, 5, 14] });
          }
          if (b % 4 === 3) for (let i = 12; i < 16; i++) e.tom(at(t, i), perc.input, { f: 180 - (i - 12) * 22, vel: 0.5, decay: 0.2 });
        }
      },
    },

    /* DIMENSION A — 108 BPM, D minor. Deep half-time drums, anvils, driven eighth bass, spiccato strings. */
    'dimension-a': {
      bpm: 108, bars: 16, seed: 31, verbTime: 3.4,
      master: { threshold: -17, drive: 1.35, gain: 0.85 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const drums = e.bus({ gain: 1, reverb: 0.18 });
        const big = e.bus({ gain: 0.95, reverb: 0.35 });
        const metalB = e.bus({ gain: 0.2, reverb: 0.45, pan: 0.22, hp: 300 });
        const ticks = e.bus({ gain: 0.18, pan: -0.25, hp: 2000 });
        const bassB = e.busDucked({ gain: 0.6, duck: 0.45 });
        const strLow = e.busDucked({ gain: 0.34, reverb: 0.28, pan: -0.12, duck: 0.3 });
        const strHigh = e.bus({ gain: 0.16, reverb: 0.55, pan: 0.15 });
        const brass = e.bus({ gain: 0.42, reverb: 0.5 });
        const chords = [[50, true], [46, false], [43, true], [45, false]]; // Dm Bb Gm A
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const [root, minor] = chords[b % 4];
          const tones = triad(root, minor);
          if (b % 4 === 0) {
            e.crash(t, big.input, { vel: 0.22, decay: 3 });
            e.braam(t, [root - 24, root - 12, root - 5], bar * 1.6, brass.input, { vel: 0.9 });
          }
          // kick: 1, the "and" of 2, 3-and; snare/boom on 3
          for (const i of [0, 6, 10]) {
            e.kick(t + i * s16, drums.input, { vel: i ? 0.85 : 1, f0: 140, f1: 40, decay: 0.6, drive: 1.6 });
            e.sidechain(t + i * s16, 0.8);
          }
          e.tom(t + 8 * s16, big.input, { f: 62, vel: 1, decay: 1.1, skin: 0.5 });
          e.snare(t + 8 * s16, big.input, { vel: 0.75, tone: 150, decay: 0.35, bright: 1600, body: 0.7 });
          // metallic hits: on 2-and and 4, plus a high plate on the last sixteenth
          e.metal(t + 6 * s16, metalB.input, { f: 310, vel: 0.9, decay: 0.9 });
          e.metal(t + 12 * s16, metalB.input, { f: 465, vel: 0.75, decay: 0.6 });
          if (b % 2) e.metal(t + 15 * s16, metalB.input, { f: 820, vel: 0.5, decay: 0.3, ratios: [1, 2.41, 3.87, 5.92] });
          for (let i = 0; i < 16; i++) e.hat(t + i * s16, ticks.input, { vel: i % 4 === 2 ? 0.9 : 0.45, decay: 0.03, tone: 6000 });
          // marked bass: driven eighths, octave on the offbeats
          for (let i = 0; i < 8; i++) {
            e.bass(t + i * 2 * s16, root - 24 + (i % 2 ? 12 : 0), s16 * 1.6, bassB.input, { vel: i % 2 ? 0.7 : 1, wave: 'sawtooth', cut: 220, env: 6, q: 5, decay: 0.14, drive: 2.4, sub: 0.8 });
          }
          // spiccato string ostinato in sixteenths
          const ost = [tones[0], tones[0] + 12, tones[2], tones[0] + 12, tones[1], tones[0] + 12, tones[2], tones[1] + 12];
          for (let i = 0; i < 16; i++) e.strings(t + i * s16, ost[i % 8] - 12, s16, strLow.input, { vel: i % 4 === 0 ? 1 : 0.62, short: true, cut: 2100 });
          if (b >= 4) e.strings(t, tones[2] + 12, bar - 0.04, strHigh.input, { vel: 0.8, cut: 3600 });
          if (b % 4 === 3) {
            for (let i = 0; i < 8; i++) e.tom(t + (8 + i) * s16, big.input, { f: 70 + (i % 2) * 18, vel: 0.5 + i * 0.06, decay: 0.4 });
          }
        }
      },
    },

    /* DIMENSION B — 112 BPM, C minor. Driving 3-3-2 pulse, tremolo strings, anvils on the off-sixteenths. */
    'dimension-b': {
      bpm: 112, bars: 16, seed: 37, verbTime: 3,
      master: { threshold: -17, drive: 1.35, gain: 0.85 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const drums = e.bus({ gain: 1, reverb: 0.16 });
        const big = e.bus({ gain: 0.9, reverb: 0.32 });
        const metalB = e.bus({ gain: 0.18, reverb: 0.4, pan: -0.2, hp: 300 });
        const bassB = e.busDucked({ gain: 0.6, duck: 0.4 });
        const cello = e.busDucked({ gain: 0.36, reverb: 0.25, pan: 0.1, duck: 0.25 });
        const trem = e.bus({ gain: 0.15, reverb: 0.5, pan: -0.1 });
        const brass = e.bus({ gain: 0.36, reverb: 0.45 });
        const chords = [[48, true], [44, false], [51, false], [43, false]]; // Cm Ab Eb G
        const pulse = [0, 3, 6, 8, 11, 14]; // 3-3-2 | 3-3-2
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const [root, minor] = chords[b % 4];
          const tones = triad(root, minor);
          if (b % 8 === 0) e.crash(t, big.input, { vel: 0.25, decay: 3 });
          if (b % 2 === 0) e.braam(t, [root - 24, root - 12], bar * 1.2, brass.input, { vel: 0.8 });
          for (let q = 0; q < 4; q++) {
            e.kick(t + q * beat, drums.input, { vel: q % 2 ? 0.8 : 1, f0: 130, f1: 38, decay: 0.55, drive: 1.8 });
            e.sidechain(t + q * beat, 0.7);
          }
          for (const q of [1, 3]) e.snare(t + q * beat, big.input, { vel: 0.7, tone: 165, decay: 0.3, bright: 1800, body: 0.65 });
          for (const i of [3, 7, 11, 13]) e.tom(t + i * s16, drums.input, { f: i === 13 ? 95 : 75, vel: 0.55, decay: 0.35 });
          for (const i of [1, 5, 9, 15]) e.metal(t + i * s16, metalB.input, { f: i === 9 ? 610 : 390, vel: 0.75, decay: 0.45, ratios: [1, 2.32, 4.25, 6.63], knock: 0.4 });
          if (b % 4 === 3) e.metal(t + 12 * s16, metalB.input, { f: 155, vel: 1, decay: 1.6, ratios: [1, 1.51, 2.23, 2.98, 4.1], bright: 0.7 });
          for (const i of pulse) {
            e.bass(t + i * s16, root - 24, s16 * 2.2, bassB.input, { vel: i % 8 === 0 ? 1 : 0.85, cut: 240, env: 6, q: 5, decay: 0.15, drive: 2.6, sub: 0.8 });
            e.strings(t + i * s16, root - 12 + (i === 6 || i === 14 ? 7 : 0), s16 * 2, cello.input, { vel: i % 8 === 0 ? 1 : 0.7, short: true, cut: 1800 });
          }
          e.strings(t, tones[1] + 12, bar - 0.04, trem.input, { vel: 0.9, cut: 3400, tremolo: 1 / s16 });
          e.strings(t, tones[2] + 12, bar - 0.04, trem.input, { vel: 0.7, cut: 3400, tremolo: 1 / s16 });
          if (b % 4 === 3) for (let i = 12; i < 16; i++) e.snare(t + i * s16, big.input, { vel: 0.3 + (i - 12) * 0.15, tone: 150, decay: 0.12, bright: 1500 });
        }
      },
    },

    /* MOTION A — 134 BPM, E minor. Dry breakbeat with ghost notes, reese bass, digital cuts and stutters. */
    'motion-a': {
      bpm: 134, bars: 16, seed: 41, verbTime: 1.2,
      master: { threshold: -14, drive: 1.6, gain: 0.8 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const drums = e.bus({ gain: 1, reverb: 0.04 });
        const hats = e.bus({ gain: 0.36, pan: 0.15, hp: 500 });
        const bassB = e.busDucked({ gain: 0.55, duck: 0.4 });
        const fx = e.bus({ gain: 0.24, pan: -0.2, echo: 0.25 });
        const stab = e.bus({ gain: 0.18, reverb: 0.12, pan: 0.2 });
        const notes = [40, 36, 38, 35]; // E C D B
        const breaks = [
          { k: [0, 10], s: [4, 12], g: [7, 9, 15] },
          { k: [0, 2, 10, 11], s: [4, 12], g: [6, 14] },
        ];
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const root = notes[b % 4];
          const p = breaks[b % 2];
          if (b === 0 || b === 8) e.crash(t, drums.input, { vel: 0.28, decay: 1.4 });
          for (const i of p.k) {
            e.kick(t + i * s16, drums.input, { vel: 1, f0: 190, f1: 50, sweep: 0.05, decay: 0.26, click: 0.6, drive: 2 });
            e.sidechain(t + i * s16, 0.7, 0.03, beat * 0.35);
          }
          for (const i of p.s) e.snare(t + i * s16, drums.input, { vel: 1, tone: 210, decay: 0.15, bright: 2600, body: 0.6 });
          for (const i of p.g) e.snare(t + i * s16, drums.input, { vel: 0.24, tone: 230, decay: 0.06, bright: 3200, body: 0.2 });
          for (let i = 0; i < 16; i += 2) e.hat(t + i * s16, hats.input, { vel: i % 4 === 2 ? 0.8 : 0.5 });
          if (b % 2) e.hat(t + 13 * s16, hats.input, { vel: 0.6 }), e.hat(t + 14 * s16, hats.input, { vel: 0.7, open: true, decay: 0.12 });
          // reese bass phrase: long root, two short pushes
          e.reese(t, root - 12, s16 * 5.5, bassB.input, { vel: 1, cut: 420, to: 1500 });
          e.reese(t + 6 * s16, root - 12 + (b % 2 ? 3 : 0), s16 * 1.5, bassB.input, { vel: 0.9, cut: 600, to: 900 });
          e.reese(t + 10 * s16, root - 12 + 7, s16 * 3.5, bassB.input, { vel: 0.95, cut: 420, to: 1800 });
          e.reese(t + 14 * s16, root, s16 * 1.2, bassB.input, { vel: 0.8, cut: 700, to: 1100 });
          // digital stabs, short, on the syncopations
          for (const i of [3, 11]) e.blip(t + i * s16, root + 36 + (i === 11 ? 7 : 0), stab.input, { vel: 0.9, dur: s16 * 0.6, steps: 5 });
          // cuts and stutters to end phrases
          if (b % 2 === 1) e.cut(t + 15 * s16, s16 * 0.8);
          if (b % 4 === 3) {
            for (let i = 0; i < 8; i++) e.snare(t + 12 * s16 + i * (s16 / 2), drums.input, { vel: 0.3 + i * 0.06, tone: 200 + i * 25, decay: 0.05, bright: 3000 + i * 200, body: 0.3 });
            e.zap(t + 15 * s16, fx.input, { vel: 0.8 });
          }
          if (b % 4 === 1) for (let i = 0; i < 4; i++) e.blip(t + (8 + i) * s16 + s16 * 0.5, 88 - i * 5, fx.input, { vel: 0.6, dur: 0.03, steps: 3 });
        }
      },
    },

    /* MOTION B — 136 BPM, G minor. Broken 2-step break, wobbling square bass, crushed chord stabs, gates. */
    'motion-b': {
      bpm: 136, bars: 16, seed: 53, verbTime: 1,
      master: { threshold: -14, drive: 1.7, gain: 0.8 },
      play(e, t0) {
        const { s16, beat } = e;
        const bar = beat * 4;
        const drums = e.bus({ gain: 1, reverb: 0.03 });
        const hats = e.bus({ gain: 0.34, pan: -0.18, hp: 500 });
        const bassB = e.busDucked({ gain: 0.58, duck: 0.45 });
        const stab = e.bus({ gain: 0.2, pan: 0.18, echo: 0.12 });
        const fx = e.bus({ gain: 0.22, echo: 0.3 });
        const chords = [[43, true], [46, false], [41, false], [38, false]]; // Gm Bb F D
        for (let b = 0; b < 16; b++) {
          const t = t0 + b * bar;
          const [root, minor] = chords[b % 4];
          const tones = triad(root, minor);
          if (b % 4 === 0) e.crash(t, drums.input, { vel: 0.25, decay: 1.2 });
          for (const i of [0, 3, 8, 11, 14]) {
            if (i === 14 && b % 2 === 0) continue;
            e.kick(t + i * s16, drums.input, { vel: i === 3 || i === 11 ? 0.8 : 1, f0: 200, f1: 52, sweep: 0.045, decay: 0.24, click: 0.7, drive: 2.2 });
            e.sidechain(t + i * s16, 0.75, 0.025, beat * 0.3);
          }
          for (const i of [4, 12]) {
            e.snare(t + i * s16, drums.input, { vel: 1, tone: 220, decay: 0.13, bright: 2900, body: 0.55 });
            e.clap(t + i * s16, drums.input, { vel: 0.4, f: 1600, decay: 0.08 });
          }
          for (const i of [6, 13]) e.snare(t + i * s16, drums.input, { vel: 0.26, tone: 240, decay: 0.05, bright: 3400, body: 0.2 });
          e.cymbal(t + 10 * s16, hats.input, { vel: 0.55, decay: 0.12, base: 420, tone: 6000 });
          for (let i = 0; i < 16; i++) if (i % 4 !== 0) e.hat(t + i * s16, hats.input, { vel: i % 2 ? 0.45 : 0.75, decay: 0.03 });
          // wobbling square bass: sixteenth filter pumping, octave jumps
          for (const [i, d, len] of [[0, 0, 3], [3, 12, 1], [5, 0, 2], [8, 0, 2], [10, 7, 1], [11, 12, 2], [14, 10, 2]]) {
            e.bass(t + i * s16, root - 12 + d, s16 * len * 0.92, bassB.input, { vel: 1, wave: 'square', cut: 330, env: 8, q: 11, decay: 0.07, drive: 3, sub: 0.75, glide: d ? -2 : 0 });
          }
          for (const i of [2, 7, 10]) {
            for (const n of tones) e.blip(t + i * s16, n + 24, stab.input, { vel: 0.5, dur: s16 * 0.55, steps: 4, wave: 'sawtooth' });
          }
          e.cut(t + 7 * s16 + s16 * 0.5, s16 * 0.5);
          if (b % 2 === 1) e.cut(t + 15 * s16, s16 * 0.9);
          if (b % 4 === 3) {
            for (let i = 0; i < 12; i++) e.kick(t + 12 * s16 + i * (s16 / 3), drums.input, { vel: 0.35 + i * 0.04, f0: 300 + i * 40, f1: 120 + i * 20, decay: 0.05, click: 0.2 });
            e.zap(t + 8 * s16, fx.input, { vel: 0.7, from: 4000, to: 300, dur: 0.18 });
          }
          if (b % 2 === 0) for (let i = 0; i < 3; i++) e.blip(t + (13 + i) * s16, 84 + i * 7, fx.input, { vel: 0.55, dur: 0.035, steps: 3 });
        }
      },
    },
  };

  /*
   * ───────── interaction effects ─────────
   * hover: very short. select: a touch longer, with an accent.
   */
  const SFX = {
    'flow-hover': (e, t, out) => {
      // glass tap: bright inharmonic partials, almost no knock
      e.metal(t, out, { f: 2350, vel: 0.55, decay: 0.16, ratios: [1, 2.32, 4.25, 6.63], bright: 0.35, knock: 0.08 });
    },
    'flow-select': (e, t, out) => {
      e.metal(t, out, { f: 1975, vel: 0.6, decay: 0.55, ratios: [1, 2.32, 4.25, 6.63], bright: 0.4, knock: 0.1 });
      e.metal(t + 0.07, out, { f: 2960, vel: 0.45, decay: 0.6, ratios: [1, 2.32, 4.25, 6.63], bright: 0.35, knock: 0.05 });
    },
    'dimension-hover': (e, t, out) => {
      // dry stone knock: low thump and a short band of grit
      e.tom(t, out, { f: 190, vel: 0.5, decay: 0.05, skin: 0.6 });
      e.metal(t, out, { f: 760, vel: 0.22, decay: 0.05, ratios: [1, 2.76, 5.4], bright: 0.4, knock: 0.5 });
    },
    'dimension-select': (e, t, out) => {
      // metal strike on stone: anvil partials with a dry knock underneath
      e.tom(t, out, { f: 120, vel: 0.55, decay: 0.12, skin: 0.7 });
      e.metal(t, out, { f: 510, vel: 0.62, decay: 0.42, ratios: [1, 2.76, 5.4, 8.93], bright: 0.45, knock: 0.45 });
    },
    'motion-hover': (e, t, out) => {
      // digital click with a softer echo a thirty-second later (the rhythmic accent)
      e.blip(t, 96, out, { vel: 0.5, dur: 0.012, steps: 3 });
      e.blip(t + 60 / 134 / 8, 103, out, { vel: 0.28, dur: 0.01, steps: 3 });
    },
    'motion-select': (e, t, out) => {
      const step = 60 / 134 / 6; // sixteenth-note triplets
      e.kick(t, out, { vel: 0.45, f0: 220, f1: 70, sweep: 0.03, decay: 0.08, click: 0.5 });
      [88, 95, 100].forEach((n, i) => e.blip(t + i * step, n, out, { vel: 0.5 - i * 0.06, dur: 0.035, steps: 4 }));
    },
  };

  function toB64(channels, from, to) {
    const n = to - from;
    const pcm = new Int16Array(n * channels.length);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < channels.length; c++) {
        const v = Math.max(-1, Math.min(1, channels[c][from + i]));
        pcm[i * channels.length + c] = v < 0 ? v * 0x8000 : v * 0x7fff;
      }
    }
    const bytes = new Uint8Array(pcm.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  window.trackIds = Object.keys(TRACKS);
  window.sfxIds = Object.keys(SFX);

  const TIMED = ['sidechain', 'kick', 'snare', 'clap', 'hat', 'shaker', 'tom', 'metal', 'cymbal', 'crash', 'bass', 'reese', 'pluck', 'pad', 'strings', 'braam', 'blip', 'zap', 'cut'];

  /**
   * Renders one track. Each bar is rendered in its own small offline context (linear mix, with
   * `tail` seconds of reverb and echo after it) and added into the cycle at its position, wrapping
   * past the end back to the start: the cycle is then exactly periodic. The master stage
   * (compression, saturation, digital cuts) runs once over three copies of the cycle and only the
   * middle one is kept, with `pad` seconds of context on each side.
   */
  window.renderTrack = async (id, pad = 0.25, tail = 4.5) => {
    const spec = TRACKS[id];
    const barLen = (60 / spec.bpm) * 4;
    const cycle = barLen * spec.bars;
    const N = Math.round(cycle * SR);
    const acc = [new Float32Array(N), new Float32Array(N)];
    const cuts = [];
    for (let bar = 0; bar < spec.bars; bar++) {
      const lo = bar * barLen;
      const hi = lo + barLen;
      const pre = 0.004;
      const ctx = new OfflineAudioContext(2, Math.ceil((barLen + tail + pre) * SR), SR);
      const e = engine(ctx, { bpm: spec.bpm, seed: spec.seed + bar * 101, verbTime: spec.verbTime, linear: true });
      const view = { ...e };
      for (const name of TIMED) {
        const fn = e[name];
        view[name] = (t, ...args) => {
          if (name === 'cut') {
            if (t >= lo - 1e-6 && t < hi - 1e-6) cuts.push([t, args[0]]);
            return;
          }
          if (t < lo - 1e-6 || t >= hi - 1e-6) return;
          return fn(t - lo + pre, ...args);
        };
      }
      spec.play(view, 0);
      const buf = await ctx.startRendering();
      const start = Math.round((lo - pre) * SR);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        const out = acc[c];
        for (let i = 0; i < d.length; i++) {
          let j = (start + i) % N;
          if (j < 0) j += N;
          out[j] += d[i];
        }
      }
    }

    // master stage over three copies
    const total = N * 3;
    const ctx = new OfflineAudioContext(2, total, SR);
    const src = ctx.createBuffer(2, total, SR);
    for (let c = 0; c < 2; c++) {
      const d = src.getChannelData(c);
      for (let k = 0; k < 3; k++) d.set(acc[c], k * N);
    }
    const e = engine(ctx, { bpm: spec.bpm, seed: spec.seed, verbTime: 0.1, master: spec.master });
    const player = ctx.createBufferSource();
    player.buffer = src;
    // feed straight into the master chain (the engine's `mix` input sits before the compressor)
    player.connect(e.master.comp);
    player.start(0);
    for (let k = 0; k < 3; k++) for (const [t, len] of cuts) e.cut(k * cycle + t, len);
    const buf = await ctx.startRendering();
    const ch = [buf.getChannelData(0), buf.getChannelData(1)];
    const a = N - Math.round(pad * SR);
    const b = 2 * N + Math.round(pad * SR);
    let peak = 0;
    for (const d of ch) for (let i = a; i < b; i++) peak = Math.max(peak, Math.abs(d[i]));
    return { id, bpm: spec.bpm, bars: spec.bars, sampleRate: SR, cycleSamples: N, padSamples: Math.round(pad * SR), peak, data: toB64(ch, a, b) };
  };

  window.renderSfx = async (id) => {
    const len = Math.ceil(1.2 * SR);
    const ctx = new OfflineAudioContext(1, len, SR);
    const e = engine(ctx, { bpm: 134, seed: 99, verbTime: 0.6, master: { threshold: -6, ratio: 2, drive: 1.1, gain: 1 } });
    const out = e.bus({ gain: 1, reverb: id.startsWith('flow') ? 0.22 : id.startsWith('dimension') ? 0.08 : 0.03 });
    SFX[id](e, 0.002, out.input);
    const buf = await ctx.startRendering();
    const d = buf.getChannelData(0);
    let peak = 0;
    let end = 0;
    for (let i = 0; i < d.length; i++) {
      const v = Math.abs(d[i]);
      if (v > peak) peak = v;
      if (v > 0.0015) end = i;
    }
    const stop = Math.min(d.length, end + Math.round(0.01 * SR));
    const gain = peak > 0 ? 0.7 / peak : 1; // normalise to about -3 dBFS
    for (let i = 0; i < stop; i++) d[i] *= gain;
    const fade = Math.round(0.008 * SR);
    for (let i = 0; i < fade; i++) d[stop - 1 - i] *= i / fade;
    return { id, sampleRate: SR, samples: stop, data: toB64([d], 0, stop) };
  };
})();
