"""Flyer & Fork DMV regression test: the bugs the user has caught on a phone, checked automatically.

usage:  python -I tools/phone_test.py            run every check (about a minute)
        python -I tools/phone_test.py --shots    also save phone screenshots to tools/out/
        python -I tools/phone_test.py --photos   also check that every photo URL in the data still loads

Serves this checkout on a free local port (no dev server needed), drives Microsoft Edge with
Playwright and prints PASS/FAIL per check. Exit code 1 if anything failed.
Run it before every commit that touches index.html, phone.js or map.js.
Add a check here whenever the user reports a new bug, so it stays fixed.
"""
import functools, http.server, json, os, re, socketserver, sys, threading, time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if "--root" in sys.argv:  # test another checkout (e.g. an old commit) with this copy of the checks
    ROOT = os.path.abspath(sys.argv[sys.argv.index("--root") + 1])
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
PHONES = [(375, 667), (390, 655), (390, 844), (430, 932)]
DESKTOPS = [(1024, 768), (1200, 800), (1366, 768), (1600, 900)]
TABLETS = [(768, 1024)]
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (("  -- " + detail) if detail and not ok else ""), flush=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/" % srv.server_address[1]


def fake_meteo(route):
    """Answer Open-Meteo with a made-up forecast. Every test page used to cost ~21 real API calls
    (the rain grid asks for 20 points) and a few runs used up the PC's daily limit (Dec 7), which
    left the live site on this PC with no weather icons."""
    from urllib.parse import urlparse, parse_qs
    import datetime
    q = parse_qs(urlparse(route.request.url).query)
    days = int((q.get("forecast_days") or ["7"])[0])
    d0 = datetime.date.today()
    keys = [(d0 + datetime.timedelta(i)).isoformat() for i in range(days)]
    hours = ["%sT%02d:00" % (k, h) for k in keys for h in range(24)]
    codes = [0, 2, 3, 61, 0, 1, 71, 3, 0, 2, 45, 63, 0, 1, 3, 95]
    one = {"daily": {"time": keys, "weather_code": [codes[i % 16] for i in range(days)],
                     "temperature_2m_max": [44 + i % 9 for i in range(days)], "temperature_2m_min": [30 + i % 7 for i in range(days)],
                     "precipitation_probability_max": [(i * 23) % 100 for i in range(days)],
                     "sunrise": [k + "T07:15" for k in keys], "sunset": [k + "T16:47" for k in keys]},
           "hourly": {"time": hours, "weather_code": [codes[(i // 24) % 16] for i in range(len(hours))],
                      "precipitation_probability": [(i * 7) % 100 for i in range(len(hours))],
                      "precipitation": [0.2 if (i * 7) % 100 > 70 else 0 for i in range(len(hours))]}}
    n = len((q.get("latitude") or ["0"])[0].split(","))
    route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"},
                  body=json.dumps(one if n == 1 else [one] * n))


def new_ctx(b, **kw):
    c = b.new_context(**kw)
    c.route("https://api.open-meteo.com/**", fake_meteo)
    # the saved weather file (weather.yml) is skipped so every run uses the fake forecast above
    c.route("https://raw.githubusercontent.com/**/wx.json", lambda r: r.fulfill(status=404, body=""))
    return c


def open_page(b, base, w, h, path="?look=map", phone=True):
    c = new_ctx(b, viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone, device_scale_factor=1)
    pg = c.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(base + path)
    pg.wait_for_load_state("load")
    if phone:
        pg.wait_for_function("!!document.querySelector('#phTabs') && (!!document.querySelector('.ms-day') || location.hash.length > 1)", timeout=15000)
    elif w < 860 or "#" in path:  # tablets and other tabs have no map
        pg.wait_for_function("!!window.DMVPhone && !!document.querySelector('.tile')", timeout=15000)
    else:
        pg.wait_for_function("!!document.querySelector('#mapHero text')", timeout=15000)
    time.sleep(1.5)
    return c, pg, errs


OVERFLOW = "document.documentElement.scrollWidth > innerWidth + 1 ? 'page is ' + document.documentElement.scrollWidth + 'px wide' : ''"

# Day bubbles fully visible above the tab bar on the first screen (the user, Dec 7)
FIRST_SCREEN = """(() => { scrollTo(0, 0);
  const tabs = document.querySelector('#phTabs').getBoundingClientRect().top;
  const strip = document.querySelector('.ms-days'); if (!strip) return 'no day strip';
  const r = strip.getBoundingClientRect();
  return r.bottom <= Math.min(tabs, innerHeight) + 0.5 ? '' : 'day bubbles end at ' + Math.round(r.bottom) + 'px, tab bar starts at ' + Math.round(tabs) + 'px'; })()"""

TODAY_IN_STRIP = """(() => { const k = iso(TODAY); const d = document.querySelector('.ms-day[data-k="' + k + '"]');
  return d ? '' : 'today (' + k + ') is not in the date strip; strip starts ' + (document.querySelector('.ms-day') || {dataset: {}}).dataset.k; })()"""

BROKEN = """(async () => { for (let i = 0; i < 10; i++) { scrollBy(0, innerHeight); await new Promise(r => setTimeout(r, 400)); }
  await new Promise(r => setTimeout(r, 3500));
  const bad = [...document.images].filter(i => i.src && !i.src.startsWith('data:') && i.complete && i.naturalWidth === 0).map(i => i.src.slice(0, 100));
  scrollTo(0, 0); return [...new Set(bad)]; })()"""

# Map labels (states, rivers, roads, towns) must not sit on each other (I-70 on MARYLAND, the user, Dec 7)
LABELS = """(() => { const H = document.getElementById('mapHero'); if (!H) return ['no map'];
  const t = [...H.querySelectorAll('g[opacity=".62"] > text')].map(e => [e.textContent.trim(), e.getBoundingClientRect()]).filter(([, r]) => r.width > 0);
  const o = [];
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i][1], b = t[j][1];
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push(t[i][0] + ' / ' + t[j][0]); }
  return o; })()"""


# Two control shapes (the user, Dec 7): every segmented switch looks like .phseg, every single button is one chip
SHAPES = """(() => { const cs = e => getComputedStyle(e), bad = [];
  const ref = document.querySelector('#phHero .phseg'); if (!ref) return 'no .phseg';
  const rb = ref.querySelector('button'), R = cs(ref), RB = cs(rb);
  document.querySelectorAll('#status .vtog').forEach(v => { if (!v.offsetHeight) return; const V = cs(v), b = v.querySelector('button'), B = cs(b);
    if (V.backgroundColor !== R.backgroundColor || V.borderRadius !== R.borderRadius || V.paddingTop !== R.paddingTop) bad.push('switch track ' + V.backgroundColor + ' ' + V.borderRadius);
    if (b.offsetHeight !== rb.offsetHeight || B.fontSize !== RB.fontSize || B.borderRadius !== RB.borderRadius) bad.push('switch button ' + b.offsetHeight + 'px ' + B.fontSize + ' ' + B.borderRadius); });
  const chips = [...document.querySelectorAll('#overTgl, #filtBtn, #chips .catrow button')].filter(e => e.offsetHeight);
  const pill = e => parseFloat(cs(e).borderTopLeftRadius) >= e.offsetHeight / 2 - 0.5;
  chips.forEach(e => { const C = cs(e); if (e.offsetHeight < 44 || !pill(e) || C.borderTopWidth !== '1px') bad.push((e.id || e.textContent.trim().slice(0, 12)) + ': ' + e.offsetHeight + 'px ' + C.borderTopLeftRadius + ' ' + C.borderTopWidth); });
  const unp = chips.filter(e => e.getAttribute('aria-pressed') !== 'true' || e.classList.contains('freet'));
  if (new Set(unp.map(e => cs(e).borderTopColor + cs(e).backgroundColor)).size > 1) bad.push('chips differ: ' + [...new Set(unp.map(e => e.id + ' ' + cs(e).borderTopColor + ' ' + cs(e).backgroundColor))].join(' / '));
  const d = document.querySelector('.ms-day:not([aria-pressed=true])'); if (d && cs(d).borderRadius !== '14px') bad.push('day bubble radius ' + cs(d).borderRadius);
  return bad.join('; '); })()"""


# List row text (the user, Dec 7): time 14px ink 600, price 13px+, town 14px muted, nothing under 12px,
# and a row with a two-line title and a one-line time is no taller than before (144px at 375 wide)
ROWS = """(() => { const cs = e => getComputedStyle(e), bad = [], ink = cs(document.body).getPropertyValue('--ink').trim();
  const tiles = [...document.querySelectorAll('#calView .list>.tile')].filter(t => t.offsetHeight).slice(0, 20);
  if (!tiles.length) return 'no rows';
  tiles.forEach(t => { const id = t.dataset.id, q = s => t.querySelector(s);
    const tm = q('.tmeta .time'), pr = q('.tmeta .pshort'), wh = q('.where'), t4 = q('.t4');
    if (tm && tm.offsetHeight && (cs(tm).fontSize !== '14px' || cs(tm).fontWeight !== '600' || cs(tm).color !== cs(t4).color)) bad.push(id + ' time ' + cs(tm).fontSize + ' ' + cs(tm).fontWeight);
    if (pr && pr.offsetHeight && parseFloat(cs(pr).fontSize) < 13) bad.push(id + ' price ' + cs(pr).fontSize);
    if (wh && (cs(wh).fontSize !== '14px' || cs(wh).color === cs(t4).color)) bad.push(id + ' town ' + cs(wh).fontSize);
    [...t.querySelectorAll('.tbody *')].filter(e => e.offsetHeight && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
      .forEach(e => { if (parseFloat(cs(e).fontSize) < 12) bad.push(id + ' ' + e.className + ' ' + cs(e).fontSize); });
    const lines = Math.round(t4.offsetHeight / parseFloat(cs(t4).lineHeight)), tl = tm ? Math.round(tm.offsetHeight / parseFloat(cs(tm).lineHeight)) : 1;
    if (innerWidth === 375 && lines === 2 && tl === 1 && t.offsetHeight > 144) bad.push(id + ' two-line row is ' + t.offsetHeight + 'px'); });
  return bad.slice(0, 6).join('; '); })()"""


# The row heart sits in the card's top right corner, off the photo, 44px to tap, and no title text runs under it (the user, Dec 7)
HEART = """(() => { const bad = [];
  const tiles = [...document.querySelectorAll('#calView .list>.tile')].filter(t => t.offsetHeight).slice(0, 20);
  tiles.forEach(t => { const id = t.dataset.id, sv = t.querySelector(':scope>.save'), th = t.querySelector('.thumb'), t4 = t.querySelector('.t4');
    if (!sv) return; const s = sv.getBoundingClientRect(), h = th.getBoundingClientRect(), c = t.getBoundingClientRect();
    if (s.width < 44 || s.height < 44) bad.push(id + ' heart ' + s.width + 'x' + s.height);
    if (s.left < h.right && s.top < h.bottom && s.bottom > h.top) bad.push(id + ' heart covers the photo');
    if (c.right - s.right > 6 || s.top - c.top > 6) bad.push(id + ' heart not in the top right corner');
    const dot = { l: s.left + 8, r: s.right - 8, t: s.top + 8, b: s.bottom - 8 }, rg = document.createRange(); rg.selectNodeContents(t4);
    [...rg.getClientRects()].forEach(r => { if (r.width && r.right > dot.l && r.left < dot.r && r.bottom > dot.t && r.top < dot.b) bad.push(id + ' title runs under the heart: ' + t4.textContent.slice(0, 30)); }); });
  return [...new Set(bad)].slice(0, 6).join('; '); })()"""


# Places and Movies show only the compact headline on a phone (the user, Dec 7): no sticker, subtitle or skyline,
# Caprasimo at the Calendar headline's size, brick last word, and the filters or list right under it
ONE_HERO = """(() => { const vis = e => e && e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden', bad = [];
  ['.hero .heroart', '.hero .lede', '.hero .skyline', '.hero .hdraw'].forEach(s => { if ([...document.querySelectorAll(s)].some(vis)) bad.push(s + ' is showing'); });
  const h = [...document.querySelectorAll('header.hero h1')].find(vis); if (!h) return 'no headline';
  const c = getComputedStyle(h); if (!/Caprasimo/.test(c.fontFamily) || Math.abs(parseFloat(c.fontSize) - 2.05 * parseFloat(getComputedStyle(document.documentElement).fontSize)) > 0.5) bad.push('headline ' + c.fontFamily.slice(0, 20) + ' ' + c.fontSize);
  const em = h.querySelector('em'); if (!em || getComputedStyle(em).color !== getComputedStyle(document.body).getPropertyValue('--brick').trim() && !/163, 60, 38/.test(getComputedStyle(em).color)) bad.push('last word is not brick');
  const nx = [...document.querySelectorAll('#anyChips, #movStatus, #savedList > *')].find(vis); if (nx) { const g = nx.getBoundingClientRect().top - h.getBoundingClientRect().bottom; if (g > 20) bad.push(g + 'px gap under the headline'); }
  return bad.join('; '); })()"""


# Swipe card titles stop at three lines; the full title stays in the link's label (the user, Dec 7: Crumbl's lineup ran seven lines)
CLAMP = """(() => { const bad = [];
  document.querySelectorAll('.phpick').forEach(e => { if (!e.offsetHeight) return; const t = e.querySelector('.pht'), a = e.querySelector('a');
    const n = Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight));
    if (n > 3) bad.push(n + ' lines: ' + t.textContent.slice(0, 30));
    if (!(a.getAttribute('aria-label') || '').includes(t.textContent.trim())) bad.push('label lacks the full title: ' + t.textContent.slice(0, 30)); });
  const L = [...document.querySelectorAll('.phpicks')].filter(r => r.offsetHeight).map(r => new Set([...r.children].map(c => c.offsetHeight)).size);
  if (L.some(n => n > 1)) bad.push('cards in a row differ in height');
  return bad.slice(0, 5).join('; '); })()"""

# the longest swipe card title opens in full
LONGEST_OPEN = """(() => { const c = [...document.querySelectorAll('#phDHero .phpick')].sort((a, b) => b.querySelector('.pht').textContent.length - a.querySelector('.pht').textContent.length)[0];
  if (!c) return ''; c.querySelector('a').click(); return c.querySelector('.pht').textContent.trim(); })()"""
OPEN_TITLE = """(full) => { const t = [...document.querySelectorAll('.dpanel.lpanel .t4, #drpList .tile.open .t4, #shared .t4')].find(e => e.offsetHeight);
  if (!t) return 'no open title'; if (!t.textContent.includes(full)) return 'open title differs: ' + t.textContent.slice(0, 40);
  return t.scrollHeight > t.clientHeight + 2 ? 'open title is cut off' : ''; }"""


# The phone theme at every width of the map look (the user, Dec 7): cards with no outline on a soft shadow,
# letterboxed photos on a blurred copy (no beige bars), green only for Free and Top pick, navy switches
THEME = r"""(async () => { for (let i = 0; i < 4; i++) { scrollBy(0, innerHeight); await new Promise(r => setTimeout(r, 350)); } await new Promise(r => setTimeout(r, 1500)); scrollTo(0, 0);
  const cs = e => getComputedStyle(e), bad = [], vis = e => e.offsetWidth > 0 && e.offsetHeight > 0;
  const tiles = [...document.querySelectorAll('.list>.tile, .bigcard')].filter(vis).slice(0, 30);
  if (!tiles.length) return 'no cards';
  tiles.forEach(t => { const c = cs(t); if (c.borderTopColor !== 'rgba(0, 0, 0, 0)' && parseFloat(c.borderTopWidth) > 0) bad.push((t.dataset.id || t.className) + ' has an outline ' + c.borderTopColor); if (c.boxShadow === 'none') bad.push((t.dataset.id || '') + ' has no shadow'); });
  document.querySelectorAll('.thumb.lb').forEach(th => { const f = th.querySelector('img.tfg.in'); if (f && vis(th) && !th.closest('.dpanel,#shared') && !th.querySelector('img.tbg')) bad.push('bars beside ' + f.src.slice(-40)); });
  const green = /rgb\(45, 106, 62\)/;
  document.querySelectorAll('.freet .sw, #status .vtog button[aria-pressed=true], .tnseg button[aria-pressed=true]').forEach(e => { if (vis(e) && green.test(cs(e).backgroundColor + cs(e).borderTopColor)) bad.push('green control ' + (e.closest('[id]') || {}).id); });
  const pb = document.querySelector('.pickb'); if (pb && !green.test(cs(pb).backgroundColor)) bad.push('Top pick is not green: ' + cs(pb).backgroundColor);
  return [...new Set(bad)].slice(0, 6).join('; '); })()"""

# The Calendar map never takes the theme: the colours map.js reads stay the ones it was drawn with
MAPVARS = """(() => { const H = document.getElementById('mapHero'); if (!H) return 'no map'; const c = getComputedStyle(H), bad = [];
  const want = {'--bg': '#f3f5e4', '--line': '#ddd2b0', '--blossom': '#2d6a3e', '--river': '#2d6a3e', '--surface': '#fffdf5', '--ink': '#0e1a30', '--muted': '#4a556e', '--chip': '#ece5cb'};
  for (const k in want) { const v = c.getPropertyValue(k).trim(); if (v !== want[k]) bad.push(k + ' is ' + v); }
  return bad.join('; '); })()"""

# One headline style on desktop and tablet (the user, Dec 7): no sticker, and Menu drops, Places, Movies and Saved share the
# headline's size, left edge and top, one subtitle line, and the first row the same distance below it
HEAD = r"""(() => { const vis = e => e && e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden';
  const h = document.querySelector('header.hero h1'), ld = document.querySelector('header.hero .lede'), art = document.getElementById('heroArt');
  const v = ['restView', 'anyView', 'movView', 'savedView'].map(id => document.getElementById(id)).find(e => e && !e.hidden && vis(e));
  const first = v && [...v.querySelectorAll(':scope > *')].find(vis), r = h.getBoundingClientRect(), l = ld.getBoundingClientRect();
  return { sticker: vis(art), left: Math.round(r.left), top: Math.round(r.top), size: getComputedStyle(h).fontSize,
    lines: Math.round(l.height / parseFloat(getComputedStyle(ld).lineHeight)), gap: first ? Math.round(first.getBoundingClientRect().top - l.bottom) : -1 }; })()"""


def head_check(b, base, w, h):
    tag = "%dx%d" % (w, h)
    got = {}
    for view in ("drops", "deals", "places", "movies", "saved", "restaurants"):
        c, pg, errs = open_page(b, base, w, h, "?look=map#" + view, phone=False)
        if view != "saved":
            d = pg.evaluate(BADGE)
            check("%s %s: one filled badge per card" % (tag, view), not d, d)
        if view != "restaurants":
            got[view] = pg.evaluate(HEAD)
        c.close()
    bad = [v + " shows the sticker" for v, m in got.items() if m["sticker"]]
    bad += [v + " subtitle is %d lines" % m["lines"] for v, m in got.items() if m["lines"] != 1]
    for k in ("left", "top", "size", "gap"):
        if len(set(m[k] for m in got.values())) > 1:
            bad.append(k + " differs: " + ", ".join("%s %s" % (v, m[k]) for v, m in got.items()))
    check(tag + " one headline style on Menu drops, Deals, Places, Movies, Saved", not bad, "; ".join(bad))


# One filled badge per card (the user, Dec 7): Top pick, else urgency, else Often sells out, else New; the rest is plain text, nothing under 12px
BADGE = r"""(() => { const bad = [], vis = e => e.offsetWidth > 0 && e.offsetHeight > 0;
  const filled = e => { const c = getComputedStyle(e); return c.backgroundColor !== 'rgba(0, 0, 0, 0)' || (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none'); };
  const tiles = [...document.querySelectorAll('.tile:not(.open)')].filter(t => vis(t) && !t.closest('#mapHero'));
  if (!tiles.length) return 'no cards';
  tiles.slice(0, 60).forEach(t => { const m = t.querySelector('.tmeta'); if (!m) return;
    const f = [...m.querySelectorAll(':scope > *')].filter(e => vis(e) && filled(e));
    if (f.length > 1) bad.push((t.dataset.id || '?') + ': ' + f.map(e => e.textContent.trim().slice(0, 14)).join(' + '));
    [...m.querySelectorAll(':scope > *')].filter(vis).forEach(e => { if (parseFloat(getComputedStyle(e).fontSize) < 12) bad.push((t.dataset.id || '?') + ' ' + e.className + ' ' + getComputedStyle(e).fontSize); });
    const pr = m.querySelector('.price.free'); if (pr && vis(pr) && filled(pr)) bad.push((t.dataset.id || '?') + ' Free is still a chip'); });
  return [...new Set(bad)].slice(0, 6).join('; '); })()"""


# Footer in three labelled groups (the user, Dec 7): Browse by area / About / Display; no sideways overflow on a phone (the area
# links wrap); on desktop All updates, Pause animations and the look switch share one line
FOOT = r"""(() => { const f = document.querySelector('footer'), bad = [], vis = e => e && e.offsetWidth > 0 && e.offsetHeight > 0;
  const heads = [...f.querySelectorAll('.fgrp > .fh')].map(e => e.textContent.trim());
  if (heads.join('|') !== 'Browse by area|About|Display') bad.push('groups: ' + heads.join('|'));
  [...f.querySelectorAll('*')].forEach(e => { if (vis(e) && e.getBoundingClientRect().right > innerWidth + 1) bad.push('runs off the edge: ' + (e.textContent || '').trim().slice(0, 20)); });
  const nav = f.querySelector('.fnav[aria-label="Plain lists"]'); if (nav && nav.scrollWidth > nav.clientWidth + 1) bad.push('area links scroll sideways');
  if (innerWidth > 640) { const t = ['.updbtn', '#motionBtn', '#lookBtn'].map(s => f.querySelector(s)).filter(vis).map(e => Math.round(e.getBoundingClientRect().top));
    if (t.length === 3 && Math.max(...t) - Math.min(...t) > 4) bad.push('All updates / Pause / look switch not on one line: ' + t.join(','));
    const a = [...nav.querySelectorAll('a')].map(e => Math.round(e.getBoundingClientRect().top)); if (innerWidth >= 1200 && new Set(a).size > 1) bad.push('area links on more than one row'); }
  return [...new Set(bad)].slice(0, 5).join('; '); })()"""


# the classic look keeps its outlined cards
CLASSIC = """(() => { const t = [...document.querySelectorAll('.list>.tile')].find(e => e.offsetHeight); if (!t) return 'no cards';
  const c = getComputedStyle(t); return parseFloat(c.borderTopWidth) > 0 && c.borderTopColor !== 'rgba(0, 0, 0, 0)' ? '' : 'classic card lost its outline'; })()"""


# Restaurants and Menu drops: the headline first, the New restaurants / Menu drops switch right under it (the user, Dec 7)
RSEG = """(() => { const s = document.getElementById('phRseg'); if (!s || !s.offsetHeight) return 'switch not shown';
  const p = s.previousElementSibling; if (!p || p.tagName !== 'H1' || !p.offsetHeight) return 'switch is not right under the headline';
  const h = p.getBoundingClientRect(), r = s.getBoundingClientRect(); if (r.top < h.bottom - 1 || r.top - h.bottom > 24) return 'gap of ' + Math.round(r.top - h.bottom) + 'px under the headline';
  return [...s.querySelectorAll('button')].some(b => b.offsetHeight < 44) ? 'switch buttons under 44px' : ''; })()"""

# Places: one row (area picker + Filters chip); Free only and the kinds live in the sheet with Clear all / Show places; the chip shows the count
PLACES = """(async () => { const w = ms => new Promise(z => setTimeout(z, ms)), bad = [], vis = e => e && e.offsetWidth > 0 && e.offsetHeight > 0;
  const a = document.querySelector('#areas select'), f = document.getElementById('phAnyF');
  if (!vis(a) || !vis(f)) return 'area picker or Filters chip missing';
  const ra = a.getBoundingClientRect(), rf = f.getBoundingClientRect();
  if (Math.abs(ra.top - rf.top) > 4) bad.push('area picker and Filters chip not on one row');
  if (ra.height < 44 || rf.height < 44) bad.push('row controls under 44px');
  if (vis(document.getElementById('anyFree')) || [...document.querySelectorAll('#anyChips button[data-c]')].some(vis)) bad.push('Free only / kinds still on the page');
  f.click(); await w(500);
  const fs = document.getElementById('phFilt'); if (!fs.classList.contains('on')) return bad.concat('Filters chip does not open the sheet').join('; ');
  if (!vis(fs.querySelector('#anyFree')) || fs.querySelectorAll('#anyChips button[data-c]').length < 3) bad.push('sheet lacks Free only or the kinds');
  if (vis(fs.querySelector('[data-s=area]')) || vis(fs.querySelector('[data-s=sort]'))) bad.push('sheet shows the event-only sections');
  if (!/places/i.test(fs.querySelector('.go').textContent)) bad.push('button says ' + fs.querySelector('.go').textContent);
  const n0 = document.querySelectorAll('#anyList .tile').length;
  fs.querySelector('#anyFree').click(); await w(250);
  if (!/1/.test(f.textContent) || !f.classList.contains('on')) bad.push('chip does not show the active filter: ' + f.textContent);
  if (document.querySelectorAll('#anyList .tile').length >= n0) bad.push('Free only did not filter');
  fs.querySelector('.clr').click(); await w(250);
  if (f.textContent.trim() !== 'Filters' || f.classList.contains('on')) bad.push('Clear all left ' + f.textContent);
  fs.querySelector('.go').click(); await w(500);
  if (fs.classList.contains('on')) bad.push('Show places did not close the sheet');
  if (document.getElementById('anyChips').parentNode.id !== 'anyView' || !document.getElementById('anyFree').closest('#anyChips')) bad.push('chips not put back');
  return bad.join('; '); })()"""


def phone_checks(b, base, shots):
    for w, h in PHONES:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h)
        check(tag + " calendar: no sideways scroll", not pg.evaluate(OVERFLOW), pg.evaluate(OVERFLOW))
        d = pg.evaluate(FIRST_SCREEN)
        check(tag + " calendar: day bubbles fit on the first screen", not d, d)
        d = pg.evaluate(SHAPES)
        check(tag + " calendar: switches match, buttons are one chip shape", not d, d)
        d = pg.evaluate(ROWS)
        check(tag + " calendar: row text sizes (time, price, town), none under 12px", not d, d)
        d = pg.evaluate(HEART)
        check(tag + " calendar: row heart is off the photo and clear of the title", not d, d)
        # every day in the strip, not only today: long titles on Sun Dec 13 ran under the heart (the user, 2026-12-07)
        bad = []
        for i in range(1, pg.evaluate("document.querySelectorAll('#strip .sday').length")):
            pg.evaluate("i => document.querySelectorAll('#strip .sday')[i].click()", i)
            time.sleep(0.25)
            d = pg.evaluate(HEART)
            if d:
                bad.append(d)
        check(tag + " calendar: on every day, no title runs under the row heart", not bad, "; ".join(bad[:3]))
        pg.evaluate("document.querySelectorAll('#strip .sday')[0].click()")
        time.sleep(0.25)
        d = pg.evaluate(BADGE)
        check(tag + " calendar: one filled badge per card", not d, d)
        d = pg.evaluate(FOOT)
        check(tag + " footer: three groups, nothing runs off the edge", not d, d)
        if shots:
            pg.screenshot(path=os.path.join(OUT, "cal_%s.png" % tag))

        # This week card on a later day keeps today in the strip (the user, Dec 7)
        pg.click("#phHero [data-tn=week]")
        time.sleep(0.6)
        href = pg.evaluate("""(() => { const t = iso(TODAY);
          const a = [...document.querySelectorAll('#phHero .phpick a')].find(a => { const m = a.getAttribute('href').match(/(\\d{4}-\\d\\d-\\d\\d)/); return m && m[1] > t; });
          return a ? a.getAttribute('href') : ''; })()""")
        if href:
            pg.click('#phHero .phpick a[href="%s"]' % href)
            time.sleep(1.2)
            d = pg.evaluate(TODAY_IN_STRIP)
            check(tag + " This week card on a later day: today stays in the strip", not d, d)
            pg.go_back()
            time.sleep(0.8)
            d = pg.evaluate(TODAY_IN_STRIP)
            check(tag + " ...and after closing its sheet", not d, d)
        else:
            check(tag + " This week has a card on a later day (nothing to test)", True)

        # Coming up card stays in the row after its sheet closes (the user, Dec 7)
        pg.goto(base + "?look=map")
        pg.wait_for_function("!!document.querySelector('#bigs .bigcard')", timeout=15000)
        time.sleep(1)
        cid = pg.evaluate("(document.querySelector('#bigs .bigcard') || {dataset: {}}).dataset.id || ''")
        if cid:
            pg.evaluate("document.querySelector('#bigs .bigcard').scrollIntoView({block: 'center'})")
            pg.click('#bigs .bigcard[data-id="%s"]' % cid)
            time.sleep(1.2)
            opened = pg.evaluate("!!document.querySelector('.dpanel.lpanel')")
            check(tag + " Coming up card opens a sheet", opened)
            if opened:
                # the description inside the sheet scrolls (the user, Dec 7)
                sc = pg.evaluate("""(() => { const p = document.querySelector('.dpanel.lpanel'); const s = getComputedStyle(p);
                  return p.scrollHeight <= p.clientHeight + 2 || /auto|scroll/.test(s.overflowY) ? '' : 'sheet content is taller than the sheet but overflow-y is ' + s.overflowY; })()""")
                check(tag + " sheet scrolls when its content is long", not sc, sc)
            pg.go_back()
            time.sleep(1.2)
            still = pg.evaluate("!!document.querySelector('#bigs .bigcard[data-id=\"%s\"]')" % cid)
            check(tag + " Coming up card is still there after closing its sheet", still)
            d = pg.evaluate(TODAY_IN_STRIP)
            check(tag + " ...and the strip still has today", not d, d)

        bad = pg.evaluate(BROKEN)
        check(tag + " calendar: no broken photos", not bad, "; ".join(bad[:6]) + (" (+%d more)" % (len(bad) - 6) if len(bad) > 6 else ""))
        check(tag + " calendar: no script errors", not errs, " | ".join(errs[:3]))
        c.close()

        for view in ("places", "movies", "saved"):
            c, pg, errs = open_page(b, base, w, h, "?look=map#" + view)
            time.sleep(1)
            d = pg.evaluate(ONE_HERO)
            check("%s %s: only the compact headline" % (tag, view), not d, d)
            if view == "places":
                d = pg.evaluate(PLACES)
                check(tag + " places: one row (area + Filters), the rest in the sheet", not d, d)
            if view != "saved":
                d = pg.evaluate(BADGE)
                check("%s %s: one filled badge per card" % (tag, view), not d, d)
            ov = pg.evaluate(OVERFLOW)
            check("%s %s: no sideways scroll" % (tag, view), not ov, ov)
            if shots:
                pg.screenshot(path=os.path.join(OUT, "%s_%s.png" % (view, tag)))
            check("%s %s: no script errors" % (tag, view), not errs, " | ".join(errs[:3]))
            c.close()

        for view, hero in (("restaurants", "#phRHero"), ("drops", "#phDHero")):
            c, pg, errs = open_page(b, base, w, h, "?look=map#" + view)
            time.sleep(1)
            ov = pg.evaluate(OVERFLOW)
            check("%s %s: no sideways scroll" % (tag, view), not ov, ov)
            n = pg.evaluate("document.querySelectorAll('%s .phpick').length" % hero)
            check("%s %s: slideshow has cards" % (tag, view), n > 0, "%d cards" % n)
            d = pg.evaluate(RSEG)
            check("%s %s: headline first, the switch right under it" % (tag, view), not d, d)
            d = pg.evaluate(CLAMP)
            check("%s %s: swipe card titles are at most three lines, same height" % (tag, view), not d, d)
            d = pg.evaluate(BADGE)
            check("%s %s: one filled badge per card" % (tag, view), not d, d)
            if view == "drops" and n:
                full = pg.evaluate(LONGEST_OPEN)
                time.sleep(1.2)
                d = pg.evaluate(OPEN_TITLE, full)
                check(tag + " drops: the longest card title shows in full when opened", not d, d)
                pg.go_back()
                time.sleep(0.8)
            if view == "drops" and n:
                pg.click("%s .phpick a" % hero)
                time.sleep(1.2)
                op = pg.evaluate("!!document.querySelector('#drpList .tile.open, .dpanel.lpanel, #shared:not([hidden])')")
                check(tag + " drops: tapping a slideshow card opens that drop", op)
            if shots:
                pg.screenshot(path=os.path.join(OUT, "%s_%s.png" % (view, tag)))
            check("%s %s: no script errors" % (tag, view), not errs, " | ".join(errs[:3]))
            c.close()

        # Restaurants > Deals (the user, 2026-12-07): its own headline, the three-way switch on one line, a list of deals
        c, pg, errs = open_page(b, base, w, h, "?look=map#deals")
        time.sleep(1)
        ov = pg.evaluate(OVERFLOW)
        check(tag + " deals: no sideways scroll", not ov, ov)
        d = pg.evaluate(RSEG)
        check(tag + " deals: headline first, the switch right under it", not d, d)
        d = pg.evaluate("""(() => { const bad = [], s = document.getElementById('phRseg'), bs = [...s.querySelectorAll('button')];
          if (bs.length !== 3) bad.push(bs.length + ' switch buttons');
          if (bs.some(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > 60)) bad.push('a switch label wraps or is cut');
          if (bs[2] && bs[2].getAttribute('aria-pressed') !== 'true') bad.push('Deals not selected');
          if (!/deal/i.test(document.querySelector('header.hero h1')?.textContent || '')) bad.push('headline is not the deals one');
          if (!document.getElementById('restLists').hidden || document.getElementById('dlsWrap').hidden) bad.push('restaurant list shows instead of deals');
          if (!document.querySelectorAll('#dlsList .tile').length) bad.push('no deals listed');
          return bad.join('; '); })()""")
        check(tag + " deals: switch on one line, deals listed instead of restaurants", not d, d)
        if shots:
            pg.screenshot(path=os.path.join(OUT, "deals_%s.png" % tag))
        check(tag + " deals: no script errors", not errs, " | ".join(errs[:3]))
        c.close()


def desktop_checks(b, base, shots):
    # Wikimedia answers HTTP 400 to non-standard thumbnail widths (the map card asked for 400px, Dec 7)
    c, pg, errs = open_page(b, base, 1366, 768, phone=False)
    bad = pg.evaluate("""(() => { const ok = new Set([20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840]), bad = new Set();
      const all = [...ITEMS, ...ANYTIME, ...RESTAURANTS, ...(typeof DROPS !== 'undefined' ? DROPS : [])].map(x => x.img).filter(u => u && /wikimedia\\.org/.test(u));
      for (const u of all) for (const w of [300, 400, 500, 700, 960]) { const r = imgSized(u, w), m = r.match(/\\/(\\d+)px-[^/]+$|[?&]width=(\\d+)/);
        if (m && !ok.has(+(m[1] || m[2]))) bad.add(w + ' -> ' + r.slice(-60)); }
      return [...bad].slice(0, 8); })()""")
    check("Wikimedia photos are only asked for at widths Wikimedia serves", not bad, "; ".join(bad))
    # hovering a card's heart near its lower edge must not move it out from under the cursor
    # (hover used to set translateY(-50%) on every card's heart, so it flickered; user video, 2026-12-09)
    pg.evaluate("(()=>{const b=[...document.querySelectorAll('.tile:not(.open) .save')].find(b=>b.offsetParent);if(b)b.scrollIntoView({block:'center'})})()")
    time.sleep(0.4)
    r = pg.evaluate("(()=>{const b=[...document.querySelectorAll('.tile:not(.open) .save')].find(b=>b.offsetParent);if(!b)return null;window.__hb=b;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.bottom-3,r.top]})()")
    if r:
        pg.mouse.move(r[0], r[1])
        time.sleep(0.3)
        # sample for ~0.8 s: a flickering heart bounces, so one sample can land mid-bounce
        d = pg.evaluate("""(async()=>{const b=window.__hb;let worst=0,lost=0;
          for(let i=0;i<14;i++){const t=b.getBoundingClientRect().top-%f;if(Math.abs(t)>Math.abs(worst))worst=t;if(!b.matches(':hover'))lost++;await new Promise(r=>setTimeout(r,60))}
          return Math.abs(worst)<4&&!lost?'':'heart moved up to '+Math.round(worst)+'px, lost hover '+lost+'/14 times'})()""" % r[2])
        check("1366x768 card heart stays under the cursor when hovered at its edge", not d, d)
    else:
        check("1366x768 card heart: no card with a heart (nothing to test)", True)
    c.close()
    # the wide-screen side rail ("Got plans tonight?") stays put and never scrolls on its own (the user, 2026-12-07)
    for w, h in [(1920, 1080), (1920, 760)]:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h, phone=False)
        time.sleep(1.5)
        pg.mouse.wheel(0, 1500)
        time.sleep(0.8)
        d = pg.evaluate(r"""()=>{const i=document.querySelector('#mapRail .mr-in');if(!i)return 'no rail';
          const cs=getComputedStyle(i),r=i.getBoundingClientRect(),bad=[];
          if(/auto|scroll/.test(cs.overflowY))bad.push('rail scrolls ('+cs.overflowY+')');
          if(i.scrollHeight>i.clientHeight+1)bad.push('content cut '+i.scrollHeight+'>'+i.clientHeight);
          if(r.top<0||r.bottom>innerHeight)bad.push('not pinned in view '+Math.round(r.top)+'..'+Math.round(r.bottom));
          return bad.join('; ')}""")
        check(tag + " side rail: pinned, fits the window, no scrollbar of its own", not d, d)
        # left rail says "Top picks for today"; Coming up lives in a right rail that grows as you scroll (the user, 2026-12-07)
        d = pg.evaluate(r"""()=>{const bad=[],h=[...document.querySelectorAll('#mapRail h3')].map(x=>x.textContent);
          if(!h.some(t=>/^Top picks for /.test(t)))bad.push('no "Top picks for ..." ('+h.join(', ')+')');
          if(h.includes('Coming up'))bad.push('Coming up still in the left rail');
          const r2=document.getElementById('mapRail2');if(!r2||!r2.offsetWidth)return bad.concat('no right rail').join('; ');
          const a=r2.getBoundingClientRect(),l=document.getElementById('list').getBoundingClientRect();
          if(a.left<l.right)bad.push('right rail overlaps the list');if(a.right>innerWidth)bad.push('right rail runs off the page');
          if(!r2.querySelectorAll('.mr-row').length)bad.push('right rail empty');return bad.join('; ')}""")
        check(tag + " rails: Top picks for today on the left, Coming up on the right", not d, d)
        if h == 1080:
            c.close()
            c, pg, errs = open_page(b, base, w, h, phone=False)
            time.sleep(1.5)
            n0 = pg.evaluate("document.querySelectorAll('#mapRail2 .mr-row').length")
            for _ in range(4):
                pg.mouse.wheel(0, 2500)
                time.sleep(0.4)
            n1 = pg.evaluate("document.querySelectorAll('#mapRail2 .mr-row').length")
            check(tag + " right rail: more Coming up events load as you scroll", n1 > n0, "%d -> %d" % (n0, n1))
        c.close()
    # the restaurant line under the day list opens Restaurants (it did nothing, the user 2026-12-07)
    c, pg, errs = open_page(b, base, 1366, 768, phone=False)
    time.sleep(1)
    if pg.evaluate("!!document.querySelector('#restBar .tnrest')"):
        pg.click("#restBar .tnrest")
        time.sleep(0.8)
        d = pg.evaluate("curView==='restView'&&!document.getElementById('restView').hidden&&document.querySelectorAll('#restLists .tile').length>0")
        check("1366x768 restaurant line opens the Restaurants tab", d)
    c.close()
    for w, h in DESKTOPS:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h, phone=False)
        time.sleep(1.5)
        o = pg.evaluate(LABELS)
        check(tag + " map: no labels on top of each other", not o, "; ".join(o))
        # town lights stay soft (user, 2026-12-07: big amber glows were too bright and distracting)
        gl = pg.evaluate(r"""()=>{const g=document.querySelector('.m-glow');if(!g)return 'none';const cs=getComputedStyle(g);
          const a=Math.max(...[...cs.backgroundImage.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map(m=>+m[1]));
          return (parseFloat(cs.width)<=110&&a<=0.55)?'':'glow '+cs.width+' alpha '+a}""")
        check(tag + " map: town lights are soft", not gl, gl)
        ov = pg.evaluate(OVERFLOW)
        check(tag + " map look: no sideways scroll", not ov, ov)
        d = pg.evaluate(MAPVARS)
        check(tag + " map: keeps its own colours", not d, d)
        d = pg.evaluate(THEME)
        check(tag + " map look: cards, photos and colours follow the theme", not d, d)
        d = pg.evaluate(BADGE)
        check(tag + " calendar: one filled badge per card", not d, d)
        d = pg.evaluate(FOOT)
        check(tag + " footer: three groups, links and display switches on one line", not d, d)
        if shots:
            pg.query_selector("#mapHero").screenshot(path=os.path.join(OUT, "map_%s.png" % tag))
        check(tag + " map look: no script errors", not errs, " | ".join(errs[:3]))
        c.close()
    for w, h in [(1366, 768), (1600, 900)]:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h, phone=False)
        pg.wait_for_function("document.querySelectorAll('.ms-day .wxsvg').length > 0", timeout=8000)
        d = pg.evaluate("""(()=>{const b=[...document.querySelectorAll('.ms-day')].filter(x=>x.offsetWidth);
          const bad=b.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.dataset.k);
          return {days:b.length,icons:b.filter(x=>x.querySelector('.wxsvg')).length,bad};})()""")
        check(tag + " day strip: every day with a forecast shows a weather icon", d["days"] and d["icons"] == d["days"] and not d["bad"], str(d))
        c.close()
    # week view: an event listed on several days opens under the copy that was clicked (user, 2026-12-07:
    # Winter Walk of Lights on Wednesday opened under Monday's copy, off screen, so "nothing happens")
    c, pg, errs = open_page(b, base, 1300, 900, path="?look=map#w=" + __import__("datetime").date.today().isoformat(), phone=False)
    d = pg.evaluate("""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const ts=[...document.querySelectorAll('#list .list > .tile[data-k]')];
      const by={};ts.forEach(t=>(by[t.dataset.id]=by[t.dataset.id]||[]).push(t));const id=Object.keys(by).find(k=>by[k].length>1);if(!id)return 'no event listed on two days';
      const last=by[id][by[id].length-1],k=last.dataset.k;last.scrollIntoView({block:'center'});last.querySelector('.topen').click();await w(700);
      const p=document.querySelector('.dpanel.lpanel');if(!p)return 'no details opened';const pb=p.previousElementSibling&&p.parentElement.querySelectorAll(':scope > .tile[data-k="'+k+'"]').length;
      const same=[...p.parentElement.querySelectorAll(':scope > .tile')].some(t=>t.dataset.id===id&&t.dataset.k===k);
      return same?'':'details for '+id+' opened under another day than '+k;})()""")
    check("1300x900 week view: an event on several days opens under the card you clicked", not d, d)
    check("1300x900 week view: no script errors", not errs, " | ".join(errs[:3]))
    c.close()
    # a refused forecast (daily limit) falls back to the saved one instead of no weather
    c = new_ctx(b, viewport={"width": 1366, "height": 768})
    pg = c.new_page()
    pg.goto(base + "?look=map"); pg.wait_for_load_state("load")
    pg.wait_for_function("document.querySelectorAll('.ms-day .wxsvg').length > 0", timeout=10000)
    pg.evaluate("(()=>{const c=JSON.parse(localStorage.getItem('dmvWx'));c.t-=7200e3;localStorage.setItem('dmvWx',JSON.stringify(c));})()")
    c.unroute("https://api.open-meteo.com/**")
    c.route("https://api.open-meteo.com/**", lambda r: r.fulfill(status=429, content_type="application/json", body='{"error":true,"reason":"Daily API request limit exceeded."}'))
    pg.reload(); pg.wait_for_load_state("load"); time.sleep(2.5)
    n = pg.evaluate("document.querySelectorAll('.ms-day .wxsvg').length")
    check("weather: refused forecast falls back to the saved one", n > 0, "%d icons" % n)
    c.close()
    # town panel shows venue + description when the window is tall enough, drops them when short (user, 2026-12-07)
    PANEL = r"""(()=>{const p=document.getElementById('mhPanel');if(!p||p.hidden)return {err:'panel not open'};
      const vis=s=>[...p.querySelectorAll(s)].filter(x=>x.offsetHeight>0).length,r=p.querySelectorAll('.m-row').length;
      const wide=[...p.querySelectorAll('.m-row')].some(x=>x.scrollWidth>x.clientWidth+2);
      return {rows:r,rw:vis('.m-rw'),rn:vis('.m-rn'),wide};})()"""
    for w, h, want in [(1600, 1200, True), (1280, 640, False)]:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h, path="?look=map&maptown=Baltimore&maphour=21", phone=False)
        time.sleep(1)
        d = pg.evaluate(PANEL)
        if d.get("err"):
            check(tag + " town panel opens", False, d["err"])
        elif want:
            check(tag + " town panel: rows show venue and description when there's room", d["rows"] and d["rw"] == d["rows"] and d["rn"] > 0 and not d["wide"], str(d))
        else:
            # late in the day few of the town's events are left and 2 rows fit with their notes, so only 3+ rows must go compact
            check(tag + " town panel: short window keeps rows compact", d["rows"] and (d["rn"] == 0 or d["rows"] < 3) and not d["wide"], str(d))
        check(tag + " town panel: no script errors", not errs, " | ".join(errs[:3]))
        c.close()
    for w, h in TABLETS + [(1366, 768)]:
        head_check(b, base, w, h)
    for w, h in TABLETS:
        tag = "%dx%d" % (w, h)
        c, pg, errs = open_page(b, base, w, h, phone=False)
        ov = pg.evaluate(OVERFLOW)
        check(tag + " tablet: no sideways scroll", not ov, ov)
        d = pg.evaluate(THEME)
        check(tag + " tablet: cards, photos and colours follow the theme", not d, d)
        d = pg.evaluate(FOOT)
        check(tag + " tablet: footer in three groups, nothing runs off the edge", not d, d)
        check(tag + " tablet: no script errors", not errs, " | ".join(errs[:3]))
        c.close()
    # the classic look still loads cleanly
    c = new_ctx(b, viewport={"width": 1366, "height": 768})
    pg = c.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(base + "?look=classic")
    pg.wait_for_load_state("load")
    time.sleep(2)
    check("classic look: no script errors", not errs, " | ".join(errs[:3]))
    d = pg.evaluate(CLASSIC)
    check("classic look: cards keep their outline", not d, d)
    d = pg.evaluate("document.querySelectorAll('footer .fgrp').length")
    check("classic look: footer keeps its old layout", not d, "%s groups" % d)
    FSHAPE = "[...document.querySelectorAll('footer *')].map(e => e.tagName + '.' + e.className + '#' + e.id).join(' ')"
    fresh = pg.evaluate(FSHAPE)
    c.close()
    # switching from the map look puts every footer element back where the classic look has it
    c, pg, errs = open_page(b, base, 1366, 768, phone=False)
    pg.click("#lookBtn")
    time.sleep(1.5)
    back = pg.evaluate(FSHAPE)
    check("map -> classic switch: footer is the classic footer again", back == fresh, "differs")
    check("map -> classic switch: no script errors", not errs, " | ".join(errs[:3]))
    c.close()


