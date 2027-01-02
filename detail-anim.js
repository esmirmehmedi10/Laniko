// Scroll-linked film of the product page. The pictures are rendered from the 3D model (tools/render_film.js) as one flowing shot: the bottle
// turns a little while the camera comes down onto the cap, the cap lifts off and floats past the lens, the button is pressed, the perfume sprays.
// The whole film plays within the first ANIM_PX pixels of scrolling, so it is short, and the page then simply continues.
// How far the page is scrolled picks the picture; how fast it is scrolled sets how forceful the spray is.
// The mist is live (mist.js) on a second canvas, from the nozzle position and direction stored per picture.
//
// Speed: the frames are kept as compressed files and only a window around the current frame (plus a few key frames)
// is decoded into ImageBitmaps, off the main thread, so scrolling never waits for a decode and memory stays small.
// Smoothness: the film has about 0.6 frames per pixel of scrolling, a single picture is drawn each refresh (no cross-fading: blending two
// frames that are a few pixels apart shows a ghost), the window of decoded frames is steered by where the page is heading, the picture
// never steps back and forth between frames, and a fling cannot skip frames faster than they can be decoded and drawn.

import { createMist } from "/mist.js?v=10";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export async function createScrollAnimation({ stage, canvas, mist, poster, scroller, base, reduce, tint, hooks = {} }) {
  let meta = null;
  try {
    const r = await fetch(base + "/meta.json?r=5");
    if (r.ok) meta = await r.json();
  } catch { /* no frames: the page still shows the plain picture */ }
  if (!meta || meta.v !== 3) return null;

  const N = meta.frames;
  const NZ = meta.nz;                       // per frame: nozzle x, y (0..1), spray direction (camera space), zoom
  const FW = 750, FH = 1000;                // logical size of one frame (the pictures are 900 x 1200)
  let disposed = false;

  // ---- loading: compressed files first (key frames first), decoded on demand
  const blobs = new Array(N).fill(null);
  const bmps = new Array(N).fill(null);
  const pending = new Set();
  const useBitmap = typeof createImageBitmap === "function";
  const KEY = 48;                           // every 48th frame stays decoded
  const url = (i) => `${base}/${String(i).padStart(2, "0")}.webp?r=${meta.r || 0}`;       // the files never change under the same ?r=, so the browser keeps them for good
  let cur = 0, dirn = 1;
  let loadedFirst = false;

  const decode = (i) => {
    if (bmps[i] || pending.has(i) || !blobs[i]) return;
    pending.add(i);
    const done = (bm) => {
      pending.delete(i);
      if (disposed || !keep(i)) { if (bm && bm.close) bm.close(); return; }
      bmps[i] = bm; kick();
    };
    if (useBitmap) createImageBitmap(blobs[i]).then(done, () => pending.delete(i));
    else {
      const im = new Image(); const u = URL.createObjectURL(blobs[i]);
      im.onload = () => { URL.revokeObjectURL(u); done(im); }; im.onerror = () => pending.delete(i); im.src = u;
    }
  };
  let winA = 3, winB = 14;                  // decoded window around the current frame: behind / ahead (in frames, already turned to the direction of travel)
  let near = 0;                             // while the exact picture is still loading: the closest one that is already here
  const keep = (i) => i === near || i % KEY === 0 || i === N - 1 || (i >= cur - winA && i <= cur + winB) || !useBitmap;
  const manage = () => {
    // decode what is about to be needed, nearest first, further ahead the farther the page still has to travel; release what is far away
    const lead = clamp(Math.ceil(Math.abs(target - shown)) + 6, 10, 24), back = 3;
    winA = dirn >= 0 ? back : lead; winB = dirn >= 0 ? lead : back;
    near = cur; for (let d = 0; d < N && !blobs[near]; d++) near = blobs[cur - d] ? cur - d : blobs[cur + d] ? cur + d : cur;
    decode(near);
    const s = dirn >= 0 ? 1 : -1;
    for (let d = 0; d <= lead; d++) {
      const f = cur + s * d; if (f >= 0 && f < N) decode(f);
      if (d <= back) { const g = cur - s * d; if (g >= 0 && g < N) decode(g); }
    }
    if (useBitmap) for (let i = 0; i < N; i++) if (bmps[i] && bmps[i] !== lastA && !keep(i)) { bmps[i].close && bmps[i].close(); bmps[i] = null; }
  };
  const decodeNear = (i) => { for (let d = 0; d <= 13; d++) for (const j of [i - d, i + d]) if (blobs[j]) { near = j; decode(j); return; } };
  const fetchFrame = async (i) => {
    if (blobs[i] || disposed) return;
    busy++;
    try { const r = await fetch(url(i)); if (r.ok) blobs[i] = await r.blob(); } catch { /* skip */ }
    busy--;
    if (blobs[i]) { if (Math.abs(i - cur) < 24 || i % KEY === 0) decode(i); else if (Math.abs(i - cur) < Math.abs(near - cur)) manage(); if (!loadedFirst && i === 0) { loadedFirst = true; if (poster) poster.style.opacity = "0"; } kick(); }
  };
  // load order: the first picture, then the whole film in big steps (every 12th picture, so it can play from start to end within a moment),
  // then always the missing picture nearest to where the visitor is (ahead first)
  let busy = 0;
  const want = new Set();
  for (let i = 0; i < N; i++) want.add(i);
  const nextToLoad = () => {
    for (const i of want) if (blobs[i]) want.delete(i);
    if (!want.size) return -1;
    if (want.has(0)) return 0;
    let best = -1, bd = 1e9;
    for (const i of want) {
      const d = (i - cur) * (i >= cur ? 1 : 2.5) + (i % 12 === 0 || i === N - 1 ? -1000 : 0);       // ahead is cheaper than behind; the big steps first
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  (async () => {
    await fetchFrame(0);
    const worker = async () => { for (;;) { if (disposed) return; const i = nextToLoad(); if (i < 0) return; want.delete(i); await fetchFrame(i); } };
    await Promise.all(Array.from({ length: 10 }, worker));
  })();

  // the picture for frame i; if it is not decoded yet, the closest decoded one on the side the page comes from (so the picture
  // only ever moves on, and never jumps back and forth between two frames while the rest is still decoding)
  const nearest = (i) => {
    const s = dirn >= 0 ? 1 : -1;
    for (let d = 0; d < N; d++) {
      if (bmps[i - s * d]) return bmps[i - s * d];
      if (bmps[i + s * d]) return bmps[i + s * d];
    }
    return null;
  };

  // ---- scroll position -> frame
  const ANIM_PX = 500;                                              // the film plays in this many pixels of scrolling (about one thumb swipe and a half)
  const [SPRAY_A, SPRAY_B] = meta.spray;                            // the button is down between these points of the film (0..1)

  // ---- drawing
  const ctx = canvas.getContext("2d");
  const fog = reduce ? null : createMist(mist, tint);
  let cw = 1, ch = 1, dpr = 1, sc = 1, dx = 0, dy = 0, k = 1, scA = 1, scB = 1;
  let range = 1, animLen = 1, quality = 0, place = () => {};                          // quality drops by itself when the device cannot keep up
  const layout = () => {
    cw = stage.clientWidth || 1; ch = stage.clientHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, 3);                // the picture always keeps the screen's full resolution: lowering it made the bottle blurry
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    if (fog) fog.resize(cw, ch, quality ? 1 : dpr);                 // the mist is soft anyway: a smaller canvas is much cheaper
    // the whole bottle must be in view from the start: it sits high in the stage, clear of the "scroll to discover" hint at the bottom
    const TOP = 16, HINT = 86;                         // free space above the bottle / kept free below it for the hint (px)
    const BT = 0.262, BB = 0.785;                      // the bottle's top (cap) and bottom as a fraction of the frame height
    scB = Math.max(cw / FW, ch / FH);                  // the picture fills the stage (cover) ...
    const fit = (ch - TOP - HINT) / ((BB - BT) * FH);  // ... but at the start the whole bottle has to fit: then a little smaller (never below 88% of cover)
    scA = scB > fit ? Math.max(fit, scB * 0.88) : scB;
    place = (u) => {
      const e = clamp(u / 0.3, 0, 1); sc = lerp(scA, scB, e * e * (3 - 2 * e));
      dx = (cw - FW * sc) / 2;
      const lo = Math.min(0, ch - FH * sc), hi = Math.max(0, ch - FH * sc);
      dy = Math.min(hi, Math.max(lo, TOP - BT * FH * sc));
    };
    place(0);
    if (poster) { const s = poster.style; s.inset = "auto"; s.objectFit = "fill"; s.left = dx + "px"; s.top = dy + "px"; s.width = FW * sc + "px"; s.height = FH * sc + "px"; }   // the still picture sits exactly where the film starts
    k = Math.min(cw / 390, ch / 400);
    range = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    animLen = Math.max(1, Math.min(range, ANIM_PX));
    lastKey = "";
    kick();
  };
  const ro = new ResizeObserver(layout);
  ro.observe(stage);

  let target = 0, shown = 0, p = 0, lastP = 0, lastT = 0, vel = 0, sprayed = 0, due = 0, lastKey = "";
  let raf = 0, lastTick = 0, slow = 0.016, ticks = 0, lastA = null;

  const draw = () => {
    // always ONE picture, the nearest frame: two frames blended while the bottle moves show a ghost (a doubled label)
    const i0 = clamp(Math.round(shown), 0, N - 1);
    const A = nearest(i0);
    const key = i0 + ":" + (A ? 1 : 0) + ":" + cw + "x" + ch;
    if (A && A === lastA && key === lastKey) return;
    lastKey = key; lastA = A;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    place(i0 / (N - 1));
    if (A) {
      if (dx > 0) { const e = A.width / 300; ctx.drawImage(A, 0, 0, e, A.height, 0, dy, dx + 1, FH * sc); ctx.drawImage(A, A.width - e, 0, e, A.height, cw - dx - 1, dy, dx + 1, FH * sc); }   // at the start: the backdrop runs on to the edges
      ctx.drawImage(A, dx, dy, FW * sc, FH * sc);
    }
  };

  // nozzle position, spray direction and zoom at the frame that is shown now
  const nozzleNow = () => {
    const f = clamp(shown, 0, N - 1), i = Math.floor(f), j = Math.min(N - 1, i + 1), t = f - i;
    const a = NZ[i], b = NZ[j], m = (n) => lerp(a[n], b[n], t);
    return { x: dx + m(0) * FW * sc, y: dy + m(1) * FH * sc, ux: m(2), uy: m(3), uz: m(4), zoom: m(5) };
  };
  // ---- the spray: the part of the film between SPRAY_A and SPRAY_B is one full spray. However fast the page is scrolled, it leaves the
  // nozzle as one steady stream (at most SPRAY_RATE sprays a second), so a quick swipe gives a full, forceful spray and not a sudden cloud
  const SPRAY_RATE = 1.5;
  const spray = (before, dt) => {
    if (!fog) return;
    const at = (f) => clamp((f / (N - 1) - SPRAY_A) / (SPRAY_B - SPRAY_A), 0, 1), f = Math.min(at(shown) - at(before), 1 - sprayed);
    if (at(shown) <= 0) { sprayed = 0; due = 0; }                    // scrolled back up: it can spray again
    else if (f > 0) { sprayed += f; due += f; }
    if (due <= 0) return;
    const a = Math.min(due, SPRAY_RATE * dt), pw = 0.85 + clamp(vel, 0, 3) * 0.2, n = nozzleNow();
    due -= a; if (due < 0.002) due = 0;
    fog.emit({ ...n, scale: k * n.zoom / 3.1 }, a, pw, dt);
    if (hooks.onSpray) hooks.onSpray(a, pw);
  };

  // ---- the animation loop only runs while something moves
  const tick = (ts) => {
    raf = 0;
    if (disposed) return;
    const raw = lastTick ? (ts - lastTick) / 1000 : 0.016;
    const dt = Math.min(0.05, raw);
    if (lastTick && raw < 0.25) {            // measure how well the device keeps up while the picture is moving
      slow = slow * 0.92 + raw * 0.08;
      if (++ticks > 70 && slow > 0.03 && quality < 2) { quality++; slow = 0.016; ticks = 0; layout(); }
    }
    lastTick = ts;
    // the picture follows the scroll position; the faster the page moves, the faster it follows
    const before = shown;
    // follow the scroll position smoothly, but never faster than the frames can be decoded and drawn (a fling plays the film instead of skipping it)
    let stepF = (target - shown) * (reduce ? 1 : 1 - Math.exp(-dt * 11));
    if (!reduce) { const cap = 170 * dt; if (stepF > cap) stepF = cap; else if (stepF < -cap) stepF = -cap; }
    // never run ahead of the pictures: on a slow connection the film waits a moment instead of spraying before the cap is off
    if (stepF > 0 && (want.size || busy)) { let i = Math.round(shown + stepF), ok = false; for (let d = 0; d <= 13 && !ok; d++) ok = !!(bmps[i - d] || bmps[i + d]); if (!ok) { stepF = 0; decodeNear(i); } }
    shown += stepF;
    if (Math.abs(target - shown) < 0.004) shown = target;
    const c = Math.round(shown);
    if (c !== cur) { dirn = shown >= before ? 1 : -1; cur = c; manage(); }
    draw();
    if (!reduce && hooks.onCap && before < meta.cap * (N - 1) && shown >= meta.cap * (N - 1)) hooks.onCap();   // the picture in which the cap starts to lift
    spray(before, dt);
    const misty = fog && fog.draw();
    if (shown !== target || misty || due) raf = requestAnimationFrame(tick);
    else lastTick = 0;
  };
  function kick() { if (!raf && !disposed) raf = requestAnimationFrame(tick); }

  let setP = -1;
  const onScroll = () => {
    const now = performance.now();
    p = clamp(scroller.scrollTop / animLen, 0, 1);
    target = p * (N - 1);
    if (p < 0.12 || setP < 0.12) { stage.style.setProperty("--p", p.toFixed(3)); setP = p; }
    const dt = Math.max(0.008, (now - lastT) / 1000);
    const v = Math.abs(p - lastP) / dt * (animLen / 1400);                       // scroll speed in "whole pages per second"
    vel = vel * 0.5 + v * 0.5;
    lastP = p; lastT = now;
    kick();
  };
  scroller.addEventListener("scroll", onScroll, { passive: true });
  layout();
  onScroll();

  return {
    refresh() { layout(); onScroll(); },
    dispose() {
      disposed = true; ro.disconnect(); scroller.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (fog) fog.clear();
      bmps.forEach((b, i) => { if (b && b.close) b.close(); bmps[i] = null; });
    },
  };
}
