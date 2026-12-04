#!/usr/bin/env node
// Builds the plain, no-JavaScript list pages from the data in index.html.
//
//   node build-pages.js                 build for today (Eastern time)
//   node build-pages.js --date=2026-12-09
//
// It only READS index.html. It writes one folder per page (dc/, free/, ...),
// plus sitemap.xml, and prints a page-weight report for index.html.
// Run it after every data change, before the push.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), zlib = require("zlib");

const ROOT = __dirname;
const WINDOW_DAYS = 14;      // area pages list this many days ahead
const BUDGET_GZIP_KB = 500;  // warn when index.html grows past this (it was 427 KB on Dec 4, 2026)

const PAGES = [
  { slug: "this-weekend", kind: "weekend", nav: "This weekend", h1: "Things to do in the DMV this weekend" },
  { slug: "free", kind: "free", nav: "Free this week", h1: "Free things to do in the DMV this week" },
  { slug: "dc", area: "dc", nav: "DC", h1: "Things to do in Washington, DC" },
  { slug: "arlington-alexandria", area: "aa", nav: "Arlington & Alexandria", h1: "Things to do in Arlington & Alexandria" },
  { slug: "rockville-bethesda", area: "rb", nav: "Rockville & Bethesda", h1: "Things to do in Rockville, Bethesda & Montgomery County" },
  { slug: "tysons-fairfax", area: "ty", nav: "Tysons & Fairfax", h1: "Things to do in Tysons & Fairfax" },
  { slug: "prince-georges", area: "pg", nav: "Prince George’s", h1: "Things to do in Prince George’s County" },
  { slug: "reston-dulles", area: "du", nav: "Reston & Dulles", h1: "Things to do in Reston, Dulles & Loudoun" },
  { slug: "baltimore-howard", area: "bh", nav: "Baltimore & Howard", h1: "Things to do in Baltimore & Howard County" },
  { slug: "annapolis", area: "an", nav: "Annapolis", h1: "Things to do in Annapolis" },
  { slug: "frederick", area: "fr", nav: "Frederick", h1: "Things to do in Frederick" },
];

// ---------- read the data out of index.html ----------
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const a = html.indexOf("<script>\nconst P ="), b = html.indexOf("\nconst SITE=");
if (a < 0 || b < 0) fail("Could not find the data block in index.html (looked for '<script>\\nconst P =' and 'const SITE=').");
const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : stub), apply: () => stub, construct: () => stub });
const ctx = {
  __out: null, console,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  document: stub, window: stub, navigator: {},
  location: { hash: "", protocol: "https:", hostname: "", origin: "", pathname: "" },
};
vm.createContext(ctx);
try {
  vm.runInContext(html.slice(a + 8, b) + "\n;__out={ITEMS,ANYTIME,RESTAURANTS,DROPS,MOVIES,priceStr,timeStr,isFree,townOf,areasOf,P,iso};", ctx, { timeout: 10000 });
} catch (e) { fail("The data in index.html did not load: " + e.message); }
const D = ctx.__out;
if (!D || !Array.isArray(D.ITEMS) || !D.ITEMS.length) fail("No events found in index.html.");

const SITE = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
if (!SITE) fail("No canonical link in index.html.");
const CHECKED = (html.match(/Checked ([A-Z][a-z]+ \d{1,2}, \d{4})/) || [])[1] || "";

// ---------- dates ----------
const argDate = (process.argv.find(x => x.startsWith("--date=")) || "").slice(7);
const TODAY = argDate || new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(TODAY)) fail("Bad --date, use YYYY-MM-DD.");
const addDays = (k, n) => { const d = D.P(k); return D.iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
const range = (k, n) => Array.from({ length: n }, (_, i) => addDays(k, i));
const DOWF = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLong = k => { const d = D.P(k); return `${DOWF[d.getDay()]}, ${MS[d.getMonth()]} ${d.getDate()}`; };
const dayShort = k => { const d = D.P(k); return `${DOWF[d.getDay()].slice(0, 3)} ${MS[d.getMonth()]} ${d.getDate()}`; };
function weekendKeys() { // Fri-Sun, starting today if the weekend has begun
  const dow = D.P(TODAY).getDay();
  if (dow === 0) return [TODAY];
  if (dow >= 5) return range(TODAY, 8 - dow);
  return range(addDays(TODAY, 5 - dow), 3);
}

// ---------- helpers ----------
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const firstSentence = t => { const m = String(t || "").match(/^.+?[.!?](?=\s|$)/); return m ? m[0] : String(t || ""); };
const price = (it, k) => (it.est ? "Est. " : "") + D.priceStr(it, k);
function startMinutes(t) { // rough start time, only used to order a day's list
  const s = String(t || "").toLowerCase();
  if (/^noon/.test(s)) return 720;
  const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!m) return 720;
  let h = +m[1]; const min = +(m[2] || 0);
  let ap = m[3];
  if (!ap) { const rest = s.slice(m.index + m[0].length); const n = rest.match(/am|pm|noon/); ap = n ? (n[0] === "noon" ? "am" : n[0]) : (h < 8 || h === 12 ? "pm" : "am"); }
  if (h === 12) h = 0;
  return (ap === "pm" ? h + 12 : h) * 60 + min;
}
const inArea = (it, area) => { const x = D.areasOf(it); return x.includes("*") || x.includes(area); };
const link = (it, k) => `../#e=${encodeURIComponent(it.id)}&amp;d=${k}`;

