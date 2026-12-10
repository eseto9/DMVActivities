#!/usr/bin/env node
// Makes the published copy of the site lighter. Runs on GitHub (publish.yml) just before the site is
// published, never on the laptop, and never commits anything.
//
// index.html stays the one file the nightly research and the Instagram builder edit and read. This script
// only changes the copy that visitors download:
//   data/core.json   restaurants, deals, menu drops, places, movies, updates, and the events of the next 14 days
//   data/later.json  every other event (further out, and past ones for the Saved list)
//   app.js           the page's code, moved out of index.html so browsers can keep it between visits
//   photos           each photo saved by tools/save_photos.py loads from photos/ instead of its original site
//                    (the original stays in isrc as a fallback); Commons photos get their credit line (icr, icl)
// index.html keeps the page itself plus a small loader. The loader fetches core.json and app.js, starts the
// page, then fetches later.json and adds those events in. A shared link to a later event waits for both.
//
// usage: node tools/split-data.js --out <folder>
//   Reads index.html from this checkout and writes index.html, app.js and data/ into <folder>.
//   In publish.yml <folder> is "." (the workflow's own throwaway checkout).
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");

const ROOT = path.dirname(__dirname);
const oi = process.argv.indexOf("--out");
if (oi < 0 || !process.argv[oi + 1]) { console.error("usage: node tools/split-data.js --out <folder>"); process.exit(2); }
const OUT = path.resolve(process.argv[oi + 1]);
const DAYS = 14;
const fail = m => { console.error("split-data: " + m); process.exit(1); };

let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/\r\n/g, "\n");

// ---------- 1. the page's main script ----------
const sStart = html.indexOf("<script>\nconst P =");
if (sStart < 0) fail("could not find the main script (looked for '<script>\\nconst P =').");
const sEnd = html.indexOf("</script>", sStart);
let code = html.slice(sStart + "<script>".length, sEnd);

// ---------- 2. find each data list in the code ----------
// End of a [ ... ] literal starting at i, skipping over strings and comments.
function matchEnd(src, i) {
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++;
    } else if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) return -1; }
    else if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 1; if (i <= 0) return -1; }
    else if (c === "[" || c === "{" || c === "(") depth++;
    else if (c === "]" || c === "}" || c === ")") { if (--depth === 0) return i + 1; }
  }
  return -1;
}
const NAMES = ["DEALS", "DROPS", "ITEMS", "ANYTIME", "MOVIES", "RESTAURANTS", "UPDATES"];
const spans = NAMES.map(n => {
  const m = new RegExp("\\nconst " + n + "\\s*=\\s*\\[").exec(code);
  if (!m) fail(`could not find 'const ${n}=[' in the main script.`);
  const a = m.index + m[0].length - 1, b = matchEnd(code, a);
  if (b < 0) fail(`could not find where ${n} ends.`);
  return { n, a, b };
});

// ---------- 3. work out their values the same way a browser would ----------
// Run the code up to the end of the last data list with a stub page, the way build-pages.js does.
const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : stub), apply: () => stub, construct: () => stub });
const ctx = {
  __out: null, console: { log() {}, warn() {}, error() {} },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  document: stub, window: stub, navigator: {}, history: stub, addEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {},
  location: { hash: "", protocol: "https:", hostname: "", origin: "", pathname: "", search: "" },
};
vm.createContext(ctx);
let D;
try {
  // UPDATES sits after code that touches the page, so read it on its own (it is a plain list).
  const upd = spans.find(s => s.n === "UPDATES");
  const head = NAMES.filter(n => n !== "UPDATES");
  const cut = Math.max(...spans.filter(s => s.n !== "UPDATES").map(s => s.b));
  vm.runInContext(code.slice(0, code.indexOf("\n", cut)) + `\n;__out={${head.join(",")}};`, ctx, { timeout: 20000 });
  D = ctx.__out;
  D.UPDATES = vm.runInNewContext("(" + code.slice(upd.a, upd.b) + ")", {}, { timeout: 5000 });
} catch (e) { fail("the data did not load: " + e.message); }
for (const n of NAMES) if (!Array.isArray(D[n])) fail(n + " is not a list.");
if (!D.ITEMS.length) fail("no events found.");
D = JSON.parse(JSON.stringify(D)); // plain copies, exactly what the browser will get back from JSON

// ---------- 3b. saved photo copies (photos/, from the "photos" branch) and photo credits ----------
const { loadPhotos, usePhotos } = require("./photos-lib.js");
const PHOTOS = loadPhotos(ROOT);
const nPhotos = usePhotos(D, PHOTOS);

