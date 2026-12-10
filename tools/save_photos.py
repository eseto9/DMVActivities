"""Saves a copy of every listing photo, so the site stops loading photos from other people's servers.

usage:  python -I tools/save_photos.py --store <folder> [--minutes 25] [--limit N]

Runs on GitHub (.github/workflows/photos.yml) after every push to main and every morning, so it also picks up
the photos the nightly research adds. Nothing in the nightly work changes: keep writing the photo's own address
in `img` in index.html as before. <folder> is a checkout of the "photos" branch, which holds:

  photos.json      one entry per saved photo, keyed by its file name:
                   {"src": original address, "w": .., "h": .., "saved": "YYYY-MM-DD",
                    and for Wikimedia Commons photos "by" (author), "lic" (license), "page" (file page)}
  failed.json      photos that could not be saved: {"<src>": {"n": tries, "last": "YYYY-MM-DD", "why": ".."}}
  <name>.webp      the photo, at most 960 px wide (open listings, the slideshow, event pages)
  <name>.s.webp    a smaller copy, at most 480 px wide (cards, map pins, short lists)

<name> is the first 12 characters of the SHA-1 of the original address, so the same photo is saved once.
tools/split-data.js and build-pages.js swap in the saved copy when they publish; a photo that isn't saved yet
(or failed) keeps loading from its original address, as before.

Photos no longer used by any listing are removed. The workflow replaces the branch with a single commit each
run (like the wx branch), so old photos don't pile up in its history.
"""
import argparse, concurrent.futures as cf, datetime, hashlib, html, io, json, os, re, sys, threading, time
import urllib.error, urllib.parse, urllib.request

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIG, SMALL = (960, 1200), (480, 640)         # max width, max height
Q_BIG, Q_SMALL = 70, 66
Image.MAX_IMAGE_PIXELS = 400_000_000          # some venue photos are huge; they are only ever shrunk
MAX_BYTES = 40 * 1024 * 1024
BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
# Wikimedia asks scripts to name themselves rather than pose as a browser.
WIKI_UA = "photo-cache/1.0 (static site photo copier; python-urllib)"
RETRY_DAYS = 3        # a failed photo is tried again after this many days
GIVE_UP = 8           # ...until it has failed this many times; then once a month
TODAY = datetime.date.today().isoformat()


def name_for(src):
    return hashlib.sha1(src.encode("utf-8")).hexdigest()[:12]


# ---------- which photos the site uses ----------
IMG_RE = re.compile(r'(?:"img"|(?<![\w$.])img)\s*:\s*"((?:[^"\\\n]|\\.)*)"')


def photos_in(index_html):
    """Every img:"..." address in index.html (data lists only hold plain strings)."""
    out = set()
    for m in IMG_RE.finditer(index_html):
        try:
            s = json.loads('"' + m.group(1) + '"')
        except ValueError:
            continue
        s = s.strip()
        if re.match(r"^https?://", s) and not re.search(r"\.svg(\?|#|$)", s, re.I):
            out.add(s)
    return out


# ---------- Wikimedia ----------
WIKI_THUMB = re.compile(r"^https?://(?:upload|thumb)\.wikimedia\.org/wikipedia/commons/thumb/([0-9a-f])/([0-9a-f]{2})/([^/]+)/(\d+)px-[^/?#]+$")
WIKI_FILE = re.compile(r"^https?://upload\.wikimedia\.org/wikipedia/commons/([0-9a-f])/([0-9a-f]{2})/([^/?#]+)$")
WIKI_PATH = re.compile(r"^https?://commons\.wikimedia\.org/wiki/Special:FilePath/([^?#]+)")


def wiki_file(src):
    """(file name as in the URL, [addresses to try]) for a Wikimedia Commons photo, else None."""
    m = WIKI_THUMB.match(src)
    if m:
        a, b, f, w = m.groups()
        base = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{a}/{b}/{f}/"
        tries = [base + f"1280px-{f}"] if int(w) > 1280 else []
        return f, tries + [src.replace("://thumb.", "://upload."), f"https://upload.wikimedia.org/wikipedia/commons/{a}/{b}/{f}"]
    m = WIKI_FILE.match(src)
    if m:
        a, b, f = m.groups()
        thumb = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{a}/{b}/{f}/1280px-{f}"
        if re.search(r"\.tiff?$", f, re.I):
            thumb += ".jpg"
        return f, [thumb, src]
    m = WIKI_PATH.match(src)
    if m:
        f = m.group(1)
        return f, [f"https://commons.wikimedia.org/wiki/Special:FilePath/{f}?width=1280", src]
    return None


