// Renders the room pictures (images/rooms/) from the .glb bottles. Needs playwright, Pillow and three.js r160 (THREE_DIR = the npm package folder).
// usage: THREE_DIR=.../node_modules/three node tools/render_rooms.js [name ...] [--test]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), THREE_DIR = process.env.THREE_DIR, OUT = process.env.OUT || ROOT + "/images/rooms";
const test = process.argv.includes("--test"), only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ROOMS = {
  "blanc-royal": { wall: "#e2a98c", floor: "#dca084", sun: "#fff0dc" },
  "reve-paradoxe": { wall: "#0b7a4b", floor: "#0a6c43", sun: "#fff1cf" },
  "noir-prestige": { wall: "#4a2a18", floor: "#402310", sun: "#ffc98a", sunPower: 6 },
  "rouge-absolu": { wall: "#c4122c", floor: "#b30f27", sun: "#ffeeda" },
  "bleu-eternel": { wall: "#1f46c4", floor: "#1b3db0", sun: "#fff4e2" },
};
const LABEL = { "blanc-royal": .78 };
const M = (id) => `/models/${id}.glb`;
const jobs = [];
for (const [id, r] of Object.entries(ROOMS)) {
  jobs.push({ name: id, ...r, models: [{ url: M(id), ry: -.16, label: LABEL[id] }], w: 2600, h: 1300, zoom: .9 });
  jobs.push({ name: id + "-tile", ...r, models: [{ url: M(id), ry: -.16, label: LABEL[id] }], w: 900, h: 1200, zoom: 1.12 });
}
const five = [["bleu-eternel", -2.6, 0, .1, .3], ["reve-paradoxe", -1.3, .26, -1.5, .12], ["blanc-royal", 0, 0, .25, -.1], ["rouge-absolu", 1.3, .26, -1.5, -.2], ["noir-prestige", 2.6, 0, .1, -.34]].map(([id, x, y, z, ry]) => ({ url: M(id), x, y, z, ry, label: LABEL[id] }));
jobs.push({ name: "set", wall: "#eba21d", floor: "#e29613", sun: "#fff3d8", models: five, w: 2600, h: 1300, zoom: .92 });
jobs.push({ name: "set-tile", wall: "#eba21d", floor: "#e29613", sun: "#fff3d8", models: five, w: 900, h: 1200, zoom: .5 });
http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]), f = path.normalize(u.startsWith("/three/") ? THREE_DIR + u.slice(6) : ROOT + u);
  if (!f.startsWith(ROOT) && !f.startsWith(path.normalize(THREE_DIR))) { s.writeHead(403); return s.end(); }
  fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".html") ? "text/html" : "application/octet-stream" }); s.end(d); });
}).listen(0, async function () {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
  p.setDefaultTimeout(0);
  await p.goto(`http://127.0.0.1:${this.address().port}/tools/rooms.html`); await p.waitForFunction(() => window.ready);
  for (const j of jobs) {
    if (only.length && !only.includes(j.name)) continue;
    const t = Date.now(), o = test ? { ...j, w: j.w / 3 | 0, h: j.h / 3 | 0, samples: 12 } : j;
    const png = `${OUT}/${j.name}.png`; fs.writeFileSync(png, Buffer.from((await p.evaluate((a) => window.renderRoom(a), o)).split(",")[1], "base64"));
    if (!test) {
      execFileSync("python3", ["-c", `import sys
from PIL import Image
i=Image.open(sys.argv[1]).convert("RGB"); b=sys.argv[1][:-4]
i.save(b+".webp",quality=84,method=6)
i.resize((i.width//2,i.height//2),Image.LANCZOS).save(b+"-s.webp",quality=82,method=6)`, png]); fs.unlinkSync(png);
    }
    console.log(j.name, ((Date.now() - t) / 1000).toFixed(0) + "s");
  }
  await b.close(); process.exit(0);
});