// ---------- 4. events of the next 14 days (Eastern time) go in core, the rest in later ----------
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const endD = new Date(today + "T12:00:00Z"); endD.setUTCDate(endD.getUTCDate() + DAYS - 1);
const end = endD.toISOString().slice(0, 10);
const soon = [], later = [];
for (const it of D.ITEMS) (it.days.some(k => k >= today && k <= end) ? soon : later).push(it);
const core = { ...D, ITEMS: soon };
const coreJson = JSON.stringify(core), laterJson = JSON.stringify({ ITEMS: later });

// ---------- 5. rewrite the code and the page ----------
for (const s of [...spans].sort((x, y) => y.a - x.a)) code = code.slice(0, s.a) + "__D." + s.n + code.slice(s.b);
const ver = t => crypto.createHash("sha256").update(t).digest("hex").slice(0, 10);
const vCore = ver(coreJson), vLater = ver(laterJson), vApp = ver(code);

const loader = `<script>
// Loads the listings and the page's code (tools/split-data.js wrote this on publish).
(function(){
  var CORE="data/core.json?v=${vCore}",LATER="data/later.json?v=${vLater}",APP="app.js?v=${vApp}";
  function get(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+" "+r.status);return r.json();});}
  var core=get(CORE),laterP=null;
  function later(){return laterP||(laterP=get(LATER));}
  function addLater(d){var have=new Set(ITEMS.map(function(x){return x.id;}));d.ITEMS.forEach(function(x){if(!have.has(x.id))ITEMS.push(x);});window.__dmvAll=true;}
  function oops(){var m=document.getElementById("loadFail");if(m){m.hidden=false;return;}
    m=document.createElement("p");m.id="loadFail";m.setAttribute("role","alert");m.style.cssText="margin:24px auto;max-width:520px;padding:16px;text-align:center;font:16px/1.4 system-ui,sans-serif";
    m.innerHTML='The listings didn\\u2019t load. <button type="button" style="font:inherit;text-decoration:underline;background:none;border:0;color:inherit;cursor:pointer">Try again</button>';
    m.querySelector("button").onclick=function(){location.reload();};(document.querySelector("main")||document.body).prepend(m);}
  // A shared link to one event: if it isn't in the next two weeks, wait for the rest before opening.
  var id="";try{id=new URLSearchParams(location.hash.slice(1)).get("e")||"";}catch(x){}
  core.then(function(c){
    var wait=id&&!c.ITEMS.some(function(x){return x.id===id;});
    return (wait?later().then(function(l){c.ITEMS=c.ITEMS.concat(l.ITEMS);return c;},function(){return c;}):Promise.resolve(c));
  }).then(function(c){
    window.__D=c;var s=document.createElement("script");s.src=APP;
    s.onload=function(){if(window.__dmvAll)return;later().then(function(l){if(window.__dmvAll)return;addLater(l);try{render();}catch(x){}}).catch(function(){});};
    s.onerror=oops;document.body.appendChild(s);
    if(c.ITEMS.length>${soon.length})window.__dmvAll=true;
  }).catch(oops);
})();
</script>`;
html = html.slice(0, sStart) + loader + html.slice(sEnd + "</script>".length);
// Start downloading the code and the listings while the page itself is still arriving.
const pre = `<link rel="preload" href="data/core.json?v=${vCore}" as="fetch" crossorigin>\n<link rel="preload" href="app.js?v=${vApp}" as="script">\n`;
const hi = html.indexOf("</head>");
if (hi < 0) fail("no </head> in index.html.");
html = html.slice(0, hi) + pre + html.slice(hi);

fs.mkdirSync(path.join(OUT, "data"), { recursive: true });
fs.writeFileSync(path.join(OUT, "data", "core.json"), coreJson);
fs.writeFileSync(path.join(OUT, "data", "later.json"), laterJson);
fs.writeFileSync(path.join(OUT, "app.js"), code);
fs.writeFileSync(path.join(OUT, "index.html"), html);

const zlib = require("zlib"), kb = t => Math.round(Buffer.byteLength(t) / 1024), gz = t => Math.round(zlib.gzipSync(t).length / 1024);
console.log(`split-data: ${nPhotos} photos use the saved copy (${PHOTOS.size} saved)`);
console.log(`split-data: events ${soon.length} in the next ${DAYS} days (through ${end}), ${later.length} later or past`);
console.log(`  index.html ${kb(html)} KB (${gz(html)} KB gzipped) · app.js ${kb(code)} KB (${gz(code)}) · core.json ${kb(coreJson)} KB (${gz(coreJson)}) · later.json ${kb(laterJson)} KB (${gz(laterJson)})`);