def clean_html(s, limit=90):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = re.sub(r"\s+", " ", html.unescape(s)).strip()
    return s if len(s) <= limit else s[: limit - 1].rstrip() + "…"


def wiki_credits(files):
    """{file name as in URL: {"by", "lic", "page"}} from the Commons API, 40 files per request."""
    out, names = {}, sorted(set(files))
    for i in range(0, len(names), 40):
        chunk = names[i : i + 40]
        titles = {"File:" + urllib.parse.unquote(n).replace("_", " "): n for n in chunk}
        q = urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": "2", "prop": "imageinfo", "iiprop": "extmetadata|url",
            "iiextmetadatafilter": "Artist|Attribution|LicenseShortName|Credit", "titles": "|".join(titles),
        })
        try:
            data = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + q, WIKI_UA, 30)[0])
        except Exception as e:  # credits are filled in on a later run
            print(f"  credits: Commons API failed ({e})", flush=True)
            continue
        norm = {n["to"]: n["from"] for n in data.get("query", {}).get("normalized", [])}
        for p in data.get("query", {}).get("pages", []):
            ii = (p.get("imageinfo") or [{}])[0]
            md = ii.get("extmetadata") or {}
            val = lambda k: (md.get(k) or {}).get("value", "")
            by = clean_html(val("Attribution")) or clean_html(val("Artist")) or clean_html(val("Credit"))
            lic = clean_html(val("LicenseShortName"), 40)
            title = norm.get(p.get("title"), p.get("title"))
            f = titles.get(title) or titles.get(p.get("title"))
            if f and (by or lic):
                out[f] = {"by": by or "Unknown author", "lic": lic, "page": ii.get("descriptionurl") or
                          "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(p.get("title", "").replace(" ", "_"))}
        time.sleep(0.5)
    return out


# ---------- download ----------
def fetch(url, ua, timeout=25):
    url = urllib.parse.quote(url, safe=":/?#[]@!$&'()*+,;=%~")   # addresses with accents or © in them
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "image/avif,image/webp,image/*,*/*;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("over 40 MB")
        return data, r.headers.get("Content-Type", "")


wiki_lock = threading.Lock()   # Wikimedia throttles busy clients (GitHub's runners share addresses): one at a time


wiki_busy = [0.0]   # after a "too many requests", skip Wikimedia itself for a minute and use the CDN copy


def wiki_get(u):
    """Fetch from Wikimedia politely: one request at a time with a short pause, backing off when told to."""
    with wiki_lock:
        if time.time() < wiki_busy[0]:
            raise RuntimeError("429 (backing off)")
        try:
            return fetch(u, WIKI_UA)[0]
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wiki_busy[0] = time.time() + 60
            raise
        finally:
            time.sleep(0.5)


def via_photon(src):
    """The same photo through WordPress's free image CDN (i0.wp.com), which the site already uses as a fallback."""
    p = urllib.parse.urlsplit(src)
    return f"https://i0.wp.com/{p.netloc}{p.path}?w=1280&quality=90&strip=all"


def download(src):
    """Image bytes for src: from its own server, then through the image CDNs the site already falls back to."""
    wf = wiki_file(src)
    errors = []
    tries = [(u, wiki_get) for u in wf[1]] if wf else [(src, wiki_get if "wikimedia.org/" in src else lambda u: fetch(u, BROWSER_UA)[0])]
    tries += [(via_photon(src), lambda u: fetch(u, BROWSER_UA, 40)[0]),
              ("https://wsrv.nl/?url=" + urllib.parse.quote(src, safe="") + "&w=1280&output=png", lambda u: fetch(u, BROWSER_UA, 40)[0])]
    for n, (u, get) in enumerate(tries):
        try:
            data = get(u)
            Image.open(io.BytesIO(data)).verify()   # an HTML error page is not a photo
            return data
        except urllib.error.HTTPError as e:
            errors.append(str(e.code))
        except RuntimeError as e:
            errors.append(str(e))
        except Exception as e:
            errors.append(type(e).__name__)
    raise RuntimeError(", ".join(errors) or "no image")


def save_one(src, store):
    data = download(src)
    im = Image.open(io.BytesIO(data))
    im.seek(0)
    if im.format == "JPEG":
        im.draft("RGB", (BIG[0] * 2, BIG[1] * 2))   # decode big JPEGs at a smaller size: much faster
    im = ImageOps.exif_transpose(im)
    if im.width < 40 or im.height < 40:
        raise RuntimeError(f"too small ({im.width}x{im.height})")
    alpha = im.mode in ("RGBA", "LA", "PA") or (im.mode == "P" and "transparency" in im.info)
    im = im.convert("RGBA" if alpha else "RGB")
    n = name_for(src)
    big = im.copy()
    big.thumbnail(BIG, Image.LANCZOS)
    big.save(os.path.join(store, n + ".webp"), "WEBP", quality=Q_BIG, method=4)
    small = im.copy()
    small.thumbnail(SMALL, Image.LANCZOS)
    small.save(os.path.join(store, n + ".s.webp"), "WEBP", quality=Q_SMALL, method=4)
    return n, {"src": src, "w": big.width, "h": big.height, "saved": TODAY}


# ---------- main ----------
def load(p, default):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def dump(p, obj):
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, ensure_ascii=False, indent=0, sort_keys=True)
        f.write("\n")


