// Renders the film of the product page: images/seq/<id>/NN.webp and meta.json, from the 3D model of the bottle.
// One flowing camera move: the bottle turns a little (YAW), the camera comes down onto the cap, the cap lifts off and floats past the lens,
// the button is pressed. Every picture is put together from three layers, like a real shot:
//   backdrop (its light moves behind the nozzle before the spray)  +  bottle (out of focus towards its foot)  +  cap (out of focus as it nears the lens)
// A soft light travels over the gold while the camera moves. meta.json holds the nozzle position and direction per frame: mist.js sprays from it.
// usage: THREE_DIR=.../node_modules/three node tools/render_film.js <out folder> <id> [every nth frame]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const R = path.join(__dirname, ".."), T = process.env.THREE_DIR;
const [, , OUT, ID, STEP = "1"] = process.argv;
const product = JSON.parse(fs.readFileSync(R + "/products.json")).find((p) => p.id === ID);
const MIME = { ".js": "text/javascript", ".html": "text/html" };
const PAGE = `<!doctype html><style>@font-face{font-family:x;src:local(x)}</style><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><body style="margin:0;background:#000"><div id="box" style="width:600px;height:800px"></div>`;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u === "/film") { r.setHeader("content-type", "text/html"); return r.end(PAGE); }
  const f = u.startsWith("/three/") ? path.join(T, u.slice(7)) : path.join(R, u);
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream"); r.end(d); });
});