# Wikimedia turns away busy shared connections with HTTP 429 (iPhone on iCloud Private Relay showed an endless shimmer, the user Dec 8):
# every Wikimedia address is refused; the open sheet's photo must still load (WordPress image CDN fallback)
def wiki_429_check(b, base):
    c = new_ctx(b, viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    c.route("https://upload.wikimedia.org/**", lambda r: r.fulfill(status=429, body=""))
    pg = c.new_page()
    pg.goto(base + "?look=map#e=vol-wreaths&d=2026-12-19")
    pg.wait_for_load_state("load")
    ok = False
    for _ in range(30):
        time.sleep(0.5)
        ok = pg.evaluate("""(() => { const i = [...document.querySelectorAll('.thumb img.tfg')].find(x => /Wreaths_Across/.test(x.src) && x.getBoundingClientRect().width > 200);
          return !!i && i.classList.contains('in') && i.naturalWidth > 0; })()""")
        if ok:
            break
    check("390x844 Wikimedia refuses every photo: sheet photo still loads", ok)
    c.close()


# At 9:20 PM the picks roll over to tomorrow: the first switch button must say Tomorrow like the headline (the user, Dec 8)
LATE_CLOCK = """(()=>{const RD=Date,fix=new RD(2026,11,8,21,20).getTime(),off=fix-RD.now();
class D extends RD{constructor(...a){if(!a.length)super(RD.now()+off);else super(...a);}static now(){return RD.now()+off;}}window.Date=D;})();"""
LATE_WORDS = """(() => { const vis = e => e && e.getBoundingClientRect().width > 0;
  const b = [...document.querySelectorAll('[data-tn="tonight"]')].find(vis), h = [...document.querySelectorAll('h1')].find(h => vis(h) && /plans/i.test(h.textContent));
  if (!b || !h) return 'no switch or headline';
  const tm = /tomorrow/i.test(h.textContent);
  return (tm ? b.textContent === 'Tomorrow' : b.textContent === 'Tonight') ? '' : 'headline "' + h.textContent.trim() + '" but button "' + b.textContent + '"'; })()"""


def late_check(b, base):
    for w, h, path, ph in [(390, 844, "?look=map", True), (1366, 850, "?look=classic", False)]:
        c = new_ctx(b, viewport={"width": w, "height": h}, is_mobile=ph, has_touch=ph, device_scale_factor=1)
        c.add_init_script(LATE_CLOCK)
        pg = c.new_page()
        pg.goto(base + path)
        pg.wait_for_load_state("load")
        time.sleep(3)
        d = pg.evaluate(LATE_WORDS)
        check("%dx%d %s 9:20 PM: switch button matches the headline" % (w, h, path[6:]), not d, d)
        c.close()


def photo_urls():
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    return sorted(set(re.findall(r'\bimg\s*:\s*"(https?://[^"]+)"', html)))


def photos_check(b):
    """Every photo URL in the data still loads, checked the way visitors load it: as an <img> in Edge.
    (A plain script fetch gets 403/404/timeouts from hosts that serve browsers fine, so it gave false alarms.)
    Wikimedia throttles bursts, so it gets a slow lane; a photo that fails is retried once before it counts."""
    urls = photo_urls()
    pg = b.new_page()
    pg.goto("https://eseto9.github.io/DMVActivities/manifest.webmanifest")  # an https page, like the live site
    js = """async ([U, lanes, gap]) => {
      const one = u => new Promise(r => { const i = new Image(); const t = setTimeout(() => r(false), 25000);
        i.onload = () => { clearTimeout(t); r(i.naturalWidth > 0); }; i.onerror = () => { clearTimeout(t); r(false); }; i.src = u; });
      const bad = []; let k = 0;
      await Promise.all(Array.from({length: lanes}, async () => { while (k < U.length) { const u = U[k++];
        if (!(await one(u))) { await new Promise(r => setTimeout(r, 4000)); if (!(await one(u))) bad.push(u); }
        if (gap) await new Promise(r => setTimeout(r, gap)); } }));
      return bad; }"""
    wm = [u for u in urls if "wikimedia.org" in u]
    other = [u for u in urls if "wikimedia.org" not in u]
    bad = pg.evaluate(js, [other, 12, 0]) + pg.evaluate(js, [wm, 2, 800])
    pg.close()
    check("photos: all %d photo URLs load in a browser" % len(urls), not bad,
          "%d dead:\n  " % len(bad) + "\n  ".join(u[:120] for u in bad[:60]))


def main():
    shots = "--shots" in sys.argv
    if shots:
        os.makedirs(OUT, exist_ok=True)
    srv, base = serve()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel="msedge")
            phone_checks(b, base, shots)
            desktop_checks(b, base, shots)
            wiki_429_check(b, base)
            late_check(b, base)
            if "--photos" in sys.argv:
                photos_check(b)
            b.close()
    finally:
        srv.shutdown()
    bad = [r for r in results if not r[1]]
    print("\n%d checks, %d failed" % (len(results), len(bad)))
    if shots:
        print("screenshots in " + OUT)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