def due(fail):
    if "429" in fail.get("why", ""):      # Wikimedia said "too many requests": try again on the next run
        return True
    days = (datetime.date.today() - datetime.date.fromisoformat(fail.get("last", "2000-01-01"))).days
    return days >= (30 if fail.get("n", 0) >= GIVE_UP else RETRY_DAYS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--store", required=True)
    ap.add_argument("--index", default=os.path.join(ROOT, "index.html"))
    ap.add_argument("--minutes", type=float, default=25)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--workers", type=int, default=8)
    a = ap.parse_args()
    store = os.path.abspath(a.store)
    os.makedirs(store, exist_ok=True)
    man_p, fail_p = os.path.join(store, "photos.json"), os.path.join(store, "failed.json")
    man, failed = load(man_p, {}), load(fail_p, {})

    with open(a.index, encoding="utf-8") as f:
        used = photos_in(f.read())
    if len(used) < 100:
        sys.exit(f"save_photos: only {len(used)} photos found in index.html; stopping so nothing is removed by mistake.")
    have = {v["src"]: k for k, v in man.items()}
    todo = sorted(s for s in used if s not in have and (s not in failed or due(failed[s])))
    if a.limit:
        todo = todo[: a.limit]
    print(f"save_photos: {len(used)} photos in use, {len(have)} saved, {len(todo)} to fetch now", flush=True)

    stop_at = time.time() + a.minutes * 60
    ok = bad = 0
    with cf.ThreadPoolExecutor(a.workers) as ex:
        futs = {}
        for s in todo:
            futs[ex.submit(lambda s=s: None if time.time() > stop_at else save_one(s, store))] = s
        for i, fu in enumerate(cf.as_completed(futs), 1):
            s = futs[fu]
            try:
                r = fu.result()
                if r is None:
                    continue
                man[r[0]] = r[1]
                failed.pop(s, None)
                ok += 1
            except Exception as e:
                f = failed.get(s, {})
                failed[s] = {"n": f.get("n", 0) + 1, "last": TODAY, "why": str(e)[:120]}
                bad += 1
            if i % 100 == 0:
                print(f"  {i}/{len(todo)}", flush=True)
                dump(man_p, man), dump(fail_p, failed)

    # Photographer credits for Wikimedia Commons photos that don't have one yet.
    need = {}
    for k, v in man.items():
        wf = wiki_file(v["src"])
        if wf and "lic" not in v and "by" not in v:
            need.setdefault(wf[0], []).append(k)
    if need:
        cr = wiki_credits(list(need))
        for f, keys in need.items():
            if f in cr:
                for k in keys:
                    man[k].update(cr[f])
        print(f"  credits: {sum(len(need[f]) for f in cr)} of {sum(map(len, need.values()))} Commons photos found", flush=True)

    # Photos no listing uses any more.
    gone = [k for k, v in man.items() if v["src"] not in used]
    for k in gone:
        for ext in (".webp", ".s.webp"):
            try:
                os.remove(os.path.join(store, k + ext))
            except FileNotFoundError:
                pass
        del man[k]
    for s in [s for s in failed if s not in used]:
        del failed[s]

    dump(man_p, man), dump(fail_p, failed)
    size = sum(os.path.getsize(os.path.join(store, f)) for f in os.listdir(store) if f.endswith(".webp"))
    print(f"save_photos: saved {ok} new, {bad} failed, {len(gone)} removed. Now {len(man)} saved "
          f"({size / 1e6:.0f} MB), {len(failed)} not saved (they load from their own site).", flush=True)
    for s, f in sorted(failed.items())[:40]:
        print(f"  not saved: {s[:110]}  ({f['why']})")


if __name__ == "__main__":
    main()
