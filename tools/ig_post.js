// Posts queued Instagram carousels to @dmvactivitiestonight at their set time (run by .github/workflows/instagram.yml).
//
// The laptop builds each post and pushes it here as ig/<slot>/NN.jpg plus ig/<slot>/post.json:
//   { "date": "2026-12-10", "kind": "daily mix post", "post_at": "2026-12-10T12:00:00-05:00",
//     "until": "2026-12-10T21:00:00-05:00", "caption": "...", "slides": ["01.jpg", ...] }
// Every run (every 10 minutes) posts each queued post whose post_at has passed and whose "until" hasn't.
// To cancel a queued post, delete its post.json (or set "cancel": true).
//
// It never posts twice: before posting it looks at the account's posts from the last 36 hours and skips any
// post whose caption starts the same way. Needs the IG_TOKEN secret (the "EAA..." token from the laptop's
// C:\Users\setoe\Claude\.secrets\instagram_token.txt). tools/ig_token.js keeps it from running out.
// TELEGRAM_TOKEN and TELEGRAM_CHAT_ID are optional.
//
//   node tools/ig_post.js            post whatever is due
//   node tools/ig_post.js --dry      show what is due, post nothing
//
// After each post it reads the post back from Instagram (carousel, every slide loads, caption matches) and
// texts the result on Telegram: a ✅ when all is well, a ⚠️ with what is wrong when not.
"use strict";
const fs = require("fs"), path = require("path");

const IG_USER_ID = "17841466993071825"; // @dmvactivitiestonight
const PAGES = "https://eseto9.github.io/DMVActivities";
const DRY = process.argv.includes("--dry");
const TOKEN = (process.env.IG_TOKEN || "").trim();
const ROOT = path.join(__dirname, "..", "ig");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const graph = t => (t.startsWith("EAA") ? "https://graph.facebook.com/v23.0" : "https://graph.instagram.com");

async function api(method, p, params = {}) {
  const u = new URL(graph(TOKEN) + p);
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  let res;
  if (method === "GET") { body.forEach((v, k) => u.searchParams.set(k, v)); res = await fetch(u); }
  else res = await fetch(u, { method, body });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) {
    const e = j.error || {};
    throw new Error(`Instagram ${method} ${p.replace(/\d{6,}/g, "…")}: ${e.message || res.status}${e.error_user_msg ? " - " + e.error_user_msg : ""}`);
  }
  return j;
}

async function telegram(text) {
  const t = process.env.TELEGRAM_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
  if (!t || !c || DRY) return;
  const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: "POST", body: new URLSearchParams({ chat_id: c, text, disable_web_page_preview: "true" }) }).catch(e => ({ ok: false, status: e.message }));
  if (!r.ok) console.error(`Telegram message not sent (${r.status})`);
}

// "2026-12-10" in Eastern time, for any instant
const etDate = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d);

// Captions are written for the post date ("Today in the DMV"). Posted the evening before, the day words move one day on.
function captionFor(q, now) {
  let c = q.caption.trim();
  if (etDate(now) < q.date) {
    c = c.replace(/\bToday\b/g, "Tomorrow").replace(/\btoday\b/g, "tomorrow")
      .replace(/\bTonight\b/g, "Tomorrow night").replace(/\btonight\b/g, "tomorrow night");
  }
  return c;
}
// what two versions of the same caption share, whichever day words they use
const key = c => c.split("\n")[0].toLowerCase().replace(/\b(today|tomorrow|tonight|night)\b/g, "").replace(/\W+/g, "").slice(0, 60);

async function waitFinished(id) {
  for (let t = 0; t < 36; t++) {
    const j = await api("GET", `/${id}`, { fields: "status_code,status" });
    if (j.status_code === "FINISHED") return;
    if (j.status_code === "ERROR" || j.status_code === "EXPIRED") throw new Error(`container ${j.status_code}: ${j.status || ""}`);
    await sleep(5000);
  }
  throw new Error("container never finished");
}

