// Optional sound and haptics for the product film: the cap coming off the bottle and the atomiser spraying.
// Two recordings the owner chose, trimmed to the sound itself so they start exactly with the picture: sounds/cap.wav and sounds/spray.wav.
// Each plays once per cap / per spray, however long the visitor keeps scrolling. Off until the visitor turns it on; the choice is remembered.
const KEY = "laniko-sound";
const VOLUME = { cap: 0.6, spray: 0.6 };
let ctx = null, master = null, enabled = false;
let spraying = false, sprayTimer = 0;
const bufs = {};                        // the recordings, decoded

try { enabled = localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const load = (name) => fetch(`/sounds/${name}.wav?v=1`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { console.warn(name + " sound unavailable", e); return null; });
const files = { cap: load("cap"), spray: load("spray") };

// prepares any (real or offline) context; resolves when the recordings are ready to play
function build(c) {
  master = c.createGain(); master.connect(c.destination);
  return Promise.all(Object.entries(files).map(([name, file]) => file.then((f) => f && new Promise((done) => c.decodeAudioData(f.slice(0), (b) => { bufs[name] = b; done(); }, done)))));
}
function ensure() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  ready = build(ctx);
  return true;
}
let ready = null;

function play(c, name, t, vol = 1) {
  if (!bufs[name]) return;
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = bufs[name]; s.playbackRate.value = rnd(0.98, 1.02);      // every play varies a little, like a real hand
  g.gain.value = VOLUME[name] * vol;
  s.connect(g); g.connect(master); s.start(t);
}
function buzz(ms) { try { if (enabled && navigator.vibrate) navigator.vibrate(ms); } catch { /* not supported */ } }

// ---------- public ----------
export const isEnabled = () => enabled;
export function wake() { if (enabled) ensure(); }
export function setEnabled(on) {
  enabled = !!on;
  try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch { /* ignore */ }
  if (enabled) { buzz(14); if (ensure()) ready.then(() => enabled && play(ctx, "cap", ctx.currentTime, 0.8)); }      // lets the visitor hear that the sound is on
  return enabled;
}
export function cap() {
  if (!enabled) return;
  buzz(12);
  if (ensure()) play(ctx, "cap", ctx.currentTime);
}
// called all the time while the mist leaves the nozzle: the first call makes the sound, the rest belong to the same press
export function spray(amount, power) {
  if (!enabled || !ensure()) return;
  clearTimeout(sprayTimer); sprayTimer = setTimeout(() => { spraying = false; }, 700);
  if (spraying) return;
  spraying = true;
  buzz(22);
  play(ctx, "spray", ctx.currentTime, 0.85 + 0.15 * clamp(power, 0.7, 1.5));      // a faster scroll presses a little harder
}

// a visitor who left the sound on last time: get both recordings ready now, and wake the audio with the first touch (browsers ask for one)
wake();
["pointerdown", "touchend", "keydown"].forEach((n) => document.addEventListener(n, wake, { passive: true }));

// for testing: render the sounds on an OfflineAudioContext
export async function _render(oc) { await build(oc); play(oc, "cap", 0.1); play(oc, "spray", 1.3); }
