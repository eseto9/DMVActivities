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
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/\r\n/g, "\n"); // Windows checkouts have CRLF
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

const CSS = `:root{--bg:#F1F4F2;--surface:#fff;--ink:#1D2125;--muted:#5F6368;--line:#DCE3DF;--green:#2E5B53;--gold:#7A5A22} /* gold was #946F31: 4.1:1 on the page colour, under WCAG AA */
@media(prefers-color-scheme:dark){:root{--bg:#111416;--surface:#181C1F;--ink:#ECE9E2;--muted:#A3A8AC;--line:#2A3034;--green:#8DBDB1;--gold:#D2AE6E}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15.5px/1.55 "Public Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{max-width:760px;margin:0 auto;padding:16px 20px 56px}a{color:var(--green);text-underline-offset:3px}
.b{display:inline-flex;align-items:center;gap:8px;min-height:44px;color:var(--ink);font-weight:700;text-decoration:none}.b svg{width:30px;height:30px}.b em{font-style:normal;color:#FF5A4E}.b small{margin-left:3px;padding:2px 5px 1px;border-radius:5px;background:#1F2A44;color:#FFF6EC;font-size:.62em;letter-spacing:.12em;vertical-align:.18em}
h1,h2{font-family:"Bricolage Grotesque","Public Sans",ui-sans-serif,sans-serif;letter-spacing:-.025em;line-height:1.05}
h1{font-size:clamp(1.9rem,6vw,2.7rem);font-weight:800;margin:18px 0 10px}h2{font-size:1.3rem;margin:34px 0 4px}
.lede{color:var(--muted);margin:0 0 16px;max-width:60ch}.c{color:var(--gold);font-size:.86rem;margin:0 0 8px}
.go{display:inline-block;padding:11px 18px;border-radius:12px;background:var(--green);color:var(--bg);font-weight:600;text-decoration:none}
ul{list-style:none;margin:0;padding:0}li{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0}
li a{font-weight:700;font-size:1.02rem;color:var(--ink)}.m{display:block;color:var(--muted);font-size:.9rem;margin-top:2px}li p{margin:6px 0 0;font-size:.93rem}
nav{margin-top:40px;padding-top:18px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:0 16px}nav b{flex:0 0 100%}nav a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
footer{margin-top:20px;color:var(--muted);font-size:.8rem}`;
const MARK = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1F2A44"/><rect x="18" y="18" width="31" height="39" rx="2" fill="#C9D1DC" transform="rotate(7 33 37)"/><g transform="rotate(-7 31 37)"><rect x="14" y="17" width="31" height="39" rx="2" fill="#FFFFFF"/><rect x="18" y="30" width="23" height="7" rx="1.5" fill="#FF5A4E"/><rect x="18" y="42" width="21" height="3" rx="1.5" fill="#1F2A44"/><rect x="18" y="48" width="15" height="3" rx="1.5" fill="#1F2A44" opacity=".35"/></g><g transform="translate(37 22) rotate(28) scale(.82)" fill="#FF5A4E"><rect x="-2" y="-30" width="4" height="20" rx="2"/><path d="M-2 -13 L-7.5 -8 V-3 H7.5 V-8 L2 -13 Z"/><rect x="-7.5" y="-4" width="3.4" height="7" rx="1.2"/><rect x="-1.7" y="-4" width="3.4" height="7" rx="1.2"/><rect x="4.1" y="-4" width="3.4" height="7" rx="1.2"/><rect x="-8.5" y="2.6" width="17" height="1.6" rx=".8" fill="#1F2A44" opacity=".45"/></g></svg>`;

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
  const title = `${pg.h1}${pg.area ? " this week" : ""} | Flyer & Fork DMV`;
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
<link rel="icon" href="../favicon.svg?v=5" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png?v=5">
<link rel="manifest" href="../manifest.webmanifest">
<meta name="theme-color" content="#F1F4F2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111416" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Flyer &amp; Fork DMV">
<meta property="og:title" content="${esc(pg.h1)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png?v=5">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Public+Sans:wght@400;600;700&family=Instrument+Serif&display=swap" rel="stylesheet">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>
</head>
<body>
<div class="w">
<a class="b" href="../">${MARK}<span>Flyer <em>&amp;</em> Fork <small>DMV</small></span></a>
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


