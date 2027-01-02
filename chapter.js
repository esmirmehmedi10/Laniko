// Loaded on demand from the product page: openChapter, a short silent scrolling "fairytale chapter" for one perfume
// (cover, once upon a scent, top / heart / base notes, when to wear it, the end). No voice, no music.
// Plain DOM, no libraries. ctx = { I, esc, fmt, change, updateLock }.
import { ART, NOTE_INFO } from "/features.js";
import { tiersOf } from "/extras.js";

const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lower = (I, s) => ["en", "fr", "pt", "it", "es"].includes(I.lang) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const joinList = (I, arr) => {
  try { return new Intl.ListFormat(I.lang, { style: "long", type: "conjunction" }).format(arr); } catch { return arr.join(", "); }
};
const noteLabel = (I, n) => I.lang === "en" ? n : lower(I, I.noteName(n));
const ROMAN = ["I", "II", "III"];
const ORNAMENT = '<svg class="ch-orn" viewBox="0 0 120 14" aria-hidden="true"><path d="M0 7H48M72 7H120" /><path d="M60 1.5 63.5 7 60 12.5 56.5 7Z" /></svg>';

let uid = 0;
function noteIcon(n) {
  const info = NOTE_INFO[n] || ["aromatic", "#d9b96a"], k = ++uid;
  const svg = ART[info[0]]().replace(/id="rg"/g, `id="chrg${k}"`).replace(/url\(#rg\)/g, `url(#chrg${k})`);
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${svg}</svg>`;
}

// =====================================================================================================
// the chapter
// =====================================================================================================
export function openChapter(ctx, p, { onClose } = {}) {
  const { I, esc, fmt } = ctx, t = I.t;
  const th = p.theme || {};
  const tr = tiersOf(p.notes || []);
  const tagKey = "chT_" + p.id.replace(/-/g, "_"), tag = t(tagKey) === tagKey ? "" : t(tagKey);
  const when = ((p.profile && p.profile.when) || []).map((w) => lower(I, t("w_" + w))).filter(Boolean);

  const tier = (k, i, title, text) => tr[k].length ? `
    <section class="ch-s ch-tier" data-k="${k}">
      <p class="ch-num rv" style="--d:0s">${ROMAN[i]}</p>
      <h2 class="rv" style="--d:.1s">${esc(t(title))}</h2>
      <div class="ch-icons">${tr[k].map((n, j) => `<figure class="ch-ico rv" style="--d:${(0.3 + j * 0.18).toFixed(2)}s;--nc:${(NOTE_INFO[n] || [0, "#d9b96a"])[1]}"><span>${noteIcon(n)}</span><figcaption>${esc(I.noteName(n))}</figcaption></figure>`).join("")}</div>
      <p class="ch-p rv" style="--d:${(0.45 + tr[k].length * 0.18).toFixed(2)}s">${esc(t(text, { n: joinList(I, tr[k].map((n) => noteLabel(I, n))) }))}</p>
    </section>` : "";

  const el = document.createElement("div");
  el.className = "ch"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", p.name);
  el.style.setProperty("--wall", p.wall || "#0e0c09"); el.style.setProperty("--ink", p.ink || "#f4efe6"); el.style.setProperty("--frame", p.frame || "#d2ab66"); el.style.setProperty("--glow", th.glow || "#8a6a2f"); el.style.setProperty("--deep", th.bgDark || "#0c0a07");
  el.innerHTML = `
    <div class="ch-glow" aria-hidden="true"></div>
    <div class="ch-chrome">
      <button class="ch-btn ch-x" type="button" aria-label="${esc(t("qzClose"))}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none"/></svg></button>
    </div>
    <nav class="ch-dots" aria-hidden="true"></nav>
    <div class="ch-scroll">
      <section class="ch-s ch-cover">
        <svg class="mark ch-logo rv" style="--d:.1s" viewBox="0 0 631 1595" aria-hidden="true"><use href="#logo-shape"/></svg>
        <p class="ch-kick rv" style="--d:.35s">${esc(t("chKicker"))}</p>
        <h1 class="rv" style="--d:.6s">${esc(p.name)}</h1>
        ${ORNAMENT.replace('class="ch-orn"', 'class="ch-orn rv" style="--d:.95s"')}
        ${tag ? `<p class="ch-tag rv" style="--d:1.15s">${esc(tag)}</p>` : ""}
        <button class="ch-scrollhint rv" type="button" style="--d:1.8s"><span>${esc(t("chScroll"))}</span><i></i></button>
      </section>
      <section class="ch-s ch-once">
        <svg class="ch-spark rv" style="--d:0s" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 23 17 38 20 23 23 20 38 17 23 2 20 17 17Z"/></svg>
        <h2 class="ch-big rv" style="--d:.2s">${esc(t("chOnce"))}</h2>
        <p class="ch-p rv" style="--d:.6s">${esc(t("chOnceS", { n: joinList(I, (p.notes || []).map((n) => noteLabel(I, n))) }))}</p>
      </section>
      ${tier("top", 0, "chTop", "chTopS")}${tier("heart", 1, "chHeart", "chHeartS")}${tier("base", 2, "chBase", "chBaseS")}
      ${when.length ? `<section class="ch-s ch-when">
        <h2 class="rv" style="--d:0s">${esc(t("chWhen"))}</h2>
        ${ORNAMENT.replace('class="ch-orn"', 'class="ch-orn rv" style="--d:.15s"')}
        <p class="ch-big rv" style="--d:.3s">${esc(t("chWhenS", { n: joinList(I, when) }))}</p>
      </section>` : ""}
      <section class="ch-s ch-end">
        <div class="ch-arch rv" style="--d:0s"><img src="${esc(p.bottle || p.image)}" alt="${esc(p.name)}"></div>
        <h2 class="ch-name rv" style="--d:.25s">${esc(p.name)}</h2>
        <p class="ch-p rv" style="--d:.45s">${esc(t("chEnd"))}</p>
        <div class="ch-cta rv" style="--d:.65s">
          <button class="ch-add" type="button">${esc(t("add"))} · ${esc(fmt(p.price))}</button>
        </div>
      </section>
    </div>`;
  document.body.appendChild(el);
  document.body.style.overflow = "hidden";

  const sc = el.querySelector(".ch-scroll"), secs = [...el.querySelectorAll(".ch-s")], dots = el.querySelector(".ch-dots");
  dots.innerHTML = secs.map((_, i) => `<i data-i="${i}"></i>`).join("");
  const setDot = (i) => dots.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k === i));
  setDot(0);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in"); }), { root: sc, threshold: [0.12] });   // a page starts to appear as soon as it peeks in
  secs.forEach((s) => io.observe(s));
  requestAnimationFrame(() => secs[0].classList.add("in"));
  // pages glide into one another: while scrolling, each page fades, drifts and shrinks a little as it leaves the middle of the screen
  const still = reduced();
  let raf = 0, cur = -1;
  const glide = () => {
    raf = 0;
    const h = sc.clientHeight || 1, mid = sc.scrollTop + h / 2; let best = 0, bd = 1e9;
    secs.forEach((s, i) => {
      const d = (s.offsetTop + s.offsetHeight / 2 - mid) / h, a = Math.abs(d);                 // 0 = centred, 1 = one screen away
      if (a < bd) { bd = a; best = i; }
      if (still) return;
      const k = Math.min(1, a * 1.15), e = k * k * (3 - 2 * k);                               // eased
      s.style.opacity = String(1 - e * 0.95);
      s.style.transform = `translate3d(0, ${(d * -26).toFixed(1)}px, 0) scale(${(1 - e * 0.05).toFixed(3)})`;
    });
    if (best !== cur) { cur = best; setDot(best); }
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(glide); };
  sc.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  glide();

  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    document.removeEventListener("keydown", onKey);
    io.disconnect(); sc.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf);
    el.classList.add("out"); setTimeout(() => el.remove(), 380);
    ctx.updateLock(); if (onClose) onClose();
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  el.querySelector(".ch-x").addEventListener("click", close);
  dots.addEventListener("click", (e) => { const d = e.target.closest("[data-i]"); if (d) secs[+d.dataset.i].scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
  el.querySelector(".ch-scrollhint").addEventListener("click", () => secs[1].scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }));
  const add = el.querySelector(".ch-add");
  add.addEventListener("click", () => {
    ctx.change(p.id, 1); add.classList.add("done"); add.textContent = t("addedToCart");
    setTimeout(() => { add.classList.remove("done"); add.textContent = t("add") + " · " + fmt(p.price); }, 2200);
  });
  return { close };
}