function entry(it, k, note) {
  const meta = [D.townOf(it), note || D.timeStr(it, k), price(it, k)].filter(Boolean).map(esc).join(" · ");
  return `<li><a href="${link(it, k)}">${esc(it.t)}</a><span class="m">${meta}</span><p>${esc(firstSentence(it.why || it.n))}</p></li>`;
}

function eventLd(it, k) {
  const up = it.days.filter(x => x >= TODAY);
  const o = {
    "@type": "Event", name: it.t, startDate: k, endDate: up[up.length - 1] || k,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: String(it.w || D.townOf(it)).split(",")[0], address: it.w || D.townOf(it) },
    description: firstSentence(it.why || it.n),
    url: SITE + "#e=" + encodeURIComponent(it.id) + "&d=" + k,
  };
  if (it.img) o.image = it.img;
  if (D.isFree(it)) o.isAccessibleForFree = true;
  const p = !it.est && String(D.priceStr(it, k)).match(/^\$(\d+(?:\.\d{1,2})?)/);
  if (D.isFree(it) || p) o.offers = { "@type": "Offer", price: p ? p[1] : "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: it.u || o.url };
  return o;
}

const CSS = `:root{--bg:#F1F4F2;--surface:#fff;--ink:#1D2125;--muted:#5F6368;--line:#DCE3DF;--green:#2E5B53;--gold:#946F31}
@media(prefers-color-scheme:dark){:root{--bg:#111416;--surface:#181C1F;--ink:#ECE9E2;--muted:#A3A8AC;--line:#2A3034;--green:#8DBDB1;--gold:#D2AE6E}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15.5px/1.55 "Public Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{max-width:760px;margin:0 auto;padding:16px 20px 56px}a{color:var(--green);text-underline-offset:3px}
.b{display:inline-flex;align-items:center;gap:8px;min-height:44px;color:var(--ink);font-weight:700;text-decoration:none}.b svg{width:30px;height:30px}
h1,h2{font-family:"Bricolage Grotesque","Public Sans",ui-sans-serif,sans-serif;letter-spacing:-.025em;line-height:1.05}
h1{font-size:clamp(1.9rem,6vw,2.7rem);font-weight:800;margin:18px 0 10px}h2{font-size:1.3rem;margin:34px 0 4px}
.lede{color:var(--muted);margin:0 0 16px;max-width:60ch}.c{color:var(--gold);font-size:.86rem;margin:0 0 8px}
.go{display:inline-block;padding:11px 18px;border-radius:12px;background:var(--green);color:var(--bg);font-weight:600;text-decoration:none}
ul{list-style:none;margin:0;padding:0}li{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0}
li a{font-weight:700;font-size:1.02rem;color:var(--ink)}.m{display:block;color:var(--muted);font-size:.9rem;margin-top:2px}li p{margin:6px 0 0;font-size:.93rem}
nav{margin-top:40px;padding-top:18px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:0 16px}nav b{flex:0 0 100%}nav a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
footer{margin-top:20px;color:var(--muted);font-size:.8rem}`;
const MARK = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#2E5B53"/><rect x="11" y="17" width="44" height="40" rx="7" fill="#132823" opacity=".45"/><rect x="10" y="15" width="44" height="40" rx="7" fill="#F6F4EF"/><path d="M10 22a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v6H10z" fill="#C8553D"/><text x="32" y="49" text-anchor="middle" font-family="'Instrument Serif',Georgia,serif" font-size="21" fill="#1D2125">DMV</text><rect x="19.5" y="9.5" width="5" height="11" rx="2.5" fill="#C9D3DA"/><rect x="39.5" y="9.5" width="5" height="11" rx="2.5" fill="#C9D3DA"/></svg>`;