// ================= more pages (Dec 7, 2026): one page per event, per town, guides, and the About pages =================
// Event pages  e/<id>/        every event still to come (Google can show each one on its own)
// Town pages   t/<town>/      towns with 3+ events in the next 14 days
// Guides       g/<slug>/      evergreen lists rebuilt from the data (GUIDES below)
// Info pages   about/ privacy/ submit/
// visit counts: the same GoatCounter code as index.html (empty = off)
const GC = (html.match(/const GC_CODE="([a-z0-9-]*)"/) || [])[1] || "";
const IG = "https://www.instagram.com/dmvactivitiestonight/", IG_DM = "https://ig.me/m/dmvactivitiestonight";
// A saved copy of the photo when publishing (photos/, from the "photos" branch: tools/save_photos.py), else the original.
const { loadPhotos, creditFor } = require("./tools/photos-lib.js");
const PHOTOS = loadPhotos(__dirname);
const imgOf = (u, w) => !u ? "" : PHOTOS.has(u) ? SITE + (w <= 520 ? PHOTOS.get(u).small : PHOTOS.get(u).file) : /upload\.wikimedia\.org/.test(u) ? u : "https://wsrv.nl/?url=" + encodeURIComponent(u) + "&w=" + w + "&output=webp";
const creditHtml = it => { const c = creditFor(it.img, PHOTOS.get(it.img), it); return c ? `<p class="pcred">${c.link ? `<a href="${esc(c.link)}" rel="noopener">${esc(c.text)}</a>` : esc(c.text)}</p>` : ""; };
const slugify = s => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const upcoming = it => it.days.filter(k => k >= TODAY);
const CATN = { holiday: "Holiday & lights", food: "Food & drink", family: "Family & kids", fitness: "Fitness & wellness", culture: "Culture", outdoors: "Outdoors", class: "Classes", sports: "Wizards & Capitals", volunteer: "Volunteer" };
const FOOT = up => `<footer>Times and prices come from each venue’s own site and are re-checked every week. <a href="${up}about/">About</a> · <a href="${up}submit/">Submit an event</a> · <a href="${up}privacy/">Privacy</a> · <a href="${IG}">@dmvactivitiestonight</a></footer>`;
const EXTRA_CSS = `.hero{display:block;max-width:100%;width:auto;height:auto;max-height:460px;border-radius:16px;border:1px solid var(--line);background:var(--surface);margin:6px 0 14px} /* whole photo, never cropped */
.pcred{margin:-8px 0 14px;font-size:12px;color:var(--muted)}.pcred a{color:inherit}
.facts{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:6px 14px;margin:12px 0}.facts p{margin:8px 0}.facts b{display:inline-block;min-width:4.5em;color:var(--muted);font-weight:600}
.dates{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0;padding:0}.dates span{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:3px 10px;font-size:.86rem}
.row{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.go2{display:inline-block;padding:11px 18px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:600;text-decoration:none}
.tag{display:inline-block;font-size:.78rem;font-weight:700;color:var(--gold);margin-right:8px}.prose p{max-width:62ch}.prose h2{margin-top:26px}`;

function shell({ up, title, desc, url, h1, img, ld, body, robots }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${robots ? `<meta name="robots" content="${robots}">\n` : ""}<link rel="icon" href="${up}favicon.svg?v=5" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}apple-touch-icon.png?v=5">
<link rel="manifest" href="${up}manifest.webmanifest">
<meta name="theme-color" content="#F1F4F2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111416" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Flyer &amp; Fork DMV">
<meta property="og:title" content="${esc(h1)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(img || SITE + "og.png?v=5")}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Public+Sans:wght@400;600;700&family=Instrument+Serif&display=swap" rel="stylesheet">
<style>${CSS}\n${EXTRA_CSS}</style>
${GC ? `<script async data-goatcounter="https://${GC}.goatcounter.com/count" src="https://gc.zgo.at/count.js"></script>
` : ""}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n` : ""}</head>
<body>
<div class="w">
<a class="b" href="${up}">${MARK}<span>Flyer <em>&amp;</em> Fork <small>DMV</small></span></a>
${body}
${FOOT(up)}
</div>
<script>(function(){var d=new Date(),t=d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);document.querySelectorAll("[data-day]").forEach(function(s){if(s.dataset.day<t)s.hidden=true;});})();</script>
</body>
</html>
`;
}
function writePage(dir, out) { fs.mkdirSync(path.join(ROOT, dir), { recursive: true }); fs.writeFileSync(path.join(ROOT, dir, "index.html"), out); }
// remove pages for events or towns that are gone, so old URLs don't keep showing past things
function prune(dir, keep) {
  const d = path.join(ROOT, dir); if (!fs.existsSync(d)) return;
  for (const n of fs.readdirSync(d)) if (!keep.has(n)) fs.rmSync(path.join(d, n), { recursive: true, force: true });
}
const evUrl = it => SITE + "e/" + encodeURIComponent(it.id) + "/";
const entryUp = (up, it, k, note) => {
  const meta = [D.townOf(it), note || D.timeStr(it, k), price(it, k)].filter(Boolean).map(esc).join(" · ");
  return `<li data-day="${it.days[it.days.length - 1]}"><a href="${up}e/${encodeURIComponent(it.id)}/">${esc(it.t)}</a><span class="m">${meta}</span><p>${esc(firstSentence(it.why || it.n))}</p></li>`;
};

