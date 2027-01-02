// The perfume mist: a real atomiser throws a fine cone of droplets that is dense on its axis, brakes within a hand's width and then hangs in
// the air as a thin, curling veil. Drawn on the graphics chip: every droplet's whole flight is worked out there from its start values, so several
// thousand of them cost the page almost nothing. Used by the film of the product page (detail-anim.js) and by the 3D viewer.
//
//   const m = createMist(canvas, tint);   null when the browser has no WebGL
//   m.emit({ x, y, ux, uy, uz, scale }, amount, power)   x, y in CSS pixels; u = spray direction (x right, y up, z to the viewer); amount 0..1 of one spray
//   m.draw() -> true while there is mist in the air;  m.resize(width, height, ratio);  m.clear()
const VERT = `
attribute vec4 a0;   // origin x, y, birth, life
attribute vec4 a1;   // direction xyz, speed
attribute vec4 a2;   // kind, size, seed, alpha
uniform vec2 uRes; uniform float uT, uDpr, uK;
varying float vA, vKind, vSeed, vU; varying float vRot;
void main() {
  float age = uT - a0.z, u = age / a0.w, k = a2.x, s = a2.z * 6.2831;
  if (age < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }
  float drag = k < 0.5 ? 3.9 : k < 1.5 ? 2.5 : k < 2.5 ? 3.5 : 1.6;
  vec3 p = a1.xyz * a1.w * (1.0 - exp(-drag * age)) / drag;
  // the air: big slow eddies carry neighbours together, small ones fray the edge; both grow as the jet loses its force
  float g = smoothstep(0.08, 1.1, age) * age; vec2 q = p.xy / uK;
  vec2 big = vec2(sin(q.y * 0.021 + age * 1.3 + q.x * 0.008), cos(q.x * 0.018 - age * 1.1 + q.y * 0.011));
  vec2 small = vec2(sin(q.y * 0.063 + s + age * 2.3), cos(q.x * 0.057 + s * 1.7 - age * 2.0));
  p.xy += uK * g * (big * 34.0 + small * (k > 1.5 && k < 2.5 ? 10.0 : 17.0));
  p.y += uK * (k < 0.5 || (k > 1.5 && k < 2.5) ? -3.5 * age * age : k < 1.5 ? 52.0 * age * age : 10.0 * age * age);
  float f = 1.0 / (1.0 - min(p.z / (1100.0 * uK), 0.7));
  vec2 c = a0.xy + p.xy * f;
  float size;
  if (k < 0.5) { size = mix(5.0, 64.0, sqrt(u)) * a2.y; vA = smoothstep(0.0, 0.05, u) * pow(1.0 - u, 2.6) * mix(1.0, 0.4, smoothstep(0.15, 0.8, age)); }
  else if (k < 1.5) { size = 1.5 * a2.y; vA = pow(1.0 - u, 0.8) * (0.55 + 0.45 * sin(s * 9.0 + age * 26.0)); }
  else if (k < 2.5) { size = mix(26.0, 250.0, pow(u, 0.6)) * a2.y; vA = smoothstep(0.0, 0.16, u) * pow(1.0 - u, 1.6); }
  else { size = (5.0 + 15.0 * u) * a2.y; vA = smoothstep(0.1, 0.4, u) * (1.0 - u); }
  vA *= a2.w; vKind = k; vSeed = a2.z; vU = u; vRot = s + age * (a2.z - 0.5) * 0.9;
  gl_PointSize = max(1.6, size * f * uK * uDpr);
  gl_Position = vec4(c.x / uRes.x * 2.0 - 1.0, 1.0 - c.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const FRAG = `