function buildPage(pg) {
  const keys = pg.kind === "weekend" ? weekendKeys() : range(TODAY, pg.kind === "free" ? 7 : WINDOW_DAYS);
  const ok = it => (pg.area ? inArea(it, pg.area) : true) && (pg.kind === "free" ? D.isFree(it) : true);
  const pool = D.ITEMS.filter(it => ok(it) && it.days.some(k => keys.includes(k)));
  // Something that runs most of the window is listed once, not once per day.
  const need = keys.length <= 3 ? keys.length : 6;
  const longRun = keys.length > 1 ? pool.filter(it => it.days.filter(k => keys.includes(k)).length >= need) : [];
  const dated = pool.filter(it => !longRun.includes(it));

  let body = "", shown = 0;
  for (const k of keys) {
    const list = dated.filter(it => it.days.includes(k)).sort((x, y) => startMinutes(D.timeStr(x, k)) - startMinutes(D.timeStr(y, k)) || x.t.localeCompare(y.t));
    if (!list.length) continue;
    shown += list.length;
    body += `<section data-day="${k}"><h2>${dayLong(k)}</h2><ul>${list.map(it => entry(it, k)).join("")}</ul></section>\n`;
  }
  if (longRun.length) {
    const first = it => it.days.find(k => keys.includes(k));
    body += `<section><h2>${keys.length <= 3 ? "On all weekend" : "On most days"}</h2><ul>${longRun.sort((x, y) => x.t.localeCompare(y.t)).map(it => {
      const k = first(it), last = it.days[it.days.length - 1];
      return entry(it, k, `${D.timeStr(it)}, through ${dayShort(last).slice(4)}`);
    }).join("")}</ul></section>\n`;
  }
  const total = pool.length;
  const span = keys.length > 1 ? `${dayShort(keys[0])} to ${dayShort(keys[keys.length - 1])}` : dayLong(keys[0]);
  const title = `${pg.h1}${pg.area ? " this week" : ""} | DMV Tonight`;
  const desc = `${total} ${pg.kind === "free" ? "free " : ""}events ${pg.area ? "around " + pg.nav.replace("’", "'") : "around DC, Maryland and Virginia"}, ${span}, each with a real time and price. Checked by hand every week.`;
  const url = SITE + pg.slug + "/";
  const home = pg.area ? `../#area=${pg.area}&amp;every=1` : pg.kind === "free" ? "../#free=1" : "../";
  const seen = new Set(), ld = [];
  for (const it of pool) { if (seen.has(it.id)) continue; seen.add(it.id); ld.push(eventLd(it, it.days.find(k => keys.includes(k)))); }
  const nav = PAGES.filter(p => p.slug !== pg.slug).map(p => `<a href="../${p.slug}/">${esc(p.nav)}</a>`).join("");

  const out = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="../favicon.svg?v=4" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png?v=4">
<link rel="manifest" href="../manifest.webmanifest">
<meta name="theme-color" content="#F1F4F2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111416" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DMV Tonight">
<meta property="og:title" content="${esc(pg.h1)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png?v=4">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Public+Sans:wght@400;600;700&family=Instrument+Serif&display=swap" rel="stylesheet">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>
</head>
<body>
<div class="w">
<a class="b" href="../">${MARK}<span>DMV Tonight</span></a>
<h1>${esc(pg.h1)}</h1>
<p class="lede">${total} ${pg.kind === "free" ? "free " : ""}events, ${span}. Every one has a confirmed time and price.</p>
${CHECKED ? `<p class="c">Checked ${esc(CHECKED)}</p>` : ""}
<p><a class="go" href="${home}">Open the full calendar: photos, map and forecast</a></p>
${body || "<p>Nothing confirmed for these days yet.</p>"}
<nav aria-label="More lists"><b>More lists</b><a href="../">Full calendar</a>${nav}</nav>
<footer>Times and prices come from each venue’s own site and are re-checked every week. <a href="https://www.instagram.com/dmvactivitiestonight/">@dmvactivitiestonight on Instagram</a></footer>
</div>
<script>(function(){var d=new Date(),t=d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);document.querySelectorAll("section[data-day]").forEach(function(s){if(s.dataset.day<t)s.hidden=true;});})();</script>
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, pg.slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, pg.slug, "index.html"), out);
  return { slug: pg.slug, events: total, kb: Math.round(Buffer.byteLength(out) / 1024), gz: Math.round(zlib.gzipSync(out).length / 1024) };
}

// ---------- build ----------
const built = PAGES.map(buildPage);
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [SITE, ...PAGES.map(p => SITE + p.slug + "/")].map(u => `  <url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join("\n") + `\n</urlset>\n`);

console.log(`Built for ${TODAY} (site: ${SITE})`);
for (const r of built) console.log(`  ${(r.slug + "/").padEnd(24)} ${String(r.events).padStart(4)} events  ${String(r.kb).padStart(4)} KB (${r.gz} KB gzipped)`);
console.log("  sitemap.xml");

// ---------- page-weight report for index.html ----------
const gzKb = Math.round(zlib.gzipSync(html).length / 1024);
const blockKb = name => { const i = html.indexOf("\nconst " + name + "=["); if (i < 0) return 0; const j = html.indexOf("\n];", i); return Math.round((j - i) / 1024); };
const past = D.ITEMS.filter(it => !it.days.some(k => k >= TODAY));
const pastKb = Math.round(past.reduce((n, it) => n + JSON.stringify(it).length, 0) / 1024);
console.log(`\nindex.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB, ${gzKb} KB gzipped (budget ${BUDGET_GZIP_KB} KB)`);
console.log("  " + ["ITEMS", "RESTAURANTS", "ANYTIME", "DROPS", "MOVIES"].map(n => `${n} ${blockKb(n)} KB`).join(" · "));
console.log(`  ${D.ITEMS.length} events, ${past.length} already over (${pastKb} KB that could be removed)`);
if (gzKb > BUDGET_GZIP_KB) console.log(`  WARNING: over budget by ${gzKb - BUDGET_GZIP_KB} KB. Remove finished events, or see "Page weight" in WEEKLY-CHECKLIST.md.`);

function fail(msg) { console.error("build-pages: " + msg); process.exit(1); }
