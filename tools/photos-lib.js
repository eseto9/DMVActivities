// Saved copies of the listing photos (tools/save_photos.py keeps them on the "photos" branch; the publish
// workflow puts that branch in photos/ before it builds). Used by build-pages.js and tools/split-data.js.
// With no photos/ folder (a laptop checkout), everything keeps the photo's original address, as before.
"use strict";
const fs = require("fs"), path = require("path");

const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };

// Map of original address -> { file, small, w, h, by, lic, page } for every photo saved in <root>/photos.
function loadPhotos(root) {
  const dir = path.join(root, "photos");
  let man;
  try { man = JSON.parse(fs.readFileSync(path.join(dir, "photos.json"), "utf8")); } catch (e) { return new Map(); }
  const have = new Set(fs.readdirSync(dir));
  const m = new Map();
  for (const [k, v] of Object.entries(man))
    if (have.has(k + ".webp") && have.has(k + ".s.webp")) m.set(v.src, { ...v, file: `photos/${k}.webp`, small: `photos/${k}.s.webp` });
  return m;
}

// The credit line for a listing's photo: { text, link } or null.
// Wikimedia Commons photos carry their author and license (their licenses require it). English Wikipedia
// movie posters get none. Everything else credits the site the listing links to (where the photo came from).
function creditFor(src, saved, item) {
  if (!src) return null;
  if (saved && (saved.by || saved.lic)) {
    const lic = saved.lic && !/^public domain|^pd\b|^cc0/i.test(saved.lic) ? `, ${saved.lic}` : saved.lic ? " (public domain)" : "";
    return { text: `Photo: ${saved.by || "Wikimedia Commons"}${lic}, via Wikimedia Commons`, link: saved.page || "" };
  }
  if (/wikimedia\.org\//.test(src)) return null;
  const host = hostOf(item && item.u) || hostOf(src);
  return host ? { text: `Photo: ${host}`, link: (item && item.u) || "" } : null;
}

// Swap every saved photo in the data for its copy, keeping the original in isrc (the page falls back to it
// if the copy ever fails), plus the Commons credit (icr text, icl link). Returns how many were swapped.
function usePhotos(data, photos) {
  let n = 0;
  const walk = x => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== "object") return;
    if (typeof x.img === "string" && /^https?:\/\//.test(x.img)) {
      const p = photos.get(x.img.trim());
      if (p) {
        // Commons credits travel with the data; the page writes "Photo: <site>" for the rest from the listing's own link
        if (p.by || p.lic) { const cr = creditFor(x.img, p, x); x.icr = cr.text; if (cr.link) x.icl = cr.link; }
        x.isrc = x.img; x.img = p.file; n++;
      }
    }
    for (const k in x) if (x[k] && typeof x[k] === "object") walk(x[k]);
  };
  walk(data);
  return n;
}

module.exports = { loadPhotos, creditFor, usePhotos };