// runs in the page
async function setup(prod) {
  window.LANIKO_FRAME = { bw: 0.42, bottom: 0.72 };
  const mod = await import("/viewer.js");
  const v = mod.createBottleViewer(document.getElementById("box"), prod);
  v.setPose({ yaw: 0 });
  while (!v.parts()) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 1500));
  v.pause();
  const { THREE, renderer, scene, camera, pmrem, envScene, rim, cap, base } = v.parts();
  const W = 900, H = 1200, N = 301;
  const cl = (x) => Math.min(1, Math.max(0, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, sm5 = (x) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mix = (a, b, t) => a + (b - a) * t;
  const YAW = 0.42, PITCH = 0.47, ZOOM = 3.25, NZ0 = [0.5, 0.375], NZ1 = [0.34, 0.45];
  const CAP0 = 0.2, CAP1 = 0.6, PRESS0 = 0.655, SPRAY0 = 0.69, SPRAY1 = 0.97;

  // the travelling light: a big softbox with soft edges, and a wide fill that keeps the gold warm when the camera looks down on it
  const soft = (w, h, inner) => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 64 * inner, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    envScene.add(m); return m;
  };
  const place = (m, az, y, r, col) => { m.position.set(Math.sin(az) * r, y, Math.cos(az) * r); m.lookAt(0, 0, 0); m.material.color.setRGB(...col); };
  const sweep = soft(6, 24, 0.1), fill = soft(20, 12, 0), kick = soft(5, 20, 0.1), low = soft(17, 11, 0);   // low: bounced light from the front, for the sides of the gold seen from above
  const back = soft(22, 13, 0.15), over = envScene.children.filter((m) => m.position.y >= 9).map((m) => [m.material.color, m.material.color.clone()]);   // the tops of the gold, seen from above
  let envRT = null;
  const light = (u) => {
    const on = sm(u / 0.22);
    place(sweep, mix(-1.9, 1.15, sm(u / 0.95)), -0.5, 8.6, [7 * on, 6.1 * on, 4.6 * on]);
    place(fill, 0.1, 3, 9.4, [1.15 * on, 0.72 * on, 0.3 * on]);
    const b = sm((u - 0.5) / 0.25), t = sm((u - 0.2) / 0.3); over.forEach(([c, c0]) => c.copy(c0).multiplyScalar(1 - 0.9 * t));
    place(back, Math.PI, 7, 8.5, [2.9 * t, 2.35 * t, 1.5 * t]);
    const d = sm((u - 0.15) / 0.4);
    place(low, 0.35, -5.2, 7.6, [4.6 * d, 2.9 * d, 1.25 * d]);
    place(kick, 2.1, -1, 8.6, [8 * b, 7 * b, 5.6 * b]);
    envScene.rotation.y = -0.25 * sm(u);
    const rt = pmrem.fromScene(envScene, 0.02); scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt;
    rim.intensity = 1.1 + 2.6 * b;
  };

  const poseAt = (u) => {
    const e = 0.94 * mix(sm(u / 0.72), sm5(u / 0.72), 0.45) + 0.06 * u;
    const c = cl((u - CAP0) / (CAP1 - CAP0)), up = Math.pow(c, 1.75), fly = Math.pow(cl((c - 0.3) / 0.7), 1.6);
    const q = u - PRESS0, press = q < 0 ? 0 : q < 0.03 ? sm(q / 0.03) : q < 0.2 ? 1 : 1 - sm((q - 0.2) / 0.1);
    return { e, c, fly, po: { yaw: YAW * e, pitch: PITCH * e, zoom: Math.exp(Math.log(ZOOM) * e), lift: 1.9 * up, slide: 1.05 * fly, tilt: 1.1 * fly, press }, tgt: [mix(NZ0[0], NZ1[0], e), mix(NZ0[1], NZ1[1], e)] };
  };
  const meas = (po) => { v.setPose(po); v.renderNow(); return v.nozzleScreen(); };
  const b0 = { yaw: 0.3, pitch: 0.4, zoom: 1.9 }, n0 = meas(b0), jx = meas({ ...b0, panX: 1 }).x - n0.x, jy = meas({ ...b0, panY: 1 }).y - n0.y;

  const cv = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")]; };
  const [out, o] = cv(), [lay, l] = cv(), [blr, b] = cv();
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].join(","); };
  const th = prod.theme, G = rgb(th.glow), S = rgb(th.smoke);
  const [gr0, gg0, gb0] = G.split(',').map(Number), GA = cl(Math.min(0.6, 34 / (0.3 * gr0 + 0.59 * gg0 + 0.11 * gb0)));   // the same brightness behind the mist for every colour
  const grab = (ctx) => { ctx.globalCompositeOperation = "source-over"; ctx.filter = "none"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H); ctx.drawImage(renderer.domElement, 0, 0, W, H); };
  const shoot = () => { renderer.clear(); renderer.render(scene, camera); };

  window.filmFrame = async (n, px, py) => {
    const u = n / (N - 1), { e, c, fly, po, tgt } = poseAt(u);
    po.panX = px; po.panY = py;
    let nz = meas(po);
    if (n) for (let i = 0; i < 5; i++) {
      const ex = tgt[0] - nz.x, ey = tgt[1] - nz.y; if (Math.abs(ex) < 0.0006 && Math.abs(ey) < 0.0006) break;
      po.panX += ex / jx; po.panY += ey / jy; nz = meas(po);
    }
    light(u);
    // ---- backdrop
    const [, by, k] = base(), foot = (400 - by * k) * 1.5;
    const ready = sm((u - 0.42) / 0.26);
    o.globalCompositeOperation = "source-over"; o.filter = "none"; o.globalAlpha = 1;
    o.fillStyle = th.bgDark; o.fillRect(0, 0, W, H);
    let g = o.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, `rgba(${G},.10)`); g.addColorStop(1, `rgba(${G},0)`); o.fillStyle = g; o.fillRect(0, 0, W, H);
    const halo = (x, y, rx, ry, a, col) => { o.save(); o.translate(x * W, y * H); o.scale(rx * W, ry * H); const q = o.createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 1], [0.25, 0.72], [0.5, 0.36], [0.75, 0.1], [1, 0]].forEach(([t, m]) => q.addColorStop(t, `rgba(${col},${a * m})`)); o.fillStyle = q; o.fillRect(-1, -1, 2, 2); o.restore(); };
    halo(mix(0.5, 0.66, e), mix(0.52, 0.42, e), mix(0.75, 0.8, e), mix(0.4, 0.5, e), 0.36 + 0.14 * e, G);
    if (ready > 0) { halo(0.74, 0.37, 0.62, 0.36, GA * ready, G); halo(0.8, 0.35, 0.34, 0.2, 0.15 * ready, S); }
    const fa = 1 - sm((po.zoom - 1.05) / 0.9);                                        // the floor sinks and fades as the camera leaves it
    if (fa > 0) {
      o.globalAlpha = fa; g = o.createLinearGradient(0, foot, 0, foot + H * 0.28 * po.zoom);
      o.fillStyle = `rgba(5,3,2,0)`; g.addColorStop(0, `rgba(${G},.30)`); g.addColorStop(0.07, `rgba(${G},.08)`); g.addColorStop(0.55, "rgba(0,0,0,.30)"); g.addColorStop(1, "rgba(0,0,0,.55)");
      o.fillStyle = g; o.fillRect(0, foot, W, H); o.filter = `blur(${(po.zoom - 1) * 5}px)`; o.fillStyle = `rgba(${S},.35)`; o.fillRect(0, foot - 1.5, W, 1.5); o.filter = "none"; o.globalAlpha = 1;
    }
    // ---- bottle, out of focus towards the foot
    cap.visible = false; shoot(); grab(l);
    const sh = e;
    if (sh > 0.001) {                                                                 // the light falls off down the bottle
      l.globalCompositeOperation = "source-atop"; const y0 = nz.y * H + 40;
      g = l.createLinearGradient(0, y0, 0, H * 1.02); g.addColorStop(0, "rgba(6,4,3,0)"); g.addColorStop(0.3, `rgba(6,4,3,${0.22 * sh})`); g.addColorStop(1, `rgba(6,4,3,${0.74 * sh})`); l.fillStyle = g; l.fillRect(0, 0, W, H);
      g = l.createLinearGradient(0, 0, W * 0.5, 0); g.addColorStop(0, `rgba(6,4,3,${0.62 * sh})`); g.addColorStop(1, "rgba(6,4,3,0)"); l.fillStyle = g; l.fillRect(0, y0 - 40, W, H); 
    }
    o.drawImage(lay, 0, 0);
    if (sh > 0.02) {
      for (const [d, r] of [[0.16, 3], [0.3, 7], [0.44, 13]]) {
        b.globalCompositeOperation = "source-over"; b.clearRect(0, 0, W, H); b.filter = `blur(${r * sh}px)`; b.drawImage(lay, 0, 0); b.filter = "none";
        b.globalCompositeOperation = "destination-in"; g = b.createLinearGradient(0, (nz.y + d) * H, 0, (nz.y + d + 0.13) * H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${sh})`); b.fillStyle = g; b.fillRect(0, 0, W, H);
        o.drawImage(blr, 0, 0);
      }
    }
    // ---- cap
    if (c < 1) {
      cap.visible = true; const hid = []; cap.position.z += 0.06 * 1.5 * fly;
      scene.traverse((m) => { if (m.isMesh && m.visible) { let p = m, inCap = false; while (p) { if (p === cap) inCap = true; p = p.parent; } if (!inCap) { m.visible = false; hid.push(m); } } });
      shoot(); grab(l); hid.forEach((m) => { m.visible = true; });
      o.filter = fly > 0.02 ? `blur(${16 * fly}px)` : "none"; o.drawImage(lay, 0, 0); o.filter = "none";
    }
    cap.visible = true;
    // ---- lens: highlights bleed a little
    b.globalCompositeOperation = "source-over"; b.filter = "none"; b.clearRect(0, 0, W, H); b.filter = "contrast(2.6) brightness(.55) blur(16px)"; b.drawImage(out, 0, 0); b.filter = "none";
    o.globalCompositeOperation = "screen"; o.globalAlpha = 0.2 * sm(u / 0.15); o.drawImage(blr, 0, 0); o.globalCompositeOperation = "source-over"; o.globalAlpha = 1;
    const blob = await new Promise((r) => out.toBlob(r, "image/webp", 0.82));
    const bytes = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { img: btoa(s), panX: po.panX, panY: po.panY, nz: [nz.x, nz.y, nz.ux, nz.uy, nz.uz, po.zoom].map((x) => +x.toFixed(4)) };
  };
  return { v: 3, r: 5, frames: N, cap: CAP0 + 0.05, spray: [SPRAY0, SPRAY1] };
}

(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await (await b.newContext({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" })).newPage();
  p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/film`);
  const meta = await p.evaluate(setup, product), dir = path.join(OUT, ID), nzs = [];
  fs.mkdirSync(dir, { recursive: true });
  let px = 0, py = 0; const t0 = Date.now();
  for (let n = 0; n < meta.frames; n += +STEP) {
    const r = await p.evaluate(([n, x, y]) => window.filmFrame(n, x, y), [n, px, py]);
    px = r.panX; py = r.panY; nzs.push(r.nz);
    fs.writeFileSync(`${dir}/${String(n).padStart(2, "0")}.webp`, Buffer.from(r.img, "base64"));
  }
  if (STEP === "1") fs.writeFileSync(dir + "/meta.json", JSON.stringify({ ...meta, nz: nzs }));
  console.log(ID, nzs.length, "pictures", ((Date.now() - t0) / 1000).toFixed(0) + "s");
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
