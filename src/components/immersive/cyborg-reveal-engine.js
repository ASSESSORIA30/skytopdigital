/** Original layered portrait reveal, powered by a compact CPU velocity field. */
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeField(nx, ny) {
  const count = nx * ny;
  let u = new Float32Array(count), v = new Float32Array(count);
  let nextU = new Float32Array(count), nextV = new Float32Array(count);
  let dye = new Float32Array(count), nextDye = new Float32Array(count);
  let pressure = new Float32Array(count), nextPressure = new Float32Array(count);
  const divergence = new Float32Array(count), curl = new Float32Array(count);
  function sample(array, x, y) {
    x = clamp(x, 0.5, nx - 1.5); y = clamp(y, 0.5, ny - 1.5);
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const at = iy * nx + ix;
    return (array[at] * (1 - fx) + array[at + 1] * fx) * (1 - fy)
      + (array[at + nx] * (1 - fx) + array[at + nx + 1] * fx) * fy;
  }
  function splat(x, y, dx, dy, intensity) {
    const cx = x * (nx - 1), cy = y * (ny - 1);
    const radius = nx * (0.057 + intensity * 0.032);
    const extent = Math.ceil(radius * 1.8), invRadius = 1 / (radius * radius);
    const vx = clamp(dx * nx, -210, 210), vy = clamp(dy * ny, -210, 210);
    const force = 0.42 + intensity * 0.50;
    const spin = (vx * 0.03 - vy * 0.03) + 1.8;
    for (let j = Math.max(1, Math.floor(cy - extent)); j < Math.min(ny - 1, cy + extent); j++) {
      for (let i = Math.max(1, Math.floor(cx - extent)); i < Math.min(nx - 1, cx + extent); i++) {
        const rx = i - cx, ry = j - cy;
        const gaussian = Math.exp(-(rx * rx + ry * ry) * invRadius * 1.55);
        const at = j * nx + i;
        u[at] += (vx * force - ry * spin * 0.25) * gaussian;
        v[at] += (vy * force + rx * spin * 0.25) * gaussian;
        dye[at] = Math.max(dye[at], gaussian);
      }
    }
  }
  function step(dt) {
    const velocityDecay = Math.exp(-2.45 * dt);
    const dyeDecay = Math.exp(-1.75 * dt);
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const at = y * nx + x, backX = x - u[at] * dt, backY = y - v[at] * dt;
        nextU[at] = sample(u, backX, backY) * velocityDecay;
        nextV[at] = sample(v, backX, backY) * velocityDecay;
      }
    }
    [u, nextU] = [nextU, u]; [v, nextV] = [nextV, v];
    // Vorticity confinement keeps the small transported eddies visible.
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const at = y * nx + x;
      curl[at] = (v[at + 1] - v[at - 1] - u[at + nx] + u[at - nx]) * 0.5;
    }
    for (let y = 2; y < ny - 2; y++) for (let x = 2; x < nx - 2; x++) {
      const at = y * nx + x;
      const gx = Math.abs(curl[at + 1]) - Math.abs(curl[at - 1]);
      const gy = Math.abs(curl[at + nx]) - Math.abs(curl[at - nx]);
      const scale = 2.8 * curl[at] * dt / (Math.hypot(gx, gy) + 0.0001);
      u[at] += gy * scale; v[at] -= gx * scale;
    }
    pressure.fill(0); nextPressure.fill(0);
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const at = y * nx + x;
      divergence[at] = -(u[at + 1] - u[at - 1] + v[at + nx] - v[at - nx]) * 0.5;
    }
    for (let pass = 0; pass < 4; pass++) {
      for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
        const at = y * nx + x;
        nextPressure[at] = (divergence[at] + pressure[at - 1] + pressure[at + 1] + pressure[at - nx] + pressure[at + nx]) * 0.25;
      }
      [pressure, nextPressure] = [nextPressure, pressure];
    }
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const at = y * nx + x;
      u[at] = clamp(u[at] - (pressure[at + 1] - pressure[at - 1]) * 0.5, -250, 250);
      v[at] = clamp(v[at] - (pressure[at + nx] - pressure[at - nx]) * 0.5, -250, 250);
      nextDye[at] = Math.max(0, sample(dye, x - u[at] * dt, y - v[at] * dt) * dyeDecay - dt * 0.015);
    }
    [dye, nextDye] = [nextDye, dye];
  }
  function mask(pixels, fullProgress = 0, center = 0.58) {
    let coverage = 0;
    for (let n = 0; n < count; n++) {
      const speed = Math.hypot(u[n], v[n]) / (Math.max(nx, ny) * 0.45);
      // A sharp velocity threshold, rather than a soft spotlight around the pointer.
      const x = (n % nx) / (nx - 1), y = Math.floor(n / nx) / (ny - 1);
      const front = fullProgress * 1.28 - 0.14 + 0.12 * (1 - Math.pow((x - center) * 1.7, 2));
      const sweep = fullProgress >= 1 ? 1 : fullProgress <= 0 ? 0 : 1 - smooth(front - 0.007, front + 0.007, y);
      const alpha = Math.max(sweep, smooth(0.055, 0.105, speed) * smooth(0.015, 0.11, dye[n]));
      const at = n * 4;
      pixels[at] = pixels[at + 1] = pixels[at + 2] = 255;
      pixels[at + 3] = Math.round(alpha * 255);
      coverage += alpha;
    }
    return coverage / count;
  }
  function clear() {
    for (const array of [u, v, nextU, nextV, dye, nextDye, pressure, nextPressure, divergence, curl]) array.fill(0);
  }
  return { nx, ny, splat, step, mask, clear };
}