// ---------- one page per upcoming event ----------
function buildEvents() {
  const list = D.ITEMS.filter(it => upcoming(it).length && it.id && /^[\w-]+$/.test(it.id));
  for (const it of list) {
    const up = "../../", ds = upcoming(it), k = ds[0], town = D.townOf(it);
    const when = ds.length === 1 ? dayLong(k) : `${ds.length} dates, ${dayShort(ds[0])} to ${dayShort(ds[ds.length - 1])}`;
    const desc = `${it.t}: ${when}${D.timeStr(it, k) ? ", " + D.timeStr(it, k) : ""}, ${town}. ${price(it, k)}. ${firstSentence(it.why || it.n)}`.slice(0, 300);
    const same = D.ITEMS.filter(x => x !== it && upcoming(x).length && D.townOf(x) === town && x.days.some(d => d >= TODAY && d <= addDays(TODAY, 13))).slice(0, 5);
    const body = `<p class="c"><span class="tag">${esc(CATN[it.c] || "Event")}</span>${esc(town)}</p>
<h1>${esc(it.t)}</h1>
${it.img ? `<img class="hero" src="${esc(imgOf(it.img, 960))}" alt="" loading="eager" referrerpolicy="no-referrer">${creditHtml(it)}` : ""}
<div class="prose"><p>${esc(it.why || it.n || "")}</p></div>
<div class="facts">
<p><b>When</b> ${esc(when)}</p>
${it.tfull || D.timeStr(it, k) ? `<p><b>Time</b> ${esc(it.tfull || D.timeStr(it, k))}</p>` : ""}
<p><b>Price</b> ${esc(price(it, k))}</p>
${it.w ? `<p><b>Where</b> <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(it.w)}">${esc(it.w)}</a></p>` : ""}
${ds.length > 1 && ds.length <= 12 ? `<div class="dates">${ds.map(d => `<span data-day="${d}">${dayShort(d)}</span>`).join("")}</div>` : ""}
</div>
<div class="row"><a class="go" href="${up}#e=${encodeURIComponent(it.id)}&amp;d=${k}">Open in Flyer &amp; Fork</a>${it.u ? `<a class="go2" href="${esc(it.u)}" rel="noopener">Event website</a>` : ""}</div>
<p class="m">Something wrong (time, price, sold out, cancelled)? <a href="${IG_DM}">Tell us on Instagram</a>.</p>
${same.length ? `<h2>More in ${esc(town.split(",")[0])}</h2><ul>${same.map(x => entryUp(up, x, upcoming(x)[0])).join("")}</ul>` : ""}
<nav aria-label="More lists"><b>More</b><a href="${up}">Full calendar</a><a href="${up}this-weekend/">This weekend</a>${townPages.has(town) ? `<a href="${up}t/${townPages.get(town)}/">${esc(town.split(",")[0])} this week</a>` : ""}${GUIDES.map(g => `<a href="${up}g/${g.slug}/">${esc(g.nav)}</a>`).join("")}</nav>`;
    writePage(path.join("e", it.id), shell({ up, title: `${it.t} (${town}) | Flyer & Fork DMV`, desc, url: evUrl(it), h1: it.t, img: it.img ? imgOf(it.img, 1200) : "", ld: { "@context": "https://schema.org", ...eventLdFor(it, k) }, body }));
  }
  prune("e", new Set(list.map(it => it.id)));
  return list.map(evUrl);
}
function eventLdFor(it, k) { const o = eventLd(it, k); o.url = evUrl(it); if (it.img) o.image = imgOf(it.img, 1200); return o; }

// ---------- one page per town ----------
const townPages = new Map();
function planTowns() {
  const keys = range(TODAY, WINDOW_DAYS), n = new Map();
  for (const it of D.ITEMS) if (it.days.some(k => keys.includes(k))) { const t = D.townOf(it); if (t) n.set(t, (n.get(t) || 0) + 1); }
  for (const [t, c] of n) if (c >= 3) townPages.set(t, slugify(t));
}
function buildTowns() {
  const keys = range(TODAY, WINDOW_DAYS), urls = [];
  for (const [town, slug] of townPages) {
    const up = "../../", name = town.split(",")[0];
    const pool = D.ITEMS.filter(it => D.townOf(it) === town && it.days.some(k => keys.includes(k)));
    let body = "";
    for (const k of keys) {
      const l = pool.filter(it => it.days.includes(k)).sort((x, y) => startMinutes(D.timeStr(x, k)) - startMinutes(D.timeStr(y, k)) || x.t.localeCompare(y.t));
      if (l.length) body += `<section data-day="${k}"><h2>${dayLong(k)}</h2><ul>${l.map(it => entryUp(up, it, k)).join("")}</ul></section>\n`;
    }
    const others = [...townPages].filter(([t]) => t !== town).sort((a, b) => a[0].localeCompare(b[0]));
    const h1 = `Things to do in ${town} this week`;
    const desc = `${pool.length} events in ${town}, ${dayShort(keys[0])} to ${dayShort(keys[keys.length - 1])}, each with a real time and price. Checked by hand every week.`;
    writePage(path.join("t", slug), shell({ up, title: `${h1} | Flyer & Fork DMV`, desc, url: SITE + "t/" + slug + "/", h1,
      ld: { "@context": "https://schema.org", "@graph": pool.map(it => eventLdFor(it, it.days.find(k => keys.includes(k)))) },
      body: `<h1>${esc(h1)}</h1><p class="lede">${pool.length} events in the next two weeks. Every one has a confirmed time and price.</p>${CHECKED ? `<p class="c">Checked ${esc(CHECKED)}</p>` : ""}
<p><a class="go" href="${up}">Open the full calendar</a></p>
${body}<nav aria-label="Other towns"><b>Other towns</b>${others.map(([t, s]) => `<a href="${up}t/${s}/">${esc(t.split(",")[0])}</a>`).join("")}</nav>` }));
    urls.push(SITE + "t/" + slug + "/");
  }
  prune("t", new Set(townPages.values()));
  return urls;
}

// ---------- guides: evergreen lists rebuilt every day from the data ----------
const MONTH = MS[D.P(TODAY).getMonth()], YEAR = D.P(TODAY).getFullYear();
const GUIDES = [
  { slug: "holiday-lights", nav: "Holiday lights", h1: `Holiday lights and festive things to do in the DMV, ${YEAR}`, days: 60, ok: it => it.c === "holiday",
    intro: ["Light shows, holiday markets, train gardens and tree lightings across DC, Maryland and Virginia, from the free neighborhood displays to the timed-ticket garden walks.",
      "The big walk-through shows (Meadowlark, Brookside, Enchant, ICE!) sell timed tickets and the weekend evenings go first. Weeknights are calmer and often cheaper. Free displays don't need a ticket, but parking can fill up after dark."] },
  { slug: "free", nav: "Free this month", h1: "Free things to do in the DMV this month", days: 31, ok: it => D.isFree(it),
    intro: ["Every free event on the calendar for the next month: museums, festivals, tree lightings, outdoor movies, volunteer shifts and more.",
      "Free doesn't always mean walk in. Some of these ask you to RSVP or book a timed pass, and we say so next to the price."] },
  { slug: "rainy-day", nav: "Indoor & rainy-day", h1: "Indoor things to do in the DMV (rainy-day ideas)", days: 14, ok: it => !it.out && it.c !== "volunteer",
    intro: ["Everything indoors in the next two weeks, for days when the forecast turns. Classes, comedy, trivia, museums, markets under a roof and games.",
      "For the outdoor things, the main calendar shows the day's forecast and marks outdoor events when rain is likely."] },
  { slug: "family", nav: "Family & kids", h1: "Family and kids events in the DMV this month", days: 31, ok: it => it.c === "family",
    intro: ["Things to do with kids around DC, Maryland and Virginia over the next month: story times, Santa visits, hands-on museum days, kids' classes and family festivals.",
      "Ages and booking rules vary, so check the event page before you go. We list each one's real time and price."] },
  { slug: "fitness", nav: "Races & fitness", h1: "Races, fun runs, yoga and fitness events in the DMV", days: 45, ok: it => it.c === "fitness",
    intro: ["Upcoming 5Ks, fun runs, polar plunges, outdoor yoga and other fitness events around the region, with registration prices.",
      "Race prices usually go up closer to the day, so the price shown is the current one from the race's own site."] },
  { slug: "classes", nav: "Classes & workshops", h1: "Classes and workshops in the DMV: cooking, art and more", days: 31, ok: it => it.c === "class",
    intro: ["Cooking classes, art workshops, calligraphy, dance lessons and other hands-on classes around DC, Maryland and Virginia over the next month.",
      "Small classes fill up, so book early for weekend evenings."] },
];
function buildGuides() {
  const urls = [];
  for (const g of GUIDES) {
    const up = "../../", keys = range(TODAY, g.days);
    const pool = D.ITEMS.filter(it => g.ok(it) && it.days.some(k => keys.includes(k)));
    // something that runs for weeks is listed once with its date range; one-off dates go under their day
    const long = pool.filter(it => it.days.filter(k => keys.includes(k)).length >= 5);
    const dated = pool.filter(it => !long.includes(it));
    let body = "";
    if (long.length) body += `<section><h2>On most days</h2><ul>${long.sort((x, y) => (y.crowd || 0) - (x.crowd || 0)).map(it => { const ds = it.days.filter(k => keys.includes(k)); return entryUp(up, it, ds[0], `${D.timeStr(it)}, ${dayShort(ds[0]).slice(4)} to ${dayShort(it.days[it.days.length - 1]).slice(4)}`); }).join("")}</ul></section>\n`;
    for (const k of keys) {
      const l = dated.filter(it => it.days.includes(k)).sort((x, y) => startMinutes(D.timeStr(x, k)) - startMinutes(D.timeStr(y, k)) || x.t.localeCompare(y.t));
      if (l.length) body += `<section data-day="${k}"><h2>${dayLong(k)}</h2><ul>${l.map(it => entryUp(up, it, k)).join("")}</ul></section>\n`;
    }
    const desc = `${g.intro[0]} ${pool.length} events, checked by hand.`.slice(0, 300);
    writePage(path.join("g", g.slug), shell({ up, title: `${g.h1} | Flyer & Fork DMV`, desc, url: SITE + "g/" + g.slug + "/", h1: g.h1,
      ld: { "@context": "https://schema.org", "@graph": pool.slice(0, 60).map(it => eventLdFor(it, it.days.find(k => keys.includes(k)))) },
      body: `<h1>${esc(g.h1)}</h1><div class="prose">${g.intro.map(p => `<p>${esc(p)}</p>`).join("")}</div>${CHECKED ? `<p class="c">${pool.length} events · checked ${esc(CHECKED)}</p>` : ""}
${body || "<p>Nothing confirmed yet. Check back soon.</p>"}
<nav aria-label="More guides"><b>More guides</b><a href="${up}">Full calendar</a>${GUIDES.filter(x => x !== g).map(x => `<a href="${up}g/${x.slug}/">${esc(x.nav)}</a>`).join("")}</nav>` }));
    urls.push(SITE + "g/" + g.slug + "/");
  }
  return urls;
}

// ---------- About, Submit, Privacy ----------
function buildInfo() {
  const up = "../", nav = `<nav aria-label="More"><b>More</b><a href="${up}">Full calendar</a><a href="${up}about/">About</a><a href="${up}submit/">Submit an event</a><a href="${up}privacy/">Privacy</a></nav>`;
  const pages = [
    { slug: "about", h1: "About Flyer & Fork DMV", desc: "Flyer & Fork DMV is a free, hand-checked guide to things to do tonight and this week in DC, Maryland and Virginia.",
      body: `<p>Flyer &amp; Fork DMV is a free guide to what’s on tonight and this week around DC, Maryland and Virginia: food festivals, holiday lights, classes, comedy, trivia, family days, races, volunteer shifts and new restaurants.</p>
<h2>How we check</h2>
<p>Every event on the calendar has a confirmed date, a clock time and a price (or says it’s free). We take those from the venue’s or organizer’s own website or booking page, not from a news snippet, and we re-check the list every week. Things that are sold out or still “TBA” stay off until they’re real.</p>
<p>Restaurant openings and closings come from the restaurant itself or local news, with a link to the source. Places (things you can do any day) show the place’s own hours and prices.</p>
<h2>What we leave out</h2>
<p>We don’t list bar crawls and other drinking-first events, concerts or theater. We do list Wizards and Capitals home games.</p>
<h2>Something wrong?</h2>
<p>If a time, price or date is off, or something was cancelled or sold out, <a href="${IG_DM}">send us a message on Instagram</a> and we’ll fix it.</p>
<h2>Follow along</h2>
<p>Every day’s top picks go up on <a href="${IG}">@dmvactivitiestonight</a>.</p>` },
    { slug: "submit", h1: "Submit an event", desc: "Running an event in DC, Maryland or Virginia? Send it to Flyer & Fork DMV. Listing is free.",
      body: `<p>Running something in DC, Maryland or Virginia? Listing on Flyer &amp; Fork DMV is free.</p>
<p><a class="go" href="${IG_DM}">Send it to us on Instagram</a></p>
<h2>What to include</h2>
<ul class="prose" style="list-style:disc;padding-left:1.2em"><li style="background:none;border:0;padding:2px 0;margin:0">The event name and a link to its page (your own site or ticket page)</li><li style="background:none;border:0;padding:2px 0;margin:0">The date or dates, and the start and end time</li><li style="background:none;border:0;padding:2px 0;margin:0">The price, or that it’s free (and whether people need to RSVP)</li><li style="background:none;border:0;padding:2px 0;margin:0">The full street address</li><li style="background:none;border:0;padding:2px 0;margin:0">A photo of the event or the place (not a flyer or a logo)</li></ul>
<h2>What we list</h2>
<p>Food events, fairs and markets, holiday lights, classes, comedy, trivia and game nights, family and kids events, races and fitness, culture, the biggest concerts and theatre, and volunteer shifts, anywhere from Frederick and Baltimore down to Springfield and out to Dulles. We check every listing against your own page before it goes up, and we leave out drinking-first events, concerts and theater.</p>` },
    { slug: "privacy", h1: "Privacy", desc: "What Flyer & Fork DMV stores and what it doesn't.",
      body: `<p>Flyer &amp; Fork DMV has no accounts and no ads, and doesn’t sell or share anything about you.</p>
<h2>Stored on your device only</h2>
<p>Your saved events (hearts), the area and filters you picked, the calendar look you chose and the date of your last visit (used to mark what’s new) are kept in your own browser’s storage. They never leave your device, and clearing your browser data removes them.</p>
<h2>Services the page loads</h2>
<p>The weather comes from <a href="https://open-meteo.com/">Open-Meteo</a>, saved every few hours on GitHub, where the site is hosted (<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>). Photos are resized by <a href="https://wsrv.nl/">wsrv.nl</a> and fonts come from Google Fonts. Like any website, these services see your IP address when your browser asks them for a file.</p>
<h2>Visit counts</h2>
<p>If visit counting is on, it uses <a href="https://www.goatcounter.com/">GoatCounter</a>, which counts page views without cookies and without tracking you across sites.</p>
<h2>Questions</h2>
<p><a href="${IG_DM}">Message us on Instagram</a>.</p>` },
  ];
  for (const p of pages) writePage(p.slug, shell({ up, title: `${p.h1} | Flyer & Fork DMV`, desc: p.desc, url: SITE + p.slug + "/", h1: p.h1, body: `<h1>${esc(p.h1)}</h1><div class="prose">${p.body}</div>${nav}` }));
  return pages.map(p => SITE + p.slug + "/");
}

// ---------- build ----------
const built = PAGES.map(buildPage);
planTowns();
const moreUrls = [...buildInfo(), ...buildGuides(), ...buildTowns(), ...buildEvents()];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [SITE, ...PAGES.map(p => SITE + p.slug + "/"), ...moreUrls].map(u => `  <url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join("\n") + `\n</urlset>\n`);

console.log(`Built for ${TODAY} (site: ${SITE})`);
for (const r of built) console.log(`  ${(r.slug + "/").padEnd(24)} ${String(r.events).padStart(4)} events  ${String(r.kb).padStart(4)} KB (${r.gz} KB gzipped)`);
console.log(`  about/ submit/ privacy/, ${GUIDES.length} guides in g/, ${townPages.size} town pages in t/, ${moreUrls.length - 3 - GUIDES.length - townPages.size} event pages in e/`);
console.log("  sitemap.xml (" + (moreUrls.length + PAGES.length + 1) + " URLs)");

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
