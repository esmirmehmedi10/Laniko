// Optional sound and haptics for the product film: the cap coming off the bottle and the atomiser spraying.
// Off until the visitor turns it on; the choice is remembered.
//
// Spray: a recording the owner chose (sounds/spray.wav, trimmed to the puff itself). It plays once per spray, however long the visitor keeps scrolling.
// Cap: synthesised with Web Audio. A well-made cap drawn off its neck: a breath of friction, then a soft, rounded "tup". No metal ringing, no echo.
const KEY = "laniko-sound";
let ctx = null, master = null, enabled = false;
let noiseBuf = null;
let spraying = false, sprayTimer = 0;
let sprayBuf = null;                    // the recording, decoded
const sprayFile = fetch("/sounds/spray.wav?v=1").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { console.warn("spray sound unavailable", e); return null; });

try { enabled = localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

function makeBuffers(c) {
  const sr = c.sampleRate;
  // pink-ish noise (Paul Kellet filter): less harsh than white, closer to real air and plastic noise
  noiseBuf = c.createBuffer(1, sr * 3, sr);
  const d = noiseBuf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    // half white, half pink: keeps the top end that makes a spray sound like a spray
    d[i] = (0.5 * (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.22 + 0.5 * w) * 0.9; b6 = w * 0.115926;
  }
}

// builds the whole graph on any (real or offline) context
function build(c) {
  makeBuffers(c);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.002; comp.release.value = 0.12;
  const m = c.createGain(); m.gain.value = 0.9; m.connect(comp); comp.connect(c.destination);
  const bus = c.createGain(); bus.connect(m);      // dry: no room, no reverb
  master = bus;
  return c;
}

function ensure() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = build(new AC());
  sprayFile.then((f) => f && ctx.decodeAudioData(f.slice(0), (b) => { sprayBuf = b; }, () => {}));
  return true;
}

export const isEnabled = () => enabled;
export function wake() { if (enabled) ensure(); }
export function setEnabled(on) {
  enabled = !!on;
  try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch { /* ignore */ }
  if (enabled) { if (ensure()) playCap(ctx, master, ctx.currentTime + 0.02, 0.8); buzz(14); }
  return enabled;
}
function buzz(ms) { try { if (enabled && navigator.vibrate) navigator.vibrate(ms); } catch { /* not supported */ } }

// ---------- building blocks (take a context so they can also be rendered offline) ----------
function noiseHit(c, dest, t, { dur, type = "bandpass", freq, Q = 1, vol = 0.2, attack = 0.002, curve = 1, offset }) {
  const s = c.createBufferSource(); s.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur * curve);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t, offset == null ? rnd(0, 2) : offset, attack + dur * curve + 0.02);
}
function ring(c, dest, t, freq, vol, decay, drop = 1) {      // a damped resonance: the ring of plastic, glass or a cavity
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(freq, t); if (drop !== 1) o.frequency.exponentialRampToValueAtTime(freq * drop, t + decay);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + decay + 0.02);
}
// how the cap is voiced
const VOICE = { capPitch: 1.06, capBody: 0.95, capTick: 1.25, rub: 0.085 };

function playCap(c, dest, t, vol = 1, V = VOICE) {
  const p = V.capPitch * rnd(0.97, 1.03), at = t + V.rub;
  // the friction of the cap on the neck: barely there, swelling towards the release
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf;
  bp.type = "bandpass"; bp.Q.value = 0.9; bp.frequency.setValueAtTime(1500 * p, t); bp.frequency.linearRampToValueAtTime(2500 * p, at);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.075 * vol, at - 0.006); g.gain.linearRampToValueAtTime(0, at + 0.006);
  s.connect(bp); bp.connect(g); g.connect(dest); s.start(t, rnd(0, 2), V.rub + 0.02);
  // the release: a rounded, damped body (the middle tones carry it on a phone's small speaker) under a soft touch of noise
  noiseHit(c, dest, at, { dur: 0.02, type: "lowpass", freq: 1900 * V.capTick, Q: 0.5, vol: 0.34 * vol, attack: 0.0016 });
  ring(c, dest, at, 225 * p, 0.26 * vol * V.capBody, 0.1, 0.75);
  ring(c, dest, at, 505 * p, 0.34 * vol * V.capBody, 0.08, 0.82);
  ring(c, dest, at, 810 * p, 0.24 * vol, 0.05, 0.88);
  ring(c, dest, at + 0.001, 1430 * p, 0.085 * vol * V.capTick, 0.022, 0.92);
}

function playSpray(c, dest, t, power = 1, buf = sprayBuf) {
  if (!buf) return;
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf; s.playbackRate.value = rnd(0.98, 1.02); g.gain.value = 0.5 + 0.1 * clamp(power, 0.7, 1.5);      // a faster scroll presses a little harder
  s.connect(g); g.connect(dest); s.start(t);
}

// ---------- public ----------
export function cap() {
  if (!enabled) return;
  buzz(12);
  if (ensure()) playCap(ctx, master, ctx.currentTime + 0.01);
}

// called all the time while the mist leaves the nozzle: the first call makes the sound, the rest belong to the same press
export function spray(amount, power) {
  if (!enabled || !ensure()) return;
  clearTimeout(sprayTimer); sprayTimer = setTimeout(() => { spraying = false; }, 700);
  if (spraying) return;
  spraying = true;
  buzz(22);
  playSpray(ctx, master, ctx.currentTime, power);
}

// for testing: render the sounds on an OfflineAudioContext
export async function _render(oc) {
  build(oc); const buf = await oc.decodeAudioData((await sprayFile).slice(0));
  playCap(oc, master, 0.1); playSpray(oc, master, 1.3, 1, buf);
}