function createRevealHero(canvas, options = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('A canvas element is required.');
  const context = canvas.getContext('2d', { alpha: true });
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = options.reducedMotion ?? motionQuery.matches;
  const manualOnly = options.manualOnly === true;
  let firstReveal = false;
  let paused = false, auto = !manualOnly && options.auto !== false, locked = false, showAll = false;
  let fullProgress = 0, fullOrigin = 0, fullElapsed = 0, fullDuration = 1.5, fullMoving = false;
  let intensity = clamp(Number.isFinite(options.intensity) ? options.intensity : 0.7, 0, 1);
  let ready = false, loading = true, destroyed = false, visible = true;
  let error = null, raf = 0, lastFrame = 0, elapsed = 0;
  let lastInput = performance.now(), autoElapsed = 0, autoPoint = null;
  let pointer = { x: 0.5, y: 0.45 }, easedPointer = { x: 0.5, y: 0.45 };
  let lastPointer = null, pointerQueue = [], activeTouch = null;
  let width = 1, height = 1, dpr = 1, field = null, coverage = 0;
  let portrait = null, helmet = null, wireframe = null;
  let generation = 0;
  let frameAverage = 16.7, frameSamples = 0, resolutionScale = 1;
  const listeners = [], pendingImages = new Set();
  const originalTouchAction = canvas.style.touchAction;
  const maxDpr = clamp(Number(options.maxDpr) || 1.5, 0.75, 2);
  const maskCanvas = document.createElement('canvas'), maskContext = maskCanvas.getContext('2d');
  const helmetCanvas = document.createElement('canvas'), helmetContext = helmetCanvas.getContext('2d');
  const backgroundCanvas = document.createElement('canvas'), backgroundContext = backgroundCanvas.getContext('2d');
  let maskPixels = null;

  function state() {
    return { renderer: context && ready ? 'canvas2d' : 'fallback', ready, loading,
      locked, paused, auto, revealAll: showAll, reducedMotion, intensity, error,
      coverage: Math.round(coverage * 1000) / 1000, fullProgress };
  }
  function emit() {
    if (destroyed) return;
    canvas.dataset.ready = String(ready);
    canvas.dataset.renderer = state().renderer;
    canvas.dataset.error = error || '';
    if (typeof options.onState === 'function') {
      try { options.onState(state()); } catch { /* Observers cannot interrupt rendering. */ }
    }
  }
  function listen(target, event, callback, settings) {
    target.addEventListener(event, callback, settings);
    listeners.push(() => target.removeEventListener(event, callback, settings));
  }
  function canAnimate() {
    return ready && !destroyed && !paused && !reducedMotion && visible && !document.hidden;
  }
  function start() {
    if (canAnimate() && !raf) { lastFrame = 0; raf = requestAnimationFrame(frame); }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; lastFrame = 0;
  }
  function reconcile() { if (canAnimate()) start(); else stop(); }
  function fail(problem) {
    ready = false; loading = false;
    error = problem instanceof Error ? problem.message : String(problem);
    stop(); emit();
  }
  function makeCanvas(w, h) {
    const output = document.createElement('canvas'); output.width = w; output.height = h; return output;
  }
  function readImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image(); pendingImages.add(image); image.crossOrigin = 'anonymous';
      image.onload = () => { pendingImages.delete(image); resolve(image); };
      image.onerror = () => { pendingImages.delete(image); reject(new Error('No s’ha pogut carregar la imatge del hero.')); };
      image.src = source;
    });
  }
  function extract(image, x, w, h) {
    const scale = Math.min(1, 1600 / Math.max(w, h));
    const output = makeCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    const ctx = output.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D no està disponible.');
    ctx.drawImage(image, x, 0, w, h, 0, 0, output.width, output.height);
    return output;
  }
  function makeWireframe(source) {
    const scale = Math.min(1, 500 / source.height);
    const result = makeCanvas(Math.max(1, Math.round(source.width * scale)), Math.max(1, Math.round(source.height * scale)));
    const ctx = result.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, result.width, result.height);
    const original = ctx.getImageData(0, 0, result.width, result.height);
    const output = ctx.createImageData(result.width, result.height);
    const luminance = new Float32Array(result.width * result.height);
    for (let n = 0; n < luminance.length; n++) {
      const at = n * 4;
      luminance[n] = (original.data[at] * 0.21 + original.data[at + 1] * 0.72 + original.data[at + 2] * 0.07) * original.data[at + 3] / 255;
    }
    const w = result.width;
    for (let y = 1; y < result.height - 1; y++) for (let x = 1; x < w - 1; x++) {
      const n = y * w + x, at = n * 4;
      const gx = luminance[n + 1] - luminance[n - 1], gy = luminance[n + w] - luminance[n - w];
      const alphaEdge = Math.abs(original.data[(n + 1) * 4 + 3] - original.data[(n - 1) * 4 + 3])
        + Math.abs(original.data[(n + w) * 4 + 3] - original.data[(n - w) * 4 + 3]);
      output.data[at] = 157; output.data[at + 1] = 239; output.data[at + 2] = 45;
      output.data[at + 3] = clamp((Math.hypot(gx, gy) * 1.25 + alphaEdge * 0.45) - 12, 0, 140);
    }
    ctx.putImageData(output, 0, 0); return result;
  }
  function subjectBox() {
    const aspect = width / height;
    const center = aspect > 1.05 ? (manualOnly ? 0.65 : 0.63) : 0.5;
    const naturalAspect = portrait ? portrait.width / portrait.height : 0.75;
    const h = Math.min(height * (aspect > 1.05 ? (manualOnly ? 1.02 : 0.89) : (manualOnly ? 0.94 : 0.66)), width * (aspect > 1.05 ? 0.70 : 1.18) / naturalAspect);
    return { x: width * center - h * naturalAspect / 2, y: height - h, w: h * naturalAspect, h };
  }
  function paintSubject(target, source) {
    if (!source) return;
    const box = subjectBox();
    const horizontal = reducedMotion ? 0 : (easedPointer.x - 0.5);
    const vertical = reducedMotion ? 0 : (easedPointer.y - 0.45);
    target.save();
    target.translate(box.x + box.w / 2 + horizontal * width * 0.025, box.y + box.h / 2 + vertical * height * 0.008);
    target.transform(1 - Math.abs(horizontal) * 0.012, horizontal * 0.012, -horizontal * 0.018, 1, 0, 0);
    target.rotate(horizontal * 0.019);
    target.drawImage(source, -box.w / 2, -box.h / 2, box.w, box.h);
    target.restore();
  }
  function render() {
    if (destroyed || !ready || !context || !field || !portrait || !helmet) return;
    coverage = field.mask(maskPixels.data, fullProgress, width / height > 1.05 ? 0.63 : 0.5);
    maskContext.putImageData(maskPixels, 0, 0);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    // Contours and their grey counterpart share the exact same reveal mask.
    backgroundContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    backgroundContext.clearRect(0, 0, width, height);
    if (manualOnly) {
      // The entire digital world (not just the portrait) uses the same fluid mask.
      const gradient = backgroundContext.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#566d17d9');
      gradient.addColorStop(0.52, '#163d21df');
      gradient.addColorStop(1, '#5b7d1adc');
      backgroundContext.fillStyle = gradient;
      backgroundContext.fillRect(0, 0, width, height);
      const grid = Math.max(26, Math.min(64, width / 24));
      backgroundContext.strokeStyle = '#c9ff5b50';
      backgroundContext.lineWidth = 0.75;
      backgroundContext.beginPath();
      for (let x = 0; x <= width; x += grid) { backgroundContext.moveTo(x, 0); backgroundContext.lineTo(x, height); }
      for (let y = 0; y <= height; y += grid) { backgroundContext.moveTo(0, y); backgroundContext.lineTo(width, y); }
      backgroundContext.stroke();
      backgroundContext.strokeStyle = '#d7ff70b8';
      backgroundContext.lineWidth = 1.25;
      for (let i = 0; i < 16; i++) {
        const x = width * i / 15, offset = (i % 5 + 2) * grid;
        backgroundContext.beginPath();
        backgroundContext.moveTo(x, 0);
        backgroundContext.lineTo(x, offset);
        backgroundContext.lineTo(x + grid * 1.6, offset + grid * 1.6);
        backgroundContext.lineTo(x + grid * 1.6, height);
        backgroundContext.stroke();
      }
    } else {
      backgroundContext.fillStyle = 'rgba(97, 234, 93, 0.15)';
      backgroundContext.fillRect(0, 0, width, height);
    }
    backgroundContext.globalCompositeOperation = 'destination-in';
    backgroundContext.drawImage(maskCanvas, 0, 0, width, height);
    backgroundContext.globalCompositeOperation = 'source-over';
    context.drawImage(backgroundCanvas, 0, 0, width, height);
    if (!manualOnly) {
    context.lineWidth = 0.7;
    context.strokeStyle = 'rgba(122, 240, 104, 0.10)';
    for (let line = 0; line < 16; line++) {
      const base = width * (-0.12 + line * 0.085);
      context.beginPath();
      for (let y = -20; y <= height + 20; y += 14) {
        const normal = y / height;
        const x = base + Math.sin(normal * 4.7 + line * 0.23 + elapsed * 0.10) * width * 0.034
          + Math.sin(normal * 2.8 - line * 0.11) * width * 0.022;
        if (y === -20) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.stroke();
    }
    }
    // Replace both image states, including their alpha, so no hair or skin leaks
    // beyond the helmet silhouette when that area has been revealed.
    helmetContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    helmetContext.clearRect(0, 0, width, height);
    paintSubject(helmetContext, portrait);
    helmetContext.globalCompositeOperation = 'destination-out';
    helmetContext.drawImage(maskCanvas, 0, 0, width, height);
    helmetContext.globalCompositeOperation = 'source-over';
    context.drawImage(helmetCanvas, 0, 0, width, height);
    if (!manualOnly && fullProgress < 1 && wireframe) {
      context.save(); context.globalAlpha = 0.21 * (1 - fullProgress); paintSubject(context, wireframe); context.restore();
    }
    helmetContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    helmetContext.clearRect(0, 0, width, height);
    paintSubject(helmetContext, helmet);
    helmetContext.globalCompositeOperation = 'destination-in';
    helmetContext.drawImage(maskCanvas, 0, 0, width, height);
    helmetContext.globalCompositeOperation = 'source-over';
    context.drawImage(helmetCanvas, 0, 0, width, height);
    canvas.dataset.coverage = coverage.toFixed(5);
    if (manualOnly && !firstReveal && coverage >= 0.002 && !showAll) {
      firstReveal = true;
      try { options.onFirstReveal?.(); } catch { /* Rendering remains independent of the UI. */ }
    }
  }
  function resize() {
    if (destroyed || !maskContext) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(1400000 / (width * height))) * resolutionScale;
    for (const layer of [canvas, helmetCanvas, backgroundCanvas]) {
      layer.width = Math.max(1, Math.round(width * dpr)); layer.height = Math.max(1, Math.round(height * dpr));
    }
    const longer = Math.max(width, height);
    const nx = Math.max(40, Math.round(width / longer * 116));
    const ny = Math.max(40, Math.round(height / longer * 116));
    if (!field || field.nx !== nx || field.ny !== ny) {
      field = makeField(nx, ny); maskCanvas.width = nx; maskCanvas.height = ny;
      maskPixels = maskContext.createImageData(nx, ny);
    }
    render();
  }
  function addMotion(point, previous, dt, strength = 1) {
    if (!field) return;
    const dx = (point.x - previous.x) / Math.max(dt, 0.016);
    const dy = (point.y - previous.y) / Math.max(dt, 0.016);
    const distance = Math.hypot((point.x - previous.x) * field.nx, (point.y - previous.y) * field.ny);
    const count = Math.min(5, Math.max(1, Math.ceil(distance / 3)));
    for (let n = 1; n <= count; n++) {
      const t = n / count;
      field.splat(previous.x + (point.x - previous.x) * t, previous.y + (point.y - previous.y) * t,
        dx * strength / Math.sqrt(count), dy * strength / Math.sqrt(count), intensity);
    }
  }
  function idleSweep(dt) {
    if (!auto || showAll || performance.now() - lastInput < 2500) { autoElapsed = 0; autoPoint = null; return; }
    autoElapsed = (autoElapsed + dt) % 9.5;
    let t = null;
    if (autoElapsed < 2.5) t = autoElapsed / 2.5;
    else if (autoElapsed >= 4 && autoElapsed < 6.5) t = 1 - (autoElapsed - 4) / 2.5;
    if (t === null) { autoPoint = null; return; }
    const box = subjectBox();
    const point = {
      x: (box.x + box.w * (0.50 + Math.sin(t * Math.PI * 2 - 0.65) * 0.22)) / width,
      y: (box.y + box.h * (0.16 + t * 0.47)) / height,
    };
    if (autoPoint) addMotion(point, autoPoint, dt, 1.65);
    autoPoint = point;
  }
  function frame(timestamp) {
    raf = 0;
    if (!canAnimate()) return;
    const frameTime = lastFrame ? timestamp - lastFrame : 16.7;
    const dt = clamp(frameTime / 1000, 0.001, 0.035);
    lastFrame = timestamp; elapsed += dt;
    if (fullMoving) {
      fullElapsed += dt;
      const t = clamp(fullElapsed / fullDuration, 0, 1);
      const eased = t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
      fullProgress = fullOrigin + ((showAll ? 1 : 0) - fullOrigin) * eased;
      if (t >= 1) fullMoving = false;
    }
    frameAverage = frameAverage * 0.96 + Math.min(frameTime, 100) * 0.04;
    if (++frameSamples > 150 && frameAverage > 37 && resolutionScale > 0.75) {
      resolutionScale = 0.75; resize();
    }
    const damping = 1 - Math.exp(-dt * 5);
    easedPointer.x += (pointer.x - easedPointer.x) * damping;
    easedPointer.y += (pointer.y - easedPointer.y) * damping;
    if (!showAll) {
      for (const item of pointerQueue) addMotion(item.point, item.previous, item.dt);
      idleSweep(dt);
    }
    pointerQueue = [];
    field.step(dt);
    try { render(); } catch (problem) { fail(problem); return; }
    if (manualOnly && !fullMoving && !pointerQueue.length && !showAll &&
        performance.now() - lastInput > 1200 && coverage < 0.0002) {
      field.clear();
      pointer = easedPointer = { x: 0.5, y: 0.45 };
      render();
      lastFrame = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  function pointerEvent(event) {
    const touch = event.pointerType === 'touch';
    if (destroyed || paused || reducedMotion || (touch && !locked && !manualOnly)) return;
    if (manualOnly && !touch && event.type === 'pointerdown') return;
    if (touch && locked && event.cancelable) event.preventDefault();
    if (touch && event.type === 'pointerdown') {
      activeTouch = event.pointerId;
      if (locked) try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer may have ended already. */ }
    }
    if (touch && activeTouch !== event.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    const point = { x: clamp((event.clientX - rect.left) / rect.width, 0, 1), y: clamp((event.clientY - rect.top) / rect.height, 0, 1) };
    const now = performance.now();
    const previous = lastPointer && now - lastPointer.time < 180 ? lastPointer : { ...point, x: point.x - 0.004, y: point.y + 0.003, time: now - 16.7 };
    pointer = point;
    if (!showAll) {
      pointerQueue.push({ point, previous, dt: Math.max(0.012, (now - previous.time) / 1000) });
      if (pointerQueue.length > 10) pointerQueue.shift();
    }
    lastPointer = { ...point, time: now };
    lastInput = now; autoElapsed = 0; autoPoint = null;
    start();
  }
  function pointerEnd(event) {
    if (event.pointerId === activeTouch) activeTouch = null;
    lastPointer = null;
  }
  function releaseTouch() {
    if (activeTouch !== null) {
      try { if (canvas.hasPointerCapture(activeTouch)) canvas.releasePointerCapture(activeTouch); } catch { /* Already released. */ }
    }
    activeTouch = null;
    canvas.style.touchAction = locked && !reducedMotion && !paused ? 'none' : 'pan-y';
  }

  if (!context || !maskContext || !helmetContext || !backgroundContext) {
    error = 'Canvas 2D no està disponible en aquest navegador.'; loading = false; emit();
  }
  listen(canvas, 'pointerdown', pointerEvent, { passive: false });
  listen(canvas, 'pointermove', pointerEvent, { passive: false });
  listen(canvas, 'pointerup', pointerEnd);
  listen(canvas, 'pointercancel', pointerEnd);
  listen(canvas, 'pointerleave', event => { if (event.pointerType !== 'touch') lastPointer = null; });
  listen(document, 'visibilitychange', () => { lastInput = performance.now(); reconcile(); });
  const motionChanged = event => {
    if (options.reducedMotion !== undefined || destroyed) return;
    reducedMotion = event.matches;
    if (reducedMotion) {
      locked = false;
      pointerQueue = []; pointer = easedPointer = { x: 0.5, y: 0.45 };
      fullProgress = showAll ? 1 : 0; fullMoving = false; field?.clear();
    }
    releaseTouch(); reconcile(); render(); emit();
  };
  if (motionQuery.addEventListener) listen(motionQuery, 'change', motionChanged);
  else { motionQuery.addListener(motionChanged); listeners.push(() => motionQuery.removeListener(motionChanged)); }
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (resizeObserver) resizeObserver.observe(canvas); else listen(window, 'resize', resize, { passive: true });
  const intersectionObserver = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
    visible = entries[0]?.isIntersecting ?? true; reconcile();
  }, { rootMargin: '40px' }) : null;
  if (intersectionObserver) intersectionObserver.observe(canvas);
  releaseTouch();
  if (context && maskContext && helmetContext && backgroundContext) {
    const loadGeneration = ++generation;
    const loadingTask = options.portraitSrc && options.helmetSrc
      ? Promise.all([readImage(options.portraitSrc), readImage(options.helmetSrc)]).then(images => [
          extract(images[0], 0, images[0].naturalWidth, images[0].naturalHeight),
          extract(images[1], 0, images[1].naturalWidth, images[1].naturalHeight),
        ])
      : options.atlasSrc
        ? readImage(options.atlasSrc).then(image => {
            const half = image.naturalWidth / 2;
            return [extract(image, 0, half, image.naturalHeight), extract(image, half, half, image.naturalHeight)];
          })
        : Promise.reject(new Error('Cal indicar atlasSrc o les dues imatges portraitSrc i helmetSrc.'));
    loadingTask.then(images => {
      if (destroyed || loadGeneration !== generation) return;
      [portrait, helmet] = images;
      if (!manualOnly) try { wireframe = makeWireframe(helmet); } catch { wireframe = null; }
      ready = true; loading = false;
      resize(); render(); emit(); start();
    }).catch(problem => { if (!destroyed && loadGeneration === generation) fail(problem); });
  }
  emit();

  return {
    setLocked(value) {
      if (destroyed) return;
      locked = Boolean(value) && !paused && !reducedMotion && !showAll; releaseTouch(); emit();
    },
    setPaused(value) {
      if (destroyed) return;
      paused = Boolean(value); if (paused) locked = false;
      pointerQueue = []; lastPointer = null; lastInput = performance.now();
      releaseTouch(); reconcile(); emit();
    },
    setAuto(value) {
      if (destroyed) return;
      auto = !manualOnly && Boolean(value); autoElapsed = 0; autoPoint = null; lastInput = performance.now(); emit();
    },
    revealAll(value) {
      if (destroyed) return;
      const next = Boolean(value);
      if (next === showAll && !fullMoving) return;
      showAll = next; pointerQueue = []; autoPoint = null; lastInput = performance.now();
      field?.clear();
      fullOrigin = fullProgress; fullElapsed = 0; fullDuration = showAll ? 1.5 : 1;
      fullMoving = !reducedMotion && !paused;
      if (!fullMoving) fullProgress = showAll ? 1 : 0;
      render(); emit(); start();
    },
    setIntensity(value) {
      if (destroyed || !Number.isFinite(value)) return;
      intensity = clamp(value, 0, 1); emit();
    },
    getState: state,
    destroy() {
      if (destroyed) return;
      destroyed = true; generation++; stop();
      releaseTouch(); canvas.style.touchAction = originalTouchAction;
      listeners.forEach(remove => remove()); resizeObserver?.disconnect(); intersectionObserver?.disconnect();
      pendingImages.forEach(image => { image.onload = null; image.onerror = null; image.src = ''; }); pendingImages.clear();
      portrait = helmet = wireframe = field = null; pointerQueue = [];
      for (const layer of [maskCanvas, helmetCanvas, backgroundCanvas]) { layer.width = 1; layer.height = 1; }
      ready = false; canvas.dataset.ready = 'false'; canvas.dataset.renderer = 'fallback'; canvas.dataset.error = '';
    },
  };
}

export { createRevealHero };