async function post(slot, q, now) {
  const caption = captionFor(q, now);
  if (caption.length > 2200) throw new Error(`caption is ${caption.length} chars, Instagram allows 2200`);
  if ((caption.match(/(^|\s)#\w/g) || []).length > 5) throw new Error("more than 5 hashtags");
  const slides = q.slides || [];
  if (slides.length < 2 || slides.length > 10) throw new Error(`a carousel needs 2-10 slides, found ${slides.length}`);
  const urls = slides.map(s => `${PAGES}/ig/${slot}/${s}`);
  for (const u of urls) {
    const r = await fetch(u, { method: "HEAD" }).catch(() => null);
    if (!r || !r.ok) throw new Error(`slide not on the site yet: ${u}`);
  }
  if (DRY) { log(`[dry] would post ${slot} (${slides.length} slides): ${caption.split("\n")[0]}`); return null; }
  const children = [];
  for (const u of urls) {
    const c = await api("POST", `/${IG_USER_ID}/media`, { image_url: u, is_carousel_item: "true" });
    await waitFinished(c.id); children.push(c.id);
  }
  const car = await api("POST", `/${IG_USER_ID}/media`, { media_type: "CAROUSEL", children: children.join(","), caption });
  await waitFinished(car.id);
  const pub = await api("POST", `/${IG_USER_ID}/media_publish`, { creation_id: car.id });
  return { id: pub.id, caption, slides: slides.length };
}

// After publishing, read the post back from Instagram and check it came out right:
// it is a carousel, every slide is there and loads, and the caption is the one we sent.
// Returns { link, problems: [] }. Retries for about a minute, since a new post can take a moment to settle.
async function verify(p) {
  let problems = [], link = "";
  for (let t = 0; t < 4; t++) {
    if (t) await sleep(20000);
    problems = [];
    let m;
    try {
      m = await api("GET", `/${p.id}`, { fields: "permalink,media_type,caption,timestamp,children{id,media_type,media_url}" });
    } catch (e) { problems = [`could not read the post back: ${e.message}`]; continue; }
    link = m.permalink || link;
    if (!m.permalink) problems.push("no link yet");
    if (m.media_type !== "CAROUSEL_ALBUM") problems.push(`it is a ${m.media_type || "?"}, not a carousel`);
    const kids = (m.children && m.children.data) || [];
    if (kids.length !== p.slides) problems.push(`${kids.length} of ${p.slides} slides are on it`);
    const bad = [];
    for (const [i, k] of kids.entries()) {
      if (!k.media_url) { bad.push(i + 1); continue; }
      const r = await fetch(k.media_url).catch(() => null);
      if (!r || !r.ok || !/^image\//.test(r.headers.get("content-type") || "")) bad.push(i + 1);
    }
    if (bad.length) problems.push(`slide${bad.length > 1 ? "s" : ""} ${bad.join(", ")} did not load`);
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    if (norm(m.caption) !== norm(p.caption)) problems.push(m.caption ? "the caption differs from the one sent" : "the caption is missing");
    if (!problems.length) break;
  }
  return { link: link || `post id ${p.id}`, problems };
}

async function main() {
  if (!fs.existsSync(ROOT)) { log("no ig/ folder"); return; }
  const now = new Date();
  const due = [];
  for (const slot of fs.readdirSync(ROOT).sort()) {
    const f = path.join(ROOT, slot, "post.json");
    if (!fs.existsSync(f)) continue;
    let q; try { q = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { log(`${slot}: bad post.json (${e.message})`); continue; }
    if (q.cancel) continue;
    const at = Date.parse(q.post_at), until = Date.parse(q.until || q.post_at) ;
    if (!(at <= now) || !(now <= until)) continue;
    due.push([slot, q]);
  }
  if (!due.length) { log("nothing due"); return; }
  if (!TOKEN && !DRY) throw new Error("the IG_TOKEN secret is not set (repo Settings > Secrets and variables > Actions)");

  let recent = [];
  if (TOKEN) {
    const j = await api("GET", `/${IG_USER_ID}/media`, { fields: "caption,timestamp", limit: "25" });
    recent = (j.data || []).filter(m => now - Date.parse(m.timestamp) < 36 * 36e5).map(m => key(m.caption || ""));
  }
  let failed = 0;
  for (const [slot, q] of due) {
    const kind = q.kind || "post";
    if (recent.includes(key(q.caption || ""))) { log(`${slot}: already on Instagram, skipping`); continue; }
    try {
      const p = await post(slot, q, now);
      if (!p) continue;
      recent.push(key(q.caption));
      const { link, problems } = await verify(p);
      log(`${slot}: posted ${link}${problems.length ? " - CHECK FAILED: " + problems.join("; ") : " - checked OK"}`);
      if (!problems.length) {
        await telegram(`✅ Posted and checked: the DMV Tonight ${kind} for ${q.date}\n${p.slides} slides all loaded, caption matches.\n${link}`);
      } else {
        failed++; // mark the run red so GitHub emails too; it won't repost, since the caption is now on the account
        await telegram(`⚠️ Posted the DMV Tonight ${kind} for ${q.date}, but the check found a problem:\n- ${problems.join("\n- ")}\nTake a look: ${link}`);
      }
    } catch (e) {
      failed++;
      console.error(`${slot}: FAILED: ${e.message}`);
      // text only the first failure, not every 10-minute retry
      if (now - Date.parse(q.post_at) < 11 * 6e4) await telegram(`Instagram scheduled post FAILED (${kind}) for ${q.date}: ${e.message}\nIt will try again in 10 minutes until ${q.until || q.post_at}.`);
    }
  }
  if (failed) process.exit(1);
}

main().catch(e => { console.error("FAILED:", e.message); process.exit(1); });
