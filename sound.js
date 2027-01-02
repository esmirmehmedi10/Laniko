// Optional sound and haptics for the product film: the cap coming off the bottle and the atomiser spraying.
// Everything is synthesised with Web Audio (no audio files). Off until the visitor turns it on; the choice is remembered.
//
// Spray: one press of a fine perfume pump. A soft click, then one short "pfft" of very fine mist: high and thin, loudest at once, gone within about
// a third of a second. No low roar and no steady hiss (that is what a deodorant can sounds like). It is one sound per spray, however long the
// visitor keeps scrolling. Cap: a well-made cap drawn off its neck. A breath of friction, then a soft, rounded "tup". No metal ringing. Both dry: no echo.
const KEY = "laniko-sound";
let ctx = null, master = null, enabled = false;
let noiseBuf = null;
let spraying = false, sprayTimer = 0;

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
// how the two sounds are voiced
const VOICE = { capPitch: 1.06, capBody: 0.95, capTick: 1.25, rub: 0.085, mist: 0.08, hold: 0.042, tone: 6100, mistVol: 0.29 };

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

function playSpray(c, dest, t, power = 1, V = VOICE) {
  const pw = clamp(power, 0.7, 1.5), v = rnd(0.96, 1.04), on = t + 0.022, end = on + V.hold + V.mist * 6;
  // the button going down: soft, more felt than heard
  noiseHit(c, dest, t, { dur: 0.011, type: "lowpass", freq: 2300, Q: 0.5, vol: 0.13, attack: 0.0012 });
  ring(c, dest, t, 520 * v, 0.07, 0.024, 0.8);
  // the mist: thin and high; as the pressure falls it gets softer and a little darker
  const s = c.createBufferSource(), hp = c.createBiquadFilter(), hp2 = c.createBiquadFilter(), tone = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; hp.type = hp2.type = "highpass"; hp.frequency.value = hp2.frequency.value = 2500; hp.Q.value = hp2.Q.value = 0.6;
  tone.type = "peaking"; tone.Q.value = 0.9; tone.gain.value = 5; tone.frequency.setValueAtTime(V.tone * (0.9 + 0.1 * pw), on); tone.frequency.exponentialRampToValueAtTime(V.tone * 0.68, end);
  lp.type = "lowpass"; lp.Q.value = 0.4; lp.frequency.setValueAtTime(11500, on); lp.frequency.exponentialRampToValueAtTime(5200, end);
  const top = V.mistVol * (0.8 + 0.2 * pw);
  g.gain.setValueAtTime(0, on); g.gain.linearRampToValueAtTime(top, on + 0.014); g.gain.linearRampToValueAtTime(top * 0.8, on + 0.014 + V.hold); g.gain.setTargetAtTime(0, on + 0.014 + V.hold, V.mist);
  s.connect(hp); hp.connect(hp2); hp2.connect(tone); tone.connect(lp); lp.connect(g); g.connect(dest); s.start(on, rnd(0, 2), end - on);
  // the button coming back up
  noiseHit(c, dest, t + 0.3, { dur: 0.008, type: "lowpass", freq: 1900, Q: 0.5, vol: 0.035, attack: 0.0015 });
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
export function _render(oc, voice = {}) {
  const V = { ...VOICE, ...voice };
  build(oc); playCap(oc, master, 0.1, 1, V); playSpray(oc, master, 1.3, 1, V);
}
