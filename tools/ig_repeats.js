// Finds picks that show up in two Instagram posts too close together (you asked on Dec 11, 2026, after the
// Kris Kringle Procession ran in the "$0 weekend" post and again in the next evening's carousel:
// "You shouldn't be recommending the same thing back to back").
//
// The rule the post builder follows, and this script checks:
//   - A pick (event, restaurant, deal or drop) used in a daily carousel or a daily mix post is not used again
//     in any post dated within the next 7 days.
//   - The Sunday weekly roundup lists the whole week, so its picks only block the next 2 days.
// Run it on the laptop after building posts and before pushing; the "Instagram repeats" workflow also runs it
// on every push to ig/.
//
//   node tools/ig_repeats.js          check posts that are not on Instagram yet (exit 1 if any repeat)
//   node tools/ig_repeats.js --all    check every post in ig/, published ones too
//   node tools/ig_repeats.js --json   machine-readable output
"use strict";
const fs = require("fs"), path = require("path");

const ROOT = path.join(__dirname, "..", "ig");
const WINDOW_DAYS = 7;          // daily carousels and mix posts
const WEEKLY_WINDOW_DAYS = 2;   // the Sunday weekly roundup
const ALL = process.argv.includes("--all"), JSON_OUT = process.argv.includes("--json");

// Words that say nothing about which pick it is, so two different holiday markets don't look the same.
const GENERIC = new Set(("the a an and of at in on to for with by from + & dc dmv va md new holiday holidays christmas " +
  "winter night nights market show festival fest party event day days open opened opening just back closes last " +
  "free special happy hour deal deals meal menu").split(" "));
const words = s => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "")
  .split(/[^a-z0-9]+/).filter(w => w.length > 1 && !GENERIC.has(w));

// The pick's name from a caption line: "3. Kris Kringle Procession · Frederick · 6:30pm" -> "Kris Kringle Procession".
// Deal lines ("Taco Bamba: Happy hour bites from $6") keep the deal, so the same chain with a new deal is not a repeat.
function pickName(line) {
  let s = line.replace(/^\s*\d+\.\s*/, "");
  s = s.split(" · ")[0];
  if (/^\$0 weekend|free things/i.test(s)) return null;
  s = s.split(/,\s/)[0];                    // "Kris Kringle Procession, Downtown Frederick (Frederick)"
  return s.trim();
}

function load() {
  const posts = [];
  if (!fs.existsSync(ROOT)) return posts;
  for (const slot of fs.readdirSync(ROOT).sort()) {
    const f = path.join(ROOT, slot, "post.json");
    if (!fs.existsSync(f)) continue;
    let q; try { q = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
    if (q.cancel || !q.caption) continue;
    const picks = q.caption.split("\n").filter(l => /^\s*\d+\.\s/.test(l)).map(pickName).filter(Boolean)
      .map(name => ({ name, w: new Set(words(name)) })).filter(p => p.w.size);
    posts.push({ slot, date: q.date || slot.slice(0, 10), kind: q.kind || "", post_at: Date.parse(q.post_at), picks });
  }
  return posts;
}

// Same pick if the shorter name's telling words are (nearly) all in the longer one:
// "Eastport Lights Parade" = "Eastport Yacht Club Lights Parade", "Cabin John Ice Show" = "Winter Ice Show at Cabin John Ice Rink",
// but two different Grinch movie nights are not the same pick.
function same(a, b) {
  const [s, l] = a.w.size <= b.w.size ? [a.w, b.w] : [b.w, a.w];
  let hit = 0; for (const w of s) if (l.has(w)) hit++;
  return s.size === 1 ? hit === 1 && l.size <= 2 : hit >= 2 && hit / s.size >= 0.6 && hit / l.size >= 0.5;
}

const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function check(posts, now = Date.now()) {
  const found = [];
  for (let j = 0; j < posts.length; j++) {
    const later = posts[j];
    if (!ALL && !(later.post_at > now)) continue;          // already on Instagram: nothing left to fix
    for (let i = 0; i < posts.length; i++) {
      const earlier = posts[i];
      if (i === j) continue;
      const gap = days(earlier.date, later.date);
      // the earlier post is the one that went out first (by post time, then by date)
      const first = earlier.post_at < later.post_at || (earlier.post_at === later.post_at && i < j);
      if (!first || gap < 0) continue;
      const limit = /week/i.test(earlier.kind) || /week/i.test(later.kind) ? WEEKLY_WINDOW_DAYS : WINDOW_DAYS;
      if (gap > limit) continue;
      for (const p of later.picks) for (const e of earlier.picks) if (same(p, e))
        found.push({ slot: later.slot, pick: p.name, earlier_slot: earlier.slot, earlier_pick: e.name, days_apart: gap });
    }
  }
  return found;
}

if (require.main === module) {
  const found = check(load());
  if (JSON_OUT) console.log(JSON.stringify(found, null, 1));
  else if (!found.length) console.log("No repeats: every pick is new for its window.");
  else {
    console.log(`${found.length} repeat${found.length > 1 ? "s" : ""} (swap these picks for new ones and rebuild the post):`);
    for (const f of found) console.log(`  ig/${f.slot}: "${f.pick}" was already in ig/${f.earlier_slot}` +
      (f.earlier_pick !== f.pick ? ` as "${f.earlier_pick}"` : "") + ` (${f.days_apart} day${f.days_apart === 1 ? "" : "s"} before)`);
  }
  process.exit(found.length ? 1 : 0);
}

module.exports = { load, check, same, pickName, words };
