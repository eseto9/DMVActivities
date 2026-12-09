"""The one way to push Flyer & Fork DMV. Use it for every push: interactive sessions, the morning refresh, anything.

usage:  python -I tools/push.py              push, then wait for the live site and screenshot it
        python -I tools/push.py --no-live    push only

1. Refuses if tracked files have uncommitted changes (commit first; untracked p.html etc. are fine).
2. Fetches and rebases the local commits onto origin/main (the Instagram poster and the morning refresh
   push on their own). A rebase conflict is aborted and reported; nothing is forced.
3. Stamps phone.js?v= and map.js?v= in index.html with a hash of each file, so phones never keep a
   stale copy. Commits the stamp if it changed. (No more bumping the numbers by hand.)
3b. Runs build-pages.js on a throwaway copy of HEAD; if it fails, nothing is pushed (the publish workflow
   runs the same script, and a failure there leaves the live site old: Dec 8, a 10-minute NOT LIVE wait).
4. Pushes HEAD to main; if the remote moved in the meantime, fetches, rebases and tries again (3 tries).
5. Waits until https://eseto9.github.io/DMVActivities serves exactly the pushed index.html, phone.js and
   map.js (up to 10 minutes), then saves a phone-width screenshot of the live site to tools/out/ and prints
   its path. Exit code 0 only if the push landed AND the live site matches (or --no-live).
"""
import hashlib, os, re, subprocess, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = "https://eseto9.github.io/DMVActivities/"
EMAIL = "302270637+eseto9@users.noreply.github.com"
STAMPED = ("phone.js", "map.js")
FILES = ("index.html",) + STAMPED


def git(*a, check=True):
    r = subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    if check and r.returncode:
        raise SystemExit("git %s failed:\n%s%s" % (" ".join(a), r.stdout, r.stderr))
    return r


def say(s):
    print(s, flush=True)


def rebase():
    git("fetch", "-q", "origin", "main")
    if git("merge-base", "--is-ancestor", "origin/main", "HEAD", check=False).returncode == 0:
        return
    r = git("rebase", "-q", "origin/main", check=False)
    if r.returncode:
        git("rebase", "--abort", check=False)
        raise SystemExit("REBASE CONFLICT with origin/main, nothing pushed. Someone else changed the same lines:\n" + r.stdout + r.stderr)
    say("rebased onto origin/main " + git("rev-parse", "--short", "origin/main").stdout.strip())


def stamp():
    p = os.path.join(ROOT, "index.html")
    html = open(p, encoding="utf-8", newline="").read()
    new = html
    for f in STAMPED:
        h = git("hash-object", f).stdout.strip()[:8]
        new = re.sub(re.escape(f) + r'\?v=[^"\'&]+', f + "?v=" + h, new)
    if new != html:
        open(p, "w", encoding="utf-8", newline="").write(new)
        git("add", "index.html")
        git("-c", "user.email=" + EMAIL, "commit", "-q", "-m",
            "Stamp phone.js and map.js versions so phones load the new copies\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
        say("stamped script versions")


def sha(b):
    return hashlib.sha256(b).hexdigest()


def fetch(path):
    req = urllib.request.Request(LIVE + path + "?cb=%d" % time.time(), headers={"Cache-Control": "no-cache", "User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=30).read()


def wait_live(rev):
    want = {f: sha(subprocess.run(["git", "show", rev + ":" + f], cwd=ROOT, capture_output=True).stdout) for f in FILES}
    t0 = time.time()
    while time.time() - t0 < 600:
        try:
            off = [f for f in FILES if sha(fetch(f)) != want[f]]
        except Exception as e:
            off = ["(fetch failed: %s)" % str(e)[:60]]
        if not off:
            say("LIVE: the site serves this push (%ds after pushing)" % (time.time() - t0))
            return True
        time.sleep(15)
    say("NOT LIVE after 10 minutes; still old: " + ", ".join(off))
    return False


def live_shot():
    from playwright.sync_api import sync_playwright
    out = os.path.join(ROOT, "tools", "out")
    os.makedirs(out, exist_ok=True)
    f = os.path.join(out, "live_%s.png" % time.strftime("%Y%m%d_%H%M%S"))
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pg = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(LIVE + "?look=map&cb=%d" % time.time())
        pg.wait_for_load_state("load")
        time.sleep(4)
        pg.screenshot(path=f)
        b.close()
    say("SCREENSHOT " + f)
    if errs:
        say("LIVE SCRIPT ERRORS: " + " | ".join(errs[:3]))
    return not errs


def build_check():
    """The publish workflow runs build-pages.js first; run it here on a copy so a break never reaches GitHub."""
    import shutil, tempfile
    tmp = tempfile.mkdtemp(prefix="dmv-build-")
    wt = os.path.join(tmp, "wt")
    git("worktree", "add", "-q", "--detach", wt, "HEAD")
    try:
        r = subprocess.run(["node", "build-pages.js"], cwd=wt, capture_output=True, text=True, encoding="utf-8")
        return r.returncode == 0, (r.stdout + r.stderr).strip()[-800:]
    finally:
        git("worktree", "remove", "--force", wt, check=False)
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    dirty = git("status", "--porcelain", "--untracked-files=no").stdout.strip()
    if dirty:
        raise SystemExit("Uncommitted changes to tracked files, commit them first:\n" + dirty)
    for attempt in range(3):
        rebase()
        stamp()
        ok, out = build_check()
        if not ok:
            raise SystemExit("NOT PUSHED: build-pages.js fails on this commit, so the live site would not update:\n" + out)
        r = git("push", "-q", "origin", "HEAD:main", check=False)
        if r.returncode == 0:
            break
        say("push rejected (%s), retrying" % (r.stderr.strip().splitlines() or ["?"])[-1])
    else:
        raise SystemExit("PUSH FAILED after 3 tries:\n" + r.stderr)
    rev = git("rev-parse", "HEAD").stdout.strip()
    say("PUSHED " + rev[:7] + " " + git("log", "-1", "--format=%s").stdout.strip())
    if "--no-live" in sys.argv:
        return
    ok = wait_live(rev)
    if ok:
        ok = live_shot()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