precision mediump float;
uniform sampler2D uTex; uniform vec3 uTint;
varying float vA, vKind, vSeed, vU; varying float vRot;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p), a; vec3 col = vec3(1.0, 0.985, 0.95);
  if (vKind < 0.5) { a = exp(-4.2 * r * r) * smoothstep(1.0, 0.75, r); col = mix(col, uTint, 0.12 + 0.3 * vU); }
  else if (vKind < 1.5) { a = smoothstep(1.0, 0.2, r); }
  else if (vKind < 2.5) {                                   // a wisp: soft cloud texture, slowly turning
    float c = cos(vRot), s = sin(vRot); vec2 q = mat2(c, s, -s, c) * p * 0.24 + vec2(fract(vSeed * 7.3), fract(vSeed * 3.9));
    float n = texture2D(uTex, q).r; a = smoothstep(0.42, 0.9, n) * exp(-2.6 * r * r) * smoothstep(1.0, 0.6, r); col = mix(col, uTint, 0.2 + 0.35 * vU);
  } else { a = smoothstep(1.0, 0.86, r) * (0.45 + 0.55 * smoothstep(0.5, 0.95, r)); col = mix(col, uTint, 0.55); }   // droplets near the lens: out of focus
  a *= vA; gl_FragColor = vec4(col * a, a * 0.82);
}`;

const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

function cloudTexture() {                                    // tileable cloud: five octaves of value noise
  const S = 128, d = new Uint8Array(S * S * 4), v = new Float32Array(S * S);
  for (let o = 0, n = 4, a = 0.5; o < 5; o++, n *= 2, a *= 0.55) {
    const g = Array.from({ length: n * n }, Math.random), sm = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = x / S * n, fy = y / S * n, i = fx | 0, j = fy | 0, u = sm(fx - i), w = sm(fy - j), i1 = (i + 1) % n, j1 = (j + 1) % n;
      v[y * S + x] += a * ((g[j * n + i] * (1 - u) + g[j * n + i1] * u) * (1 - w) + (g[j1 * n + i] * (1 - u) + g[j1 * n + i1] * u) * w);
    }
  }
  let lo = 9, hi = -9; for (const q of v) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
  v.forEach((q, i) => d.fill(Math.round((q - lo) / (hi - lo) * 255), i * 4, i * 4 + 4));
  return [S, d];
}

export function createMist(canvas, tint = "#d9b96a") {
  const m = canvas.laniMist || (canvas.laniMist = build(canvas));
  if (m) { m.tint(tint); m.clear(); }
  return m;
}

function build(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("mist", gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  const U = (n) => gl.getUniformLocation(prog, n), uRes = U("uRes"), uT = U("uT"), uDpr = U("uDpr"), uK = U("uK");
  const uTint = U("uTint");
  const MAX = 6000, F = 12, data = new Float32Array(MAX * F), buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  ["a0", "a1", "a2"].forEach((n, i) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, F * 4, i * 16); });
  const [S, px] = cloudTexture();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let w = 1, h = 1, head = 0, until = -1, k = 1, dirty = false; const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;

  const cone = (d, deg) => {                                  // a direction inside the cone, dense on the axis
    const l = Math.hypot(d[0], d[1], d[2]) || 1, u = d.map((x) => x / l), a = Math.abs(u[1]) < 0.9 ? [-u[2], 0, u[0]] : [1, 0, 0], al = Math.hypot(...a); a.forEach((x, i) => { a[i] = x / al; });
    const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]], t = Math.tan(deg * Math.PI / 180) * Math.abs(gauss()), ph = Math.random() * 6.2832;
    const v = u.map((x, i) => x + (a[i] * Math.cos(ph) + b[i] * Math.sin(ph)) * t), m = Math.hypot(...v); return v.map((x) => x / m);
  };
  return {
    tint(hex) { const c = parseInt(hex.slice(1), 16); gl.uniform3f(uTint, (c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); },
    resize(cw, ch, dpr) { w = cw; h = ch; const r = Math.min(dpr, 1.5); canvas.width = Math.round(cw * r); canvas.height = Math.round(ch * r); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uRes, w, h); gl.uniform1f(uDpr, r); },
    emit(n, amount, power = 1, span = 0.05) {
      const t = now(), dir = [n.ux, -n.uy, n.uz]; k = n.scale; gl.uniform1f(uK, k);
      //        kind  count  cone  speed  life        size        alpha
      for (const [kind, count, deg, speed, l0, l1, s0, s1, al] of [
        [0, 2100, 16, 1060, 1.0, 2.8, 0.6, 1.5, 0.036],       // the veil
        [1, 1700, 20, 1180, 0.45, 1.8, 0.7, 1.7, 0.85],       // the droplets that catch the light
        [2, 100, 17, 900, 1.9, 4.2, 0.5, 1.45, 0.125],           // the wisps
        [3, 12, 24, 560, 0.9, 1.9, 0.6, 1.7, 0.13],           // a few drops near the lens
      ]) {
        const x = count * amount, m = Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);
        for (let i = 0; i < m; i++) {
          const d = cone(dir, deg), life = rnd(l0, l1), b = t + rnd(0, span); if (kind === 3) d[2] += rnd(0.3, 0.7);
          data.set([n.x, n.y, b, life, d[0], d[1], d[2], speed * k * power * (kind === 2 ? rnd(0.3, 1.25) : rnd(0.5, 1.2)), kind, rnd(s0, s1), Math.random(), al * rnd(0.6, 1.3)], head * F);
          head = (head + 1) % MAX; until = Math.max(until, b + life);
        }
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    },
    draw() {
      const t = now(), on = t < until; if (!on && !dirty) return false;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); dirty = on;
      if (on) { gl.uniform1f(uT, t); gl.drawArrays(gl.POINTS, 0, MAX); }
      return on;
    },
    clear() { until = -1; dirty = true; data.fill(0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); this.draw(); },
  };
}
