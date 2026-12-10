/* Flyer & Fork DMV: phone layout for the map look (widths up to 640px). Loaded only in the map look (setLook in index.html).
   Desktop, tablet and the classic look never see any of this: every rule is inside the phone media query and keyed off body.look-map,
   and every behaviour checks ph() first.
   Parts: bottom tab bar, slim top bar, "Got plans tonight?" with tonight's / this weekend's top 3 as big photo cards,
   compact rows with the heart on the photo, slide-up sheets for an open event / restaurant / place (Back or swipe down closes),
   a Filters sheet, the heart menu as a small bottom sheet, zero-count chips hidden, no Top button. */
(() => {
  if (window.DMVPhone) return;
  const MQ = matchMedia("(max-width:640px)");
  const ph = () => MQ.matches && document.body.classList.contains("look-map");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => RM.matches || document.body.classList.contains("nomotion");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- styles ---------- */
  const P = "body.look-map";
  const css = `
#phTabs,#phHero,#phRHero,#phDHero,#phRseg,#phFilt,#phScrim,#phArow{display:none}
@media (max-width:640px){
${P}{--phtab:64px;padding-bottom:calc(var(--phtab) + env(safe-area-inset-bottom,0px))}
/* top bar: logo + search only, and it scrolls away (the day strip is the one pinned bar) */
${P} .topbar{position:relative!important;top:auto!important}
${P} .topbar .views,${P} .topbar a.iglink[href*="instagram"]{display:none!important}
${P} .topbar .brand>span{display:inline!important;font-size:1.3rem;white-space:nowrap}
${P} .topbar .tbr{display:flex!important;align-items:center;gap:8px;margin-left:auto}
${P} .topbar #savedBtn{order:-1;width:44px;height:44px;display:inline-grid!important;place-items:center;position:relative}
/* bottom tab bar */
${P} #phTabs{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:70;background:var(--cream,#fff8e6);border-top:1px solid var(--tbline,var(--line));padding:4px 4px env(safe-area-inset-bottom,0px);box-shadow:0 -4px 18px rgba(20,30,40,.06)}
${P} #phTabs button{flex:1 1 0;min-width:0;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:inherit;font-size:12px;font-weight:600;line-height:1.1;color:var(--muted);background:none;border:0;border-radius:12px;cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent}
${P} #phTabs button svg{width:24px;height:24px}
${P} #phTabs button[aria-current="page"]{color:var(--ink)}
${P} #phTabs button[aria-current="page"] svg{color:var(--brick)}
${P} #phTabs button[aria-current="page"]::before{content:"";position:absolute;top:0;left:30%;right:30%;height:3px;border-radius:0 0 3px 3px;background:var(--brick)}
${P} #phTabs .phn{position:absolute;top:5px;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--brick);color:#fff;font-size:12px;line-height:18px;text-align:center}
${P} #phTabs .phn[hidden]{display:none}
${P} #toTop{display:none!important}
${P} footer{padding-bottom:24px}
/* calendar first screen */
${P} #calView #phHero{display:block;order:-3;margin:4px 0 6px}
${P} :is(#phHero,#phRHero,#phDHero) h1{font:400 2.05rem/1.05 "Caprasimo",Georgia,serif;margin:6px 0 14px;color:var(--ink);letter-spacing:-.005em}
${P} :is(#phHero,#phRHero,#phDHero) h1 em{font-style:normal;color:var(--brick)}
${P} .phseg{display:flex;gap:4px;padding:4px;border-radius:999px;background:var(--chip,#efe7d6);margin:0 0 14px}
${P} .phseg button{flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;white-space:nowrap;font:inherit;font-size:15px;font-weight:600;color:var(--ink);background:none;border:0;border-radius:999px;cursor:pointer}
${P} :is(#phHero,#phRHero,#phDHero) .phseg button{font-size:14px}
${P} .phseg button[aria-pressed="true"]{background:var(--ink);color:var(--cream,#fff)}
${P} .phpicks{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -20px;padding:0 20px 8px;scroll-padding-inline:20px;scrollbar-width:none;overscroll-behavior-x:contain}
${P} .phpicks::-webkit-scrollbar{display:none}
${P} .phpick{flex:0 0 86%;scroll-snap-align:start;position:relative;background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 6px 20px rgba(20,30,40,.08)}
${P} .phpick:only-child{flex-basis:100%}
${P} .phpick a{display:block;color:inherit;text-decoration:none}
${P} .phpick .thumb{width:100%!important;height:auto!important;aspect-ratio:4/3;border-radius:0!important;margin:0!important}
/* the first screen fits: the photo gives up height on short screens so the Calendar's day bubbles show in full above the tab bar (the user, Dec 8) */
${P} :is(#phHero,#phRHero,#phDHero) .phpick .thumb{aspect-ratio:auto;height:clamp(130px,calc(100vh - 470px),58vw)!important;height:clamp(130px,calc(100dvh - 470px),58vw)!important}
/* measured fit: when a long pick title makes the card taller than the 470px guess, fitFirst() shrinks the photo just enough
   that the day bubbles still end above the tab bar (failed at 375x667 and 390x655, fixed 2026-12-07) */
${P} #phHero.phfit .phpick .thumb{height:var(--phth)!important}
${P} #phHero.phfit .phpick .pho{top:calc(var(--phth) - 40px)}
/* the One night only / Last day tag sits on the photo so a pick with a tag is no taller than one without (a rainy-day set of picks pushed the day bubbles under the tab bar, 2026-12-07) */
${P} :is(#phHero,#phRHero,#phDHero) .phpick .pho{position:absolute;left:12px;top:calc(clamp(130px,calc(100vh - 470px),58vw) - 40px);top:calc(clamp(130px,calc(100dvh - 470px),58vw) - 40px);margin:0;background:var(--cream,#fff8e6);border-radius:999px;padding:6px 11px;box-shadow:0 2px 8px rgba(0,0,0,.18);max-width:calc(100% - 24px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} .phpick .phk{display:inline-flex;align-items:center;gap:6px;position:absolute;left:12px;top:12px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink);background:var(--cream,#fff8e6);border-radius:999px;padding:6px 11px;box-shadow:0 2px 8px rgba(0,0,0,.15)}
${P} .phpick .phb{display:block;padding:12px 14px 14px}
${P} .phpick .pht{display:block;font-size:19px;font-weight:700;line-height:1.2;color:var(--ink);padding-right:2px}
${P} .phpick .phm{display:block;margin-top:5px;font-size:14px;line-height:1.35;color:var(--muted)}
${P} .phpick .phm b{color:var(--ink)}
${P} .phupd{margin:8px 20px 0;font-size:12.5px;color:var(--muted)}
${P} .phpick .pho{display:inline-block;margin-top:8px;font-size:12px;font-weight:700;color:var(--brick)}
${P} .phpick .save{position:absolute;right:10px;top:10px;margin:0;width:44px;height:44px;min-width:44px;border-radius:50%;background:var(--cream,#fff);box-shadow:0 2px 8px rgba(0,0,0,.18)}
${P} .phnone{margin:0;padding:16px;border:1px dashed var(--line);border-radius:14px;color:var(--muted);font-size:15px}
${P} .phdots{display:flex;justify-content:center;gap:6px;margin:6px 0 0}
${P} .phdots i{width:7px;height:7px;border-radius:50%;background:var(--line)}
${P} .phdots i.on{background:var(--ink)}
/* order: headline + picks, day strip, search + filters, list; the week line, Month and How it works go lower */
${P} #calView>#mapStrip{order:-2}
${P} #calView>#calFilt,${P} #calView>#chips,${P} #calView>#status,${P} #calView>.list,${P} #calView>#liveDay{order:-1}
${P} #calView>.cal{order:3;margin-top:24px}
${P} #calView>.followend{order:4}
${P} #mapStrip{top:0!important;z-index:30;transition:transform .25s ease}
${P}.phdown #mapStrip{transform:translateY(-115%)}
${P}.nomotion #mapStrip{transition:none}
@media (prefers-reduced-motion:reduce){${P} #mapStrip{transition:none}}
${P} #calFilt{gap:8px}
${P} #calView>#calFilt{display:none}
${P} #status .stbar{display:flex;align-items:center;flex-wrap:nowrap;gap:8px;width:100%}
${P} #status .stbar .whentog{flex:0 1 auto;min-width:0}
${P} #status .stbar .whentog button{padding-left:11px;padding-right:11px;white-space:nowrap}
${P} #status .stbar #filtBtn{margin-left:auto;flex:0 0 auto;white-space:nowrap}
${P} #phDay{position:fixed;left:0;right:0;top:var(--phsh,64px);z-index:29;display:flex;align-items:baseline;gap:10px;padding:10px 18px 9px;background:var(--bg);border:0;border-bottom:1px solid var(--line);border-radius:0;box-shadow:0 6px 12px -10px rgba(0,0,0,.25);
  font:inherit;color:var(--ink);text-align:left;cursor:pointer;transform:translateY(-140%);visibility:hidden;transition:transform .25s ease,top .25s ease,visibility 0s .25s}
${P} #phDay.on{transform:none;visibility:visible;transition:transform .25s ease,top .25s ease}
${P}.phdown #phDay{top:0}
${P} #phDay b{font-family:var(--phdf,inherit);font-size:21px;font-weight:var(--phdw,800);white-space:nowrap}
${P} #phDay span{font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P}.nomotion #phDay{transition:none}
@media (prefers-reduced-motion:reduce){${P} #phDay{transition:none}}
${P} #filtBtn{order:2;min-height:44px}
${P} #filtBtn.on{background:var(--ink);color:var(--cream,#fff);border-color:var(--ink)}
/* compact rows: bigger photo, heart on the photo, title at full width */
${P} .list>.tile{position:relative}
${P} .list>.tile .topen{gap:0;padding-right:4px;align-items:flex-start}
${P} .list>.tile .thumb{width:112px!important;height:112px!important;flex:0 0 112px;align-self:flex-start;margin-top:12px!important}
${P} .list>.tile .tbody{padding-right:10px!important;padding-top:12px!important;min-height:136px;box-sizing:border-box}
${P} .list>.tile>.save{position:absolute;left:75px;right:auto;top:14px;margin:0;width:44px;height:44px;min-width:44px;padding:0;transform:none;background:none!important;box-shadow:none!important;border:0!important;border-radius:50%;isolation:isolate;display:grid;place-items:center}
${P} .list>.tile>.save::before{content:"";position:absolute;inset:5px;border-radius:50%;background:color-mix(in srgb,var(--cream,#fff) 94%,transparent);box-shadow:0 1px 5px rgba(0,0,0,.22);z-index:-1}
${P} .list>.tile>.save svg{width:18px;height:18px}
${P} #anyChips{flex-wrap:wrap!important;overflow:visible!important}
${P} .tile .tmeta>*,${P} .tile .where,${P} .dateb,${P} .thrub,${P} .mstat,${P} .cuis,${P} .pickb,${P} .sob,${P} .lastb,${P} .rainb,${P} .savedb{font-size:max(12px,1em)}
${P} .tile .tmeta span,${P} .tile .tmeta b{font-size:12.5px}
/* open item: a slide-up sheet, photo on top, actions pinned at the bottom */
${P} .dpanel.lpanel,${P} #shared.phsheet{position:fixed!important;inset:0;z-index:90;margin:0!important;max-width:none!important;width:auto!important;border-radius:0!important;background:var(--surface,#fff);overflow-y:auto;overscroll-behavior:contain;padding:0 0 0!important;border:0!important;box-shadow:none!important;-webkit-overflow-scrolling:touch}
${P} .dpanel.lpanel.enter,${P} #shared.phsheet.enter{animation:phUp .28s cubic-bezier(.2,.8,.2,1)}
@keyframes phUp{from{transform:translateY(40%);opacity:.4}to{transform:none;opacity:1}}
${P}.nomotion .dpanel.lpanel,${P}.nomotion #shared.phsheet{animation:none!important}
@media (prefers-reduced-motion:reduce){${P} .dpanel.lpanel,${P} #shared.phsheet{animation:none!important}}
${P} .dpanel.lpanel::before,${P} #shared.phsheet::before{content:"";display:block;position:sticky;top:0;z-index:3;height:0;margin:0 auto}
${P} .phgrab{position:sticky;top:0;z-index:4;height:0}
${P} .phgrab i{position:absolute;left:50%;top:8px;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:rgba(255,255,255,.85);box-shadow:0 0 4px rgba(0,0,0,.3)}
${P} .dpanel.lpanel .pclose,${P} #shared.phsheet .tnclose{position:fixed!important;top:calc(10px + env(safe-area-inset-top,0px))!important;right:12px!important;left:auto!important;z-index:6;width:44px!important;height:44px!important;border-radius:50%;background:var(--cream,#fff)!important;box-shadow:0 2px 10px rgba(0,0,0,.25)}
${P} .dpanel.lpanel,${P} #shared.phsheet{display:flex!important;flex-direction:column}
${P} .dpanel.lpanel>*,${P} #shared.phsheet>*,${P} #shared.phsheet .tnpanel>*{flex-shrink:0!important}
${P} .dpanel.lpanel .tile,${P} #shared.phsheet .tile{overflow:visible!important;max-height:none!important}
/* a photo that would be cropped is shown whole at its own shape, not boxed in bars */
${P} .dpanel.lpanel .tile .thumb.lb,${P} #shared.phsheet .tile .thumb.lb{height:auto!important;max-height:none!important;min-height:0!important;aspect-ratio:auto!important;background:var(--chip,#efe7d6)}
${P} .dpanel.lpanel .tile .thumb.lb img.tfg,${P} #shared.phsheet .tile .thumb.lb img.tfg{position:static!important;display:block;width:100%!important;height:auto!important;max-height:70vh;object-fit:contain!important;transform:none!important}
${P} .dpanel.lpanel .tile .thumb.lb>:not(img.tfg),${P} #shared.phsheet .tile .thumb.lb>:not(img.tfg){display:none!important}
${P} .dpanel.lpanel>.tile,${P} #shared.phsheet .tnpanel .tile{display:block!important;width:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important;padding:0!important;background:none!important;max-width:none!important}
${P} .dpanel.lpanel .tile .topen,${P} #shared.phsheet .tile .topen{display:block!important;padding:0!important}
${P} .dpanel.lpanel .tile .thumb,${P} #shared.phsheet .tile .thumb{width:100%!important;height:62vw!important;max-height:340px;border-radius:0!important;margin:0!important;flex:none!important}
${P} .dpanel.lpanel .tile .tbody,${P} #shared.phsheet .tile .tbody{display:block;padding:16px 20px 0 20px}
${P} .dpanel.lpanel .tile .t4,${P} #shared.phsheet .tile .t4{font-size:23px;line-height:1.2;padding-right:0}
${P} .dpanel.lpanel .tile>.save,${P} #shared.phsheet .tile>.save{position:fixed!important;right:64px!important;left:auto!important;top:calc(10px + env(safe-area-inset-top,0px))!important;z-index:6;width:44px!important;height:44px!important;margin:0!important;border-radius:50%;background:var(--cream,#fff)!important;box-shadow:0 2px 10px rgba(0,0,0,.25)}
${P} .dpanel.lpanel .tdetail,${P} #shared.phsheet .tdetail{padding:6px 20px 24px!important}
${P} .dpanel.lpanel .tile,${P} #shared.phsheet .tnpanel{position:relative}
${P} .phbar{position:sticky;bottom:0;margin-top:auto!important;z-index:5;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:var(--surface,#fff);border-top:1px solid var(--line);box-shadow:0 -6px 16px rgba(20,30,40,.06)}
${P} .phbar>a,${P} .phbar>button{flex:1 1 0;min-width:0;min-height:50px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-size:16px;font-weight:700;white-space:nowrap;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-decoration:none;cursor:pointer;margin:0!important;padding:0 10px}
${P} .phbar>a.txt{background:var(--ink);color:var(--cream,#fff);border-color:var(--ink)}
${P} .phbar>a.txt .lbl-touch{display:inline}
${P} .phbar .ico{width:20px;height:20px}
${P} .phcalm{position:absolute;left:16px;right:16px;bottom:calc(100% + 8px);display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:var(--surface);border:1px solid var(--line);box-shadow:0 10px 30px rgba(20,30,40,.2)}
${P} .phcalm[hidden]{display:none}
${P} .phcalm button{min-height:48px;width:100%;margin:0!important;justify-content:center;font-size:16px!important}
${P} #shared.phsheet .tnh{display:none}
${P} #shared.phsheet .tnpanel{border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important;padding:0!important;background:none!important;max-width:none!important}
${P} #shared.phsheet>*:not(.tnpanel):not(.phbar):not(.phgrab):not(.phtag){margin-left:20px!important;margin-right:20px!important}
${P} #shared.phsheet .tdetail .note{display:block!important;-webkit-line-clamp:unset!important;line-clamp:none!important;max-height:none!important;overflow:visible!important}
${P} #shared.phsheet .phtag{position:absolute;left:12px;top:calc(10px + env(safe-area-inset-top,0px));z-index:6;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:var(--cream,#fff8e6);color:var(--ink);border-radius:999px;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,.2)}
html.phlock,html.phlock body{overflow:hidden!important}
html.phlock #phTabs{visibility:hidden}
/* Filters sheet */
${P} #phScrim{display:block;position:fixed;inset:0;z-index:85;background:rgba(15,20,28,.45);opacity:0;pointer-events:none;transition:opacity .2s}
${P} #phScrim.on{opacity:1;pointer-events:auto}
${P} #phFilt{display:flex;flex-direction:column;position:fixed;left:0;right:0;bottom:0;z-index:88;max-height:88vh;background:var(--cream,#fff8e6);border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.2);transform:translateY(105%);transition:transform .28s cubic-bezier(.2,.8,.2,1);visibility:hidden}
${P} #phFilt.on{transform:none;visibility:visible}
${P}.nomotion #phFilt,${P}.nomotion #phScrim{transition:none}
@media (prefers-reduced-motion:reduce){${P} #phFilt,${P} #phScrim{transition:none}}
${P} #phFilt .phfh{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px 20px}
${P} #phFilt .phfh h2{margin:0;font:400 1.5rem/1.1 "Caprasimo",Georgia,serif;color:var(--ink)}
${P} #phFilt .phfx{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);display:grid;place-items:center;cursor:pointer}
${P} #phFilt .phfb{overflow-y:auto;padding:4px 20px 12px;overscroll-behavior:contain}
${P} #phFilt .phfs{margin:14px 0 0}
${P} #phFilt .phfs>h3{margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
${P} #phFilt .areas{display:block!important;margin:0;position:relative}
${P} #phFilt .areas label{top:50%!important;transform:translateY(-50%);z-index:1;pointer-events:none}
${P} #phFilt .areas select{min-height:48px;width:100%;font-size:16px}
${P} #phFilt #freeTgl{display:inline-flex!important;min-height:44px}
${P} #phFilt #chips{display:block!important;margin:0}
${P} #phFilt #chips .catrow{flex-wrap:wrap!important;overflow:visible!important;gap:8px!important;margin:0!important;padding:0!important;mask-image:none!important;-webkit-mask-image:none!important}
${P} #phFilt #chips .catrow button{min-height:44px}
${P} #phFilt #chips .catrow button.xtra{display:inline-flex!important}
${P} #phFilt #chips .cmore{display:none!important}
${P} #phFilt select#phSort{min-height:48px;width:100%;font:inherit;font-size:16px;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:0 12px}
${P} #phFilt .phff{display:flex;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--cream,#fff8e6)}
${P} #phFilt .phff button{flex:1 1 0;min-height:50px;font:inherit;font-size:16px;font-weight:700;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}
${P} #phFilt .phff button.go{background:var(--ink);color:var(--cream,#fff);border-color:var(--ink)}
/* heart menu: a small bottom sheet instead of a box over the next card */
${P} #hmenu{position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:0!important;z-index:95;width:auto!important;max-width:none!important;border-radius:20px 20px 0 0!important;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px))!important;box-shadow:0 0 0 100vmax rgba(15,20,28,.45),0 -8px 30px rgba(0,0,0,.2)!important;display:flex;flex-direction:column;gap:8px}
${P} #hmenu[hidden]{display:none!important}
${P} #hmenu .hmt{font-size:15px;font-weight:700;padding:0 4px 4px}
${P} #hmenu button{min-height:50px;font-size:16px!important;width:100%;text-align:left;padding:0 14px!important}
/* Restaurants: New restaurants / Menu drops switch at the top of the tab */
html.phv-rest body.look-map #phRseg{display:flex;margin:14px 0 6px}
/* three choices since Deals (2026-12-07): each sized to its words so "New restaurants" never wraps */
${P} #phRseg button{flex:1 1 auto;padding:0 10px}
/* the switch sits right under the tab's headline (segPlace moves it there), like every other tab (the user, Dec 7) */
${P} :is(#phRHero,#phDHero)>h1+#phRseg{margin:0 0 10px}
/* Places: one row, the area picker + a Filters chip; Free only and the kinds of place live in the Filters sheet (the user, Dec 7) */
html.phv-any ${P} #phArow{display:flex;align-items:center;gap:8px;margin:0 0 12px}
html.phv-any ${P} #phArow>.areas{flex:1 1 auto;min-width:0;margin:0!important}
html.phv-any ${P} #phArow>.areas select{width:100%}
html.phv-any ${P} #phArow>#phAnyF{flex:0 0 auto;white-space:nowrap}
${P} #phAnyF.on{background:var(--ink);color:var(--cream,#fff);border-color:var(--ink)}
html.phv-any ${P} #anyView>#anyChips{display:none!important}
${P} #phFilt[data-mode=any] :is([data-s=area],[data-s=sort]){display:none}
${P} #phFilt #anyChips{display:flex!important;flex-wrap:wrap!important;gap:8px!important;margin:0!important;padding:0!important;overflow:visible!important;mask-image:none!important;-webkit-mask-image:none!important}
${P} #phFilt #anyFree{display:inline-flex!important;min-height:44px}
/* Restaurants first screen: the same headline + switch + swipe cards as the Calendar (the user, Dec 8) */
html.phv-rest body.look-map:not(.drops):not(.deals) #phRHero{display:block;margin:8px 0 10px}
html.phv-rest body.look-map:not(.drops):not(.deals) .hero :is(.hsplit,#tonight,.skyline){display:none!important}
html.phv-rest body.look-map:not(.drops):not(.deals) .hero{padding:0}
html.phv-rest body.look-map:not(.drops):not(.deals) .hero .hpanel{background:none;border:0;box-shadow:none;border-radius:0}
${P} #phRHero .herofilt{display:flex;flex-wrap:nowrap;gap:8px;margin:12px 0 0;padding:0}
${P} #phRHero .herofilt>*{flex:1 1 0;min-width:0}
/* area picker wide, Surprise me compact (the user, Dec 8) */
${P} #phRHero .herofilt>:first-child{flex:1 1 auto}
${P} #phRHero .herofilt>[data-surprise]{flex:0 0 auto;padding-inline:14px}
/* Menu drops first screen: same headline + switch + swipe cards (the user, Dec 8) */
html.phv-rest body.look-map.drops #phDHero{display:block;margin:8px 0 14px}
html.phv-rest body.look-map.drops header.hero{display:none!important}
${P} #phRHero .phsur{display:flex;gap:8px;margin:10px 0 0}
${P} #phRHero .phsur button{flex:1 1 0;min-height:44px;font:inherit;font-size:15px;font-weight:600;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}
${P} #phRHero .phsur button.go{background:var(--ink);color:var(--cream,#fff);border-color:var(--ink)}
/* restaurants slideshow caption: darker scrim so white text reads over light photos */
${P} #hShow .hs-cap,${P} #hShow .hs-link{text-shadow:0 1px 3px rgba(0,0,0,.6)}
${P} #hShow::after{content:"";position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(to top,rgba(10,14,20,.86),rgba(10,14,20,.55) 45%,transparent);pointer-events:none;z-index:1}
/* tap targets */
${P} .chips button,${P} #restChips button,${P} #drpChips button,${P} #anyChips button,${P} .catrow button{min-height:44px}
${P} .linkbtn,${P} .howpick summary{min-height:44px;display:inline-flex;align-items:center}
${P} :is(#drpChips,#dlsChips) button.ph0{display:none}
${P} .topbar .brand{min-height:44px;min-width:44px;display:inline-flex;align-items:center}
${P} #tbSB{width:44px!important;height:44px!important}
${P} #msNav button{min-width:44px;min-height:44px}
${P} #msActs .linkbtn{min-height:44px}
${P} #status .vtog button{min-height:44px}
${P} #areaSel{min-height:44px}
${P} .tnsurp,${P} .rqtoggle,${P} #tonight .tnseg button,${P} #tonight [data-rpm]{min-height:44px}
${P} #hShow .hs-arr{width:44px!important;height:44px!important}
${P} footer a{padding-left:6px;padding-right:6px}
${P} footer button{min-height:44px!important}
/* ---- theme pass (Dec 7, 2026): layers that read apart, photo fill behind letterboxed photos, one job per colour ---- */
/* the theme's values (page, lines, track, card lift, colour jobs, photo fill, chip shape) live in index.html's body.look-map block since Dec 7; phones keep only sizes here */
/* 1. layers */
${P} .phseg,${P} #status .vtog{background:var(--phtrack)}
${P} .phdots i{background:color-mix(in srgb,var(--ink) 22%,var(--bg))}${P} .phdots i.on{background:var(--ink)}
${P} #phDay{border-bottom-color:var(--line)}
/* 2. photo fill (copy added by photoFill below, at every width of the map look) */
${P} .phpick .thumb img.tbg{filter:blur(22px) saturate(1.1) brightness(.88)}
/* ---- theme pass 2 (Dec 7, 2026): two control shapes, calmer row text, heart off the photo, one headline on every tab, swipe titles capped ---- */
/* 1. two control shapes. Every segmented switch looks like .phseg (pill track in --phtrack, navy selected pill);
      every single button (toggles, Filters, area picker, Surprise me, chips, Show more) is one chip: full pill, --surface, 1px --line, 44px */
${P} .phseg button{font-size:14px}
${P} #status .vtog{display:flex;flex:1 1 auto;min-width:0;gap:4px;padding:4px;margin:0;border-radius:999px;background:var(--phtrack)}
${P} #status .vtog button{flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;white-space:nowrap;font:inherit;font-size:14px;font-weight:600;color:var(--ink);background:none;border:0;border-radius:999px;box-shadow:none}
${P} #status .vtog button[aria-pressed="true"]{background:var(--ink);color:var(--cream,#fff)}
${P} #status .stbar #filtBtn{flex:0 0 auto}
${P} :is(.freet,.filtbtn,.tnsurp,.rquick button,.chips button,.catrow button,button.more,.phsur button){min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;font-size:14px;font-weight:600;line-height:1.2}
${P} .phsur button{border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);box-shadow:none}
${P} .freet{padding-left:8px}
${P} #status .freet{margin-left:0}
${P} .phsur button.go{background:var(--ink);border-color:var(--ink);color:var(--cream,#fff)}
${P} .areas select{min-height:44px;height:44px;box-sizing:border-box;font-size:14px;font-weight:600}
${P} #phFilt .areas select,${P} #phFilt select#phSort{min-height:44px;height:44px;border-radius:999px}
/* 2. list rows read in order: title, then the time (ink), the price, the town (muted); the crowd line stays smallest */
${P} .list>.tile .where{font-size:14px;line-height:1.3;color:var(--muted)}
${P} .list>.tile .tmeta .time{font-size:14px;line-height:1.3;font-weight:600;color:var(--ink)}
${P} .list>.tile .tmeta :is(.price,.pshort,.pfull){font-size:13px}
/* 3. the row heart moves off the photo to the card's top right corner (44px tap area, 30px circle); the title keeps clear of it */
${P} .list>.tile>.save{left:auto;right:0;top:0}
${P} .list>.tile>.save::before{inset:8px;box-shadow:none;background:var(--chip,#efe7d6)}
${P} .list>.tile>.save svg{width:16px;height:16px}
${P} .list>.tile .tbody{padding-right:6px!important}
/* the whole title keeps clear of the heart (a one-line float let the 2nd line run under it, and Safari ignores the float in a clamped title: the user, 2026-12-07); a long title may take a third line instead of being cut */
${P} .list>.tile .t4{padding-right:34px;box-sizing:border-box}
${P} .list>.tile:not(.open) .t4{-webkit-line-clamp:3;line-clamp:3}
/* 4. Places, Movies and Saved get the same compact headline as the other tabs: no sticker, subtitle, skyline or empty gap */
html:is(.phv-any,.phv-mov,.phv-sav,.phv-deal) ${P} header.hero{padding:0!important;margin:0!important;min-height:0!important;background:none}
html:is(.phv-any,.phv-mov,.phv-sav,.phv-deal) ${P} header.hero :is(.skyline,.heroart,.lede,.hdraw,#heroFilt,#hShow){display:none!important}
html:is(.phv-any,.phv-mov,.phv-sav,.phv-deal) ${P} header.hero :is(.hpanel,.hsplit,.hleft,.hero-top,.hero-copy){display:block;padding:0!important;margin:0!important;min-height:0!important;height:auto!important;background:none!important;border:0!important;box-shadow:none!important}
html:is(.phv-any,.phv-mov,.phv-sav,.phv-deal) ${P} header.hero h1{font:400 2.05rem/1.05 "Caprasimo",Georgia,serif;margin:10px 0 14px;padding:0;color:var(--ink);letter-spacing:-.005em;max-width:none;text-wrap:wrap}
${P} #anyView,${P} #savedView{padding-top:0}
${P} #savedView>#savedList{margin-top:0}
${P} #anyView>#anyChips,${P} #movView>#movStatus{margin-top:0}
/* 5. swipe card titles stop at three lines (the full title is in the link's label and in the open sheet) */
${P} .phpick .pht{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;overflow-wrap:anywhere}
html:is(.phv-any,.phv-mov,.phv-sav,.phv-deal) ${P} header.hero h1 em{font-style:normal;color:var(--brick)}
}`;
  const st = document.createElement("style"); st.id = "phoneCss"; st.textContent = css; document.head.appendChild(st);

  /* ---------- photo fill ---------- */
  /* A letterboxed photo (or a movie poster) gets a blurred copy of itself behind it, so the frame is never half blank.
     Same file as the photo, so nothing extra downloads. Open sheets show the photo whole and hide the copy (see the sheet rules). */
  function photoFill(img) {
    try {
      const t = img && img.parentElement; if (!t || !img.classList.contains("tfg")) return;
      const want = document.body.classList.contains("look-map") && (t.classList.contains("lb") || !!t.closest("#movRow")), src = img.currentSrc || img.getAttribute("src");
      let bg = t.querySelector("img.tbg");
      if (!want || !src) { if (bg) bg.remove(); return; }
      if (!bg) { bg = document.createElement("img"); bg.className = "tbg"; bg.alt = ""; bg.referrerPolicy = "no-referrer"; bg.decoding = "async"; bg.onerror = () => bg.remove(); t.insertBefore(bg, img); }
      if (bg.getAttribute("src") !== src) bg.src = src;
    } catch (x) { }
  }
  if (typeof thumbFit === "function") { const o = thumbFit; window.thumbFit = thumbFit = function (img) { const r = o.apply(this, arguments); photoFill(img); return r; }; }
  const fillAll = () => $$(".thumb img.tfg.in").forEach(photoFill);
  fillAll(); MQ.addEventListener("change", fillAll);
  /* switching to the classic look takes the copies away again (the classic look shows letterboxed photos on a flat tint) */
  new MutationObserver(fillAll).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- bottom tab bar ---------- */
  const IC = {
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    rest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M7 3v4M11 3v4M9 3v4"/><path d="M17 21V3c-2 1.2-3 3.6-3 7v4h3"/></svg>',
    any: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    mov: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>'
  };
  const TABS = [["cal", "Calendar", "vCal"], ["rest", "Restaurants", "vRest"], ["any", "Places", "vAny"], ["mov", "Movies", "vMov"]];
  const nav = document.createElement("nav"); nav.id = "phTabs"; nav.setAttribute("aria-label", "Sections");
  nav.innerHTML = TABS.map(([k, l]) => `<button type="button" data-ph="${k}">${IC[k]}<span>${l}</span>${k === "saved" ? '<b class="phn" hidden></b>' : ""}</button>`).join("");
  document.body.appendChild(nav);
  const curTab = () => { const sv = $("#savedView"); if (sv && !sv.hidden) return "saved"; return { calView: "cal", restView: "rest", anyView: "any", movView: "mov" }[typeof curView !== "undefined" ? curView : "calView"] || ""; };
  function syncTabs() {
    const t = curTab();
    $$("#phTabs button").forEach(b => { if (b.dataset.ph === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const n = $("#savedCount"), o = $("#phTabs .phn"); if (n && o) { o.textContent = n.textContent; o.hidden = n.hidden || !n.textContent.trim(); }
    document.documentElement.classList.toggle("phv-rest", t === "rest");
    document.documentElement.classList.toggle("phv-any", t === "any");
    document.documentElement.classList.toggle("phv-mov", t === "mov");
    document.documentElement.classList.toggle("phv-sav", t === "saved");
    const dl = document.body.classList.contains("deals");
    document.documentElement.classList.toggle("phv-deal", t === "rest" && dl);
    const rs = $("#phRseg"); if (rs) { const m = document.body.classList.contains("drops") ? 1 : dl ? 2 : 0; [...rs.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === m))); }
    try { segPlace(); anyPlace(); } catch (x) { }
  }
  nav.addEventListener("click", e => {
    const b = e.target.closest("button[data-ph]"); if (!b) return; const k = b.dataset.ph;
    if (k === curTab()) { scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); return; }
    closeFilt(false);
    const id = TABS.find(x => x[0] === k)[2], el = document.getElementById(id);
    if (k === "saved") { el && el.click(); }
    else if (curTab() === "saved") { const v = document.getElementById(id); v && v.click(); }
    else el && el.click();
    document.querySelectorAll(".vdd.open,.vmenu.open").forEach(x => x.classList.remove("open"));
    scrollTo(0, 0); syncTabs();
  });
  const mo = new MutationObserver(() => syncTabs());
  ["vCal", "vRest", "vAny", "vMov", "savedBtn", "savedView", "savedCount"].forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, { attributes: true, childList: true, characterData: true, subtree: id === "savedCount", attributeFilter: undefined }); });
  new MutationObserver(syncTabs).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- Restaurants: New restaurants / Menu drops switch ---------- */
  {
    const rv = $("#restView");
    if (rv) {
      const s = document.createElement("div"); s.id = "phRseg"; s.className = "phseg"; s.setAttribute("role", "group"); s.setAttribute("aria-label", "Show");
      s.innerHTML = '<button type="button" data-h="#restaurants" aria-pressed="true">New restaurants</button><button type="button" data-h="#drops" aria-pressed="false">Menu drops</button><button type="button" data-h="#deals" aria-pressed="false">Deals</button>';
      (document.querySelector("header.hero") || rv).before(s);
      s.addEventListener("click", e => { const b = e.target.closest("button[data-h]"); if (!b || b.getAttribute("aria-pressed") === "true") return; try { history.pushState(null, "", b.dataset.h); } catch (x) { } openFromHash(); syncTabs(); });
    }
  }

  /* ---------- Calendar first screen: headline + the same top picks the slideshow shows ---------- */
  const hero = document.createElement("section"); hero.id = "phHero"; hero.setAttribute("aria-label", "Top picks");
  $("#calView")?.prepend(hero);
  let pickMode = "t", fromCard = false;
  /* the picks follow the day picked in the strip (the user, Dec 7): today = the slideshow's Tonight picks,
     any other day = that day's top 3 by the same tnScore; This weekend stays one tap away */
  let lastList = [], lastSel, onFn = null;
  const dayPick = (it, k) => ({ g: "d", img: it.img, fit: it.fit, ifocus: it.ifocus, wx: hsWx(k, false), kick: fmtD(k), one: hsOne(it, k), title: it.t,
    meta: `${esc(townOf(it))} · ${esc(timeStr(it, k))} · <b>${esc(shortPrice((it.est ? "Est. " : "") + priceStr(it, k)))}</b>`, href: `#e=${encodeURIComponent(it.id)}&d=${k}`,
    saveId: it.id, saveDay: k, multi: it.days.length > 1, isSaved: () => saved.has(it.id) || saved.has(it.id + "@" + k) });
  /* This week (the user, Dec 7): the best events of the next 7 days (today included), by the same tnScore, each event once, best first */
  function weekPicks() {
    if (!onFn) return [];
    const best = new Map();
    for (let i = 0; i < 7; i++) {
      const k = iso(addD(TODAY, i));
      onFn(k).forEach(it => { const sc = tnScore(it, k), b = best.get(it.id); if (!b || sc > b.s) best.set(it.id, { it, k, s: sc }); });
    }
    /* the week's best regardless of day (the user, Dec 7): always 5, a 6th and 7th only when they score close to the 5th */
    const all = [...best.values()].sort((a, b) => b.s - a.s), out = all.slice(0, 5);
    for (const x of all.slice(5, 7)) if (out.length >= 5 && x.s >= out[4].s - 0.35) out.push(x);
    return out.map(x => dayPick(x.it, x.k));
  }
  function phPicks(list, mode) {
    if (list) lastList = list;
    const today = iso(TODAY), k = (typeof selKey !== "undefined" && selKey) || today;
    if (k !== lastSel) { if (lastSel !== undefined || k !== today) pickMode = "d"; lastSel = k; }
    else if (mode && pickMode !== "d" && pickMode !== "w" && pickMode !== "k") pickMode = "d";
    // late at night the "tonight" picks roll over to tomorrow's; the first button then says Tomorrow too (the user, 2026-12-08)
    const rolled = k === today && ((lastList || []).find(x => x.g === "t") || {}).kick === "Tomorrow";
    let L, word, dayLab = rolled ? "Tomorrow" : "Tonight";
    if (pickMode === "k") { L = weekPicks(); word = "this week?"; if (k !== today) dayLab = fmtD(k); }
    else if (pickMode === "w") { L = lastList.filter(x => x.g === "w"); word = "this weekend?"; if (k !== today) dayLab = fmtD(k); }
    else if (k === today || !onFn) { L = lastList.filter(x => x.g === "t"); word = L[0] && L[0].kick === "Tomorrow" ? "tomorrow?" : "tonight?"; }
    else {
      L = onFn(k).map(it => ({ it, s: tnScore(it, k) })).sort((a, b) => b.s - a.s).slice(0, 3).map(x => dayPick(x.it, k));
      const tm = iso(addD(TODAY, 1)); dayLab = fmtD(k);
      word = k === tm ? "tomorrow?" : "on " + new Date(k + "T12:00").toLocaleDateString("en-US", { weekday: "long" }) + "?";
    }
    const it = id => (typeof ITEMS !== "undefined" ? ITEMS.find(x => x.id === id) : null) || {};
    const cards = L.map((x, i) => {
      const s = x.isSaved ? x.isSaved() : false, ev = it(x.saveId);
      const th = thumb({ img: x.img, c: ev.c || "culture", id: "ph" + x.saveId + i, ifocus: x.ifocus, fit: x.fit, hiRes: true, eager: i === 0 });
      return `<article class="phpick" data-id="${E(x.saveId)}"><a href="${E(x.href)}" aria-label="${E(x.title)}, ${E(x.kick)}">${th}<span class="phk">${E(x.kick)}${x.wx ? " · " + x.wx.replace(/<[^>]+>/g, "") : ""}</span><span class="phb"><span class="pht">${E(x.title)}</span><span class="phm">${x.meta || ""}</span>${x.one ? `<span class="pho">${String(x.one).replace(/<[^>]+>/g, "")}</span>` : ""}</span></a>`
        + `<button class="save" type="button" data-id="${E(x.saveId)}" data-day="${E(x.saveDay)}"${x.multi ? ' data-multi="1"' : ""} aria-pressed="${s}" aria-label="${s ? "Remove from saved:" : "Save"} ${E(x.title)}">${s ? HEART_F : HEART_O}</button></article>`;
    }).join("");
    const upd = [typeof updatedText === "function" ? updatedText() : "", typeof newCountText === "function" ? newCountText() : ""].filter(Boolean).join(" · ");
    // the "Updated · N new" line sits under the day strip so it never pushes the strip below the tab bar
    { const st = document.getElementById("mapStrip"); let u = document.getElementById("phUpd");
      if (st && upd) { if (!u) { u = document.createElement("p"); u.id = "phUpd"; u.className = "phupd"; } if (u.previousElementSibling !== st) st.after(u); u.textContent = upd; } else if (u) u.remove(); }
    hero.innerHTML = `<h1>Got plans ${word.startsWith("on ") ? "on " : ""}<em>${E(word.replace(/^on /, ""))}</em></h1>`
      + `<div class="phseg" role="group" aria-label="Show top picks for"><button type="button" data-tn="tonight" aria-pressed="${pickMode !== "w" && pickMode !== "k"}">${E(dayLab)}</button><button type="button" data-tn="week" aria-pressed="${pickMode === "k"}">This week</button><button type="button" data-tn="weekend" aria-pressed="${pickMode === "w"}">This weekend</button></div>`
      + (L.length ? `<div class="phpicks" aria-label="${E(L[0].head || "Top picks")}">${cards}</div>${L.length > 1 ? `<div class="phdots" aria-hidden="true">${L.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : ""}`
        : `<p class="phnone">Nothing confirmed for ${pickMode === "w" ? "this weekend" : pickMode === "k" ? "this week" : dayLab === "Tonight" || dayLab === "Tomorrow" ? dayLab.toLowerCase() : dayLab} yet. Pick another day below.</p>`);
    const row = hero.querySelector(".phpicks");
    if (row) row.addEventListener("scroll", () => { const w = row.firstElementChild.offsetWidth + 12, i = Math.round(row.scrollLeft / w); hero.querySelectorAll(".phdots i").forEach((d, j) => d.classList.toggle("on", j === i)); }, { passive: true });
    fitSoon();
  }
  /* the first screen ends with the whole day strip above the tab bar, whatever the length of the picks' titles */
  var fitPending = false;   /* var: phPicks can run before this line does */
  function fitFirst() {
    hero.classList.remove("phfit"); hero.style.removeProperty("--phth");
    if (!ph() || curTab() !== "cal") return;
    if (scrollY > 4) { fitPending = true; return; }   // the strip is sticky: measure only at the top of the page
    fitPending = false;
    const s = $(".ms-days"), t = $("#phTabs"), th = hero.querySelector(".phpick .thumb");
    if (!s || !t || !th || !s.offsetHeight) return;
    const over = s.getBoundingClientRect().bottom + 4 - Math.min(t.getBoundingClientRect().top, innerHeight);
    if (over <= 0) return;
    hero.style.setProperty("--phth", Math.max(130, Math.floor(th.offsetHeight - over)) + "px"); hero.classList.add("phfit");
  }
  /* measure after the page has laid out (the strip renders after the picks; fonts change line counts) */
  var fitRaf = 0;
  function fitSoon() { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => requestAnimationFrame(fitFirst)); }
  addEventListener("resize", fitSoon);
  addEventListener("load", fitSoon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
  setTimeout(fitSoon, 1500);
  if (typeof render === "function") { const o = render; window.render = render = function () { const r = o.apply(this, arguments); try { fitSoon(); } catch (x) { } return r; }; }
  addEventListener("scroll", () => { if (fitPending && scrollY <= 4) fitFirst(); }, { passive: true });
  hero.addEventListener("click", e => {
    const sb = e.target.closest("[data-tn]");
    if (sb) { pickMode = sb.dataset.tn === "weekend" ? "w" : sb.dataset.tn === "week" ? "k" : "d"; phPicks(); return; }
    const a = e.target.closest(".phpick a"); if (!a) return;
    e.preventDefault();
    try { history.replaceState(null, "", a.getAttribute("href")); } catch (x) { }
    fromCard = true; try { applyHash(); } finally { fromCard = false; }
  });
  if (typeof hsPicks === "function") { const o = hsPicks; window.hsPicks = hsPicks = function (on) { onFn = typeof pickOk === "function" ? k => on(k).filter(pickOk) : on; return o.apply(this, arguments); }; }
  if (typeof heroShow === "function") {
    const o = heroShow; window.heroShow = heroShow = function (v, list, mode) { const r = o.apply(this, arguments); if (v === "cal") phPicks(list, mode); return r; };
  }

  /* ---------- Restaurants first screen: same look as the Calendar's (the user, Dec 8) ---------- */
  const rHero = document.createElement("section"); rHero.id = "phRHero"; rHero.setAttribute("aria-label", "Restaurant picks");
  ($("#phRseg") || $("header.hero"))?.after(rHero);
  const HF = $("#heroFilt"), hfHome = HF && [HF.parentNode, HF.nextSibling];
  function hfPlace() {
    /* the area picker + Surprise me sit under the cards on the phone's Restaurants tab, back in the old hero elsewhere */
    if (!HF) return;
    const here = ph() && document.documentElement.classList.contains("phv-rest") && !document.body.classList.contains("drops") && !document.body.classList.contains("deals");
    if (here) { if (HF.parentNode !== rHero) rHero.appendChild(HF); }
    else if (HF.parentNode !== hfHome[0]) { if (hfHome[1] && hfHome[1].parentNode === hfHome[0]) hfHome[0].insertBefore(HF, hfHome[1]); else hfHome[0].appendChild(HF); }
  }
  const RLAB = { new: "Just opened", closing: "Closing soon", soon: "Opening soon" };
  /* New restaurants / Menu drops switch: right under the visible headline; parked before the hero while a headline is rebuilt */
  function segOut() { const rs = $("#phRseg"), hd = $("header.hero"); if (rs && rs.closest("#phRHero,#phDHero,header.hero") && hd) hd.before(rs); }
  function segPlace() {
    const rs = $("#phRseg"); if (!rs) return;
    const host = document.body.classList.contains("drops") ? $("#phDHero") : document.body.classList.contains("deals") ? $("header.hero") : rHero, h = host && (host.matches("header.hero") ? host.querySelector("h1") : host.querySelector(":scope>h1"));
    if (h) { if (h.nextElementSibling !== rs) h.after(rs); }
    else if (rs.closest("#phRHero,#phDHero,header.hero")) segOut();
  }
  function phRPicks(view, list, mode) {
    const sur = view === "rest-sur";
    let L, modes = [];
    if (sur) { const x = list[list.length - 1]; L = x && x.sur ? [x] : []; }
    else {
      L = list.filter(x => x.g === mode);
      modes = ["new", "closing", "soon"].filter(m => m !== "closing" || list.some(x => x.g === "closing"));
    }
    const R = id => (typeof RESTAURANTS !== "undefined" ? RESTAURANTS.find(r => r.id === id) : null) || {};
    const cards = L.map((x, i) => {
      const sv = x.isSaved ? x.isSaved() : false, r = R(x.saveId);
      const th = thumb({ img: x.img, c: "food", id: "phr" + x.saveId + i, ifocus: x.ifocus, fit: x.fit, hiRes: true, eager: i === 0 });
      const kick = sur ? "Your pick" : (x.kick || RLAB[mode] || "");
      return `<article class="phpick" data-id="${E(x.saveId)}"><a href="${E(x.href)}" aria-label="${E(x.title)}, ${E(kick)}">${th}<span class="phk">${E(kick)}</span><span class="phb"><span class="pht">${E(x.title)}</span><span class="phm">${x.meta || ""}</span>${x.one ? `<span class="pho">${E(x.one)}</span>` : sur && r.when ? `<span class="pho">${E(r.when)}</span>` : ""}</span></a>`
        + `<button class="save" type="button" data-id="${E(x.saveId)}" data-day="" aria-pressed="${sv}" aria-label="${sv ? "Remove from saved:" : "Save"} ${E(x.title)}">${sv ? HEART_F : HEART_O}</button></article>`;
    }).join("");
    const hd = sur ? `<h1>Your <em>pick</em></h1>` : mode === "soon" ? `<h1>What's opening <em>soon?</em></h1>` : mode === "closing" ? `<h1>Last chance to <em>go?</em></h1>` : `<h1>Craving something <em>new?</em></h1>`;
    const seg = sur ? `<div class="phsur"><button type="button" class="go" data-phspin="1">Spin again</button><button type="button" data-phback="1">Back to top picks</button></div>`
      : `<div class="phseg" role="group" aria-label="Show restaurants">${modes.map(m => `<button type="button" data-phrpm="${m}" aria-pressed="${m === mode}">${RLAB[m]}</button>`).join("")}</div>`;
    const none = `<p class="phnone">Nothing ${mode === "soon" ? "opening soon" : mode === "closing" ? "closing soon" : "new"} in this area right now. Try All areas.</p>`;
    HF && HF.parentNode === rHero && HF.remove();
    segOut();
    rHero.innerHTML = hd + (sur ? "" : seg) + (L.length ? `<div class="phpicks">${cards}</div>${L.length > 1 ? `<div class="phdots" aria-hidden="true">${L.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : ""}` : none) + (sur ? seg : "");
    const row = rHero.querySelector(".phpicks");
    if (row) row.addEventListener("scroll", () => { const w = row.firstElementChild.offsetWidth + 12, i = Math.round(row.scrollLeft / w); rHero.querySelectorAll(".phdots i").forEach((d, j) => d.classList.toggle("on", j === i)); }, { passive: true });
    hfPlace(); segPlace();
  }
  rHero.addEventListener("click", e => {
    const m = e.target.closest("[data-phrpm]");
    if (m) { const t = $(`#tonight [data-rpm="${m.dataset.phrpm}"]`); if (t) t.click(); return; }   /* the page's own switch: same mode memory */
    if (e.target.closest("[data-phspin]")) { if (typeof hsSurprise === "function") hsSurprise(); return; }
    if (e.target.closest("[data-phback]")) { if (typeof hsSurExit === "function") hsSurExit(); return; }
    const a = e.target.closest(".phpick a"); if (!a) return;
    e.preventDefault();
    try { history.pushState(null, "", a.getAttribute("href")); } catch (x) { }
    applyHash();
  });
  if (typeof heroShow === "function") {
    const o = heroShow; window.heroShow = heroShow = function (v, list, mode) { const r = o.apply(this, arguments); if (v === "rest" || v === "rest-sur") { try { phRPicks(v, list || [], mode); } catch (x) { } } return r; };
  }
  new MutationObserver(hfPlace).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(hfPlace).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  MQ.addEventListener?.("change", hfPlace);

  /* ---------- Menu drops first screen: headline + switch + swipe cards like the Calendar's (the user, Dec 8) ---------- */
  const dHero = document.createElement("section"); dHero.id = "phDHero"; dHero.setAttribute("aria-label", "Menu drop picks");
  rHero.after(dHero);
  const DLAB = { fresh: "Just dropped", ending: "Ending soon", soon: "Coming soon" };
  const DHEAD = { fresh: ["What's new on the", "menu?"], ending: ["Last chance to", "try it?"], soon: ["What's coming", "next?"] };
  const DKIND = { new: "New", limited: "Limited time", collab: "Collab", returning: "Back again", "holiday meal": "Holiday meal", "holiday drink": "Holiday drink", "holiday dessert": "Holiday dessert", merch: "Merch", soda: "New soda" };
  let dMode = null; try { dMode = localStorage.getItem("dmvDpMode"); } catch (x) { }
  function dSets() {
    const today = iso(TODAY), wk = iso(addD(TODAY, -7)), two = iso(addD(TODAY, 14));
    const md = k => { const [, m, dd] = k.split("-"); return MS[m - 1] + " " + (+dd); };   /* P is the selector string here */
    const L = DROPS.map((d, i) => ({ ...d, id: "dr" + i })).filter(d => d.dmv !== false && d.img && (!d.end || d.end >= today));
    const pick = a => a.slice(0, 6);
    return {
      fresh: pick(L.filter(d => d.start && d.start <= today && d.start >= wk).sort((a, b) => b.start.localeCompare(a.start))).map(d => ({ d, kick: "New " + md(d.start) })),
      ending: pick(L.filter(d => (!d.start || d.start < wk) && d.end && d.end <= two).sort((a, b) => a.end.localeCompare(b.end))).map(d => ({ d, kick: "Ends " + md(d.end) })),
      soon: pick(L.filter(d => d.start && d.start > today).sort((a, b) => a.start.localeCompare(b.start))).map(d => ({ d, kick: "Arrives " + md(d.start) }))
    };
  }
  function phDPicks() {
    if (typeof DROPS === "undefined") return;
    const S = dSets(), modes = ["fresh", "ending", "soon"].filter(m => S[m].length);
    segOut();
    if (!modes.length) { dHero.innerHTML = ""; segPlace(); return; }
    const mode = modes.includes(dMode) ? dMode : modes[0], L = S[mode], h = DHEAD[mode];
    const cards = L.map(({ d, kick }, i) => {
      const th = thumb({ img: d.img, c: "food", id: "phd" + d.id + i, fit: "contain", hiRes: true, eager: i === 0 });
      return `<article class="phpick" data-id="${E(d.id)}"><a href="#drops" data-drop="${E(d.id)}" aria-label="${E(d.item)}, ${E(d.chain)}, ${E(kick)}">${th}<span class="phk">${E(kick)}</span><span class="phb"><span class="pht">${E(d.item)}</span><span class="phm">${E(d.chain)} · ${E(DKIND[d.kind] || "New")}${d.price ? ` · <b>${E(d.price)}</b>` : ""}</span></span></a></article>`;
    }).join("");
    dHero.innerHTML = `<h1>${E(h[0])} <em>${E(h[1])}</em></h1>`
      + (modes.length > 1 ? `<div class="phseg" role="group" aria-label="Show menu drops">${modes.map(m => `<button type="button" data-phdm="${m}" aria-pressed="${m === mode}">${DLAB[m]}</button>`).join("")}</div>` : "")
      + `<div class="phpicks">${cards}</div>` + (L.length > 1 ? `<div class="phdots" aria-hidden="true">${L.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : "");
    segPlace();
    const row = dHero.querySelector(".phpicks");
    if (row) row.addEventListener("scroll", () => { const w = row.firstElementChild.offsetWidth + 12, i = Math.round(row.scrollLeft / w); dHero.querySelectorAll(".phdots i").forEach((d, j) => d.classList.toggle("on", j === i)); }, { passive: true });
  }
  dHero.addEventListener("click", e => {
    const m = e.target.closest("[data-phdm]");
    if (m) { dMode = m.dataset.phdm; try { localStorage.setItem("dmvDpMode", dMode); } catch (x) { } phDPicks(); return; }
    const a = e.target.closest("[data-drop]"); if (!a) return;
    e.preventDefault();
    /* open that drop's card from the list below (same sheet as tapping it there) */
    const id = a.dataset.drop, find = () => document.querySelector(`#drpList .tile[data-id="${id}"] .topen`);
    let t = find();
    if (!t) { drpLim = { "Ending soon": 999, "Just dropped": 999, "Out now": 999, "Coming soon": 999 }; renderDrops(); t = find(); }
    if (!t) { drpType = "all"; drpQ = ""; const q = $("#drpQ"); if (q) q.value = ""; renderDrops(); t = find(); }
    if (t) t.click();
  });
  if (typeof renderDrops === "function") {
    const o = renderDrops; window.renderDrops = renderDrops = function () { const r = o.apply(this, arguments); try { phDPicks(); } catch (x) { } return r; };
  }
  phDPicks();

  /* ---------- day strip: hide while scrolling down, back on the way up ---------- */
  let lastY = scrollY;
  addEventListener("scroll", () => {
    if (!ph()) return; const y = scrollY, d = y - lastY;
    if (Math.abs(d) < 6) return;
    const hb = document.getElementById("phHero"), slot = hb ? hb.getBoundingClientRect().bottom + y : 260;
    document.body.classList.toggle("phdown", d > 0 && y > slot);
    lastY = y; dayBar();
  }, { passive: true });

  /* ---------- sheets for an open item (events, restaurants, places, menu drops) and for shared links ---------- */
  let pushed = 0, pushedS = 0, skip = 0, popping = false, sHome = null;
  function decorate(p, kind) {
    if (p.dataset.ph) return; p.dataset.ph = "1";
    const g = document.createElement("div"); g.className = "phgrab"; g.innerHTML = "<i></i>"; p.prepend(g);
    const acts = p.querySelector(".tdetail .acts"); if (!acts) return;
    const bar = document.createElement("div"); bar.className = "phbar";
    const txt = acts.querySelector("a.txt"), ics = acts.querySelector("[data-ics]"), gc = acts.querySelector("[data-gcal]");
    if (txt) bar.appendChild(txt);
    if (ics || gc) {
      const b = document.createElement("button"); b.type = "button"; b.className = "phcal"; b.setAttribute("aria-expanded", "false");
      b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>Add to calendar';
      const m = document.createElement("div"); m.className = "phcalm"; m.hidden = true;
      if (ics) { ics.querySelectorAll("span").forEach(s => s.remove()); ics.lastChild && ics.lastChild.nodeType === 3 && (ics.lastChild.textContent = ""); ics.append("Apple or Outlook calendar"); m.appendChild(ics); }
      if (gc) m.appendChild(gc);
      bar.appendChild(b); bar.appendChild(m);
      b.addEventListener("click", () => { m.hidden = !m.hidden; b.setAttribute("aria-expanded", String(!m.hidden)); });
      m.addEventListener("click", () => setTimeout(() => { m.hidden = true; b.setAttribute("aria-expanded", "false"); }, 0));
    } else {
      const w = [...acts.querySelectorAll("a")].find(a => !a.classList.contains("txt")); if (w) bar.appendChild(w);
    }
    if (bar.children.length) p.appendChild(bar);
    if (!acts.children.length) acts.remove();
  }
  function swipe(p) {
    if (p.dataset.sw) return; p.dataset.sw = "1"; let y0 = null, dy = 0;
    p.addEventListener("touchstart", e => { y0 = p.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    p.addEventListener("touchmove", e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0 && !still()) p.style.transform = `translateY(${dy * .6}px)`; }, { passive: true });
    p.addEventListener("touchend", () => { if (y0 == null) return; p.style.transform = ""; if (dy > 90) history.back(); y0 = null; });
  }
  /* Coming up: opening a card jumps the calendar to that event's day, and Coming up leaves out the selected day's
     events, so the card vanished once its sheet closed (the user, Dec 8). Closing that sheet now puts back the day
     you were on and the row's swipe position. */
  let cuBack = null;
  const bigsEl = $("#bigs");
  if (bigsEl) bigsEl.addEventListener("click", e => {
    if (!ph() || !e.target.closest(".bigcard")) return;
    cuBack = { sel: selKey, start, x: bigsEl.scrollLeft, y: scrollY };
  }, true);
  function cuRestore() {
    const b = cuBack; cuBack = null; if (!b) return;
    selKey = b.sel; start = b.start; render();
    try { setHash(); } catch (x) { }
    const g = $("#bigs"); if (g) g.scrollLeft = b.x;
    scrollTo(0, b.y);
  }
  function sheetSync() {
    const p = document.querySelector(".dpanel.lpanel");
    if (cuBack && !p) { cuRestore(); return; }
    if (ph() && p) {
      decorate(p, "list"); swipe(p); document.documentElement.classList.add("phlock");
      if (!pushed) { pushed = 1; try { history.pushState(history.state, "", location.href); } catch (x) { } }
    } else {
      if (pushed && !popping) { pushed = 0; skip++; history.back(); }
      if (!sharedSheet()) document.documentElement.classList.remove("phlock");
    }
  }
  const sharedSheet = () => { const s = $("#shared"); return !!(s && !s.hidden && s.classList.contains("phsheet")); };
  function sharedSync() {
    const s = $("#shared"); if (!s) return;
    const on = ph() && !s.hidden && typeof sharedOpen !== "undefined" && sharedOpen && s.querySelector(".tnpanel");
    s.classList.toggle("phsheet", !!on);
    /* the header has a transform, which would trap a fixed sheet inside it: lift the box to <body> while it is a sheet */
    if (on && s.parentNode !== document.body) { sHome = [s.parentNode, s.nextSibling]; document.body.appendChild(s); }
    else if (!on && sHome) { const [par, nx] = sHome; sHome = null; if (nx && nx.parentNode === par) par.insertBefore(s, nx); else par.appendChild(s); }
    if (on) {
      const p = s.querySelector(".tnpanel"); if (sharedOpen.fresh && !still()) s.classList.add("enter"); else s.classList.remove("enter");
      decorate(s, "shared"); swipe(s); document.documentElement.classList.add("phlock");
      if (!s.querySelector(".phtag")) { const h = s.querySelector(".tnh .tnlabel"); if (h) { const t = document.createElement("span"); t.className = "phtag"; t.textContent = h.textContent; s.prepend(t); } }
      if (!pushedS) { pushedS = 1; try { history.pushState(history.state, "", location.href); } catch (x) { } }
    } else {
      if (pushedS && !popping) { pushedS = 0; skip++; history.back(); }
      if (!document.querySelector(".dpanel.lpanel") || !ph()) document.documentElement.classList.remove("phlock");
    }
  }
  if (typeof placePanel === "function") { const o = placePanel; window.placePanel = placePanel = function () { const r = o.apply(this, arguments); try { sheetSync(); } catch (x) { } return r; }; }
  if (typeof renderShared === "function") { const o = renderShared; window.renderShared = renderShared = function () { const r = o.apply(this, arguments); try { sharedSync(); } catch (x) { } return r; }; }
  /* Back: the page's own handler (onNav -> applyHash) is registered first and Edge runs it before ours,
     so we step in at applyHash as well as at popstate/hashchange; whichever comes first handles it once */
  let justDone = false;
  function handleBack() {
    if (justDone) return true;
    const done = () => { lastHref = location.href; justDone = true; setTimeout(() => { justDone = false; }, 80); return true; };
    if (skip) { skip--; try { setHash(); } catch (x) { } return done(); }
    if (fOpen && fPushed) { fPushed = 0; closeFilt(true); try { setHash(); } catch (x) { } return done(); }
    if (pushed && document.querySelector(".dpanel.lpanel")) {
      pushed = 0; popping = true;
      try { openId = null; placePanel(); setHash(); } finally { popping = false; }
      document.documentElement.classList.remove("phlock"); return done();
    }
    if (pushedS && sharedSheet()) {
      pushedS = 0; popping = true;
      try { sharedOpen = null; renderShared(); history.replaceState(null, "", location.pathname + location.search + (typeof stateHash === "function" ? stateHash() : "")); } finally { popping = false; }
      document.documentElement.classList.remove("phlock"); return done();
    }
    return false;
  }
  const onBack = e => { if (handleBack()) e.stopImmediatePropagation(); };
  addEventListener("popstate", onBack, true); addEventListener("hashchange", onBack, true);
  if (typeof applyHash === "function") { const o = applyHash; window.applyHash = applyHash = function () { if (fromCard) return o.apply(this, arguments); if (handleBack()) return; return o.apply(this, arguments); }; }
  document.addEventListener("click", e => {
    if (!ph()) return;
    if (pushed && e.target.closest(".dpanel.lpanel .pclose")) { e.preventDefault(); e.stopPropagation(); history.back(); return; }
    if (pushedS && e.target.closest("#shared [data-shclose]")) { e.preventDefault(); e.stopPropagation(); history.back(); return; }
  }, true);

  /* ---------- Places: one row (area picker + Filters chip) ---------- */
  const aRow = document.createElement("div"); aRow.id = "phArow";
  const AF = document.createElement("button"); AF.type = "button"; AF.id = "phAnyF"; AF.className = "filtbtn"; AF.setAttribute("aria-expanded", "false"); AF.setAttribute("aria-haspopup", "dialog"); AF.textContent = "Filters";
  aRow.appendChild(AF);
  $("#anyChips")?.before(aRow);
  function anyCount() { try { return (anyFree ? 1 : 0) + (acat !== "all" ? 1 : 0); } catch (x) { return 0; } }
  function anyChip() { const n = anyCount(); AF.textContent = n ? `Filters · ${n}` : "Filters"; AF.classList.toggle("on", !!n); }
  function anyPlace() {
    /* the area picker sits in the row on the phone's Places tab, back at the front of the chips everywhere else */
    const a = $("#areas"), ch = $("#anyChips"); if (!a || !ch) return;
    const here = ph() && typeof curView !== "undefined" && curView === "anyView" && !document.documentElement.classList.contains("phv-sav");
    if (here) { if (a.parentNode === ch) aRow.prepend(a); }
    else if (a.parentNode === aRow) ch.prepend(a);
    anyChip();
  }
  if (typeof placeAreas === "function") { const o = placeAreas; window.placeAreas = placeAreas = function () { const r = o.apply(this, arguments); try { anyPlace(); } catch (x) { } return r; }; }
  if (typeof renderAny === "function") { const o = renderAny; window.renderAny = renderAny = function () { const r = o.apply(this, arguments); try { anyChip(); } catch (x) { } return r; }; }
  /* Free only works on its own while it sits in the sheet, outside the chips that normally handle it */
  $("#anyFree")?.addEventListener("click", e => { if (e.currentTarget.closest("#anyChips")) return; try { anyFree = !anyFree; e.currentTarget.setAttribute("aria-pressed", String(anyFree)); renderAny(); } catch (x) { } });

  /* ---------- Filters sheet ---------- */
  const scrim = document.createElement("div"); scrim.id = "phScrim"; document.body.appendChild(scrim);
  const fs = document.createElement("div"); fs.id = "phFilt"; fs.setAttribute("role", "dialog"); fs.setAttribute("aria-modal", "true"); fs.setAttribute("aria-label", "Filters"); fs.tabIndex = -1;
  fs.innerHTML = `<div class="phfh"><h2>Filters</h2><button class="phfx" type="button" aria-label="Close filters"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="phfb"><div class="phfs" data-s="area"><h3>Area</h3></div><div class="phfs" data-s="free"><h3>Price</h3></div><div class="phfs" data-s="cat"><h3>Type of event</h3></div><div class="phfs" data-s="sort"><h3>Sort</h3><select id="phSort" aria-label="Sort events"><option value="best">Top picks first</option><option value="time">By start time</option><option value="free">Free first</option></select></div></div>
<div class="phff"><button type="button" class="clr">Clear all</button><button type="button" class="go">Show events</button></div>`;
  document.body.appendChild(fs);
  let fOpen = false, fPushed = 0, home = [], fMode = "cal";
  const fBtn = () => fMode === "any" ? AF : $("#filtBtn");
  function openFilt(mode) {
    if (fOpen) return; fOpen = true; home = []; fMode = mode === "any" ? "any" : "cal";
    const mv = (el, sec) => { if (!el) return; home.push([el, el.parentNode, el.nextSibling]); fs.querySelector(`[data-s="${sec}"]`).appendChild(el); };
    fs.dataset.mode = fMode;
    fs.querySelector('[data-s="cat"]>h3').textContent = fMode === "any" ? "Type of place" : "Type of event";
    fs.querySelector(".go").textContent = fMode === "any" ? "Show places" : "Show events";
    if (fMode === "any") { mv($("#anyFree"), "free"); mv($("#anyChips"), "cat"); }
    else { mv($("#areas"), "area"); mv($("#freeTgl"), "free"); mv($("#chips"), "cat"); }
    $("#phSort").value = typeof sortMode !== "undefined" ? sortMode : "best";
    scrim.classList.add("on"); fs.classList.add("on"); document.documentElement.classList.add("phlock");
    fBtn()?.setAttribute("aria-expanded", "true");
    fPushed = 1; try { history.pushState(history.state, "", location.href); } catch (x) { }
    setTimeout(() => fs.focus(), 30);
  }
  function closeFilt(viaPop) {
    if (!fOpen) return; fOpen = false;
    home.reverse().forEach(([el, par, nx]) => { if (nx && nx.parentNode === par) par.insertBefore(el, nx); else par.appendChild(el); }); home = [];
    scrim.classList.remove("on"); fs.classList.remove("on");
    if (!document.querySelector(".dpanel.lpanel") && !sharedSheet()) document.documentElement.classList.remove("phlock");
    fBtn()?.setAttribute("aria-expanded", "false");
    if (fPushed && !viaPop) { fPushed = 0; skip++; history.back(); } else fPushed = 0;
    fBtn()?.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => { if (ph() && e.target.closest("#filtBtn")) { e.preventDefault(); e.stopImmediatePropagation(); openFilt(); } }, true);
  AF.addEventListener("click", () => { if (ph()) openFilt("any"); });
  scrim.addEventListener("click", () => closeFilt(false));
  fs.querySelector(".phfx").addEventListener("click", () => closeFilt(false));
  fs.querySelector(".go").addEventListener("click", () => closeFilt(false));
  fs.querySelector(".clr").addEventListener("click", () => {
    if (fMode === "any") { try { acat = "all"; anyFree = false; $("#anyFree")?.setAttribute("aria-pressed", "false"); $$("#anyChips button[data-c]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.c === "all"))); renderAny(); } catch (x) { } return; }
    try { cat = "all"; freeOnly = false; document.getElementById("freeTgl")?.setAttribute("aria-pressed", "false"); document.querySelectorAll("#chips .catrow button").forEach(x => x.setAttribute("aria-pressed", x.dataset.c === "all")); if (area !== "all") { area = "all"; renderAreas(); } sortMode = "best"; $("#phSort").value = "best"; render(); } catch (x) { }
  });
  $("#phSort").addEventListener("change", e => { try { sortMode = e.target.value; render(); } catch (x) { } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && fOpen) { e.stopImmediatePropagation(); closeFilt(false); } }, true);
  /* the page rewrites #status on every render, which would drop the moved button: keep hold of it and put it back */
  const FB = $("#filtBtn");
  const stEl = $("#status"); if (stEl) new MutationObserver(() => filtBtn()).observe(stEl, { childList: true });
  function filtBtn() {
    const b = FB || $("#filtBtn"); if (!b) return; b.classList.toggle("on", /·/.test(b.textContent));
    /* phone: Filters sits right of Evening (the user, Dec 7); elsewhere it goes back to its own row */
    const bar = $("#status .stbar"), home = $("#calFilt");
    if (ph() && bar) { if (b.parentNode !== bar) bar.appendChild(b); }
    else if (home && b.parentNode !== home) home.appendChild(b);
    dayBar();
  }
  /* the day line ("Monday, Dec 7 · 45 events") stays on top while the list scrolls (the user, Dec 7) */
  const dayEl = document.createElement("button"); dayEl.type = "button"; dayEl.id = "phDay"; dayEl.setAttribute("aria-label", "Back to the day's filters");
  document.body.appendChild(dayEl);
  dayEl.addEventListener("click", () => { const st = $("#status"); if (st) scrollTo({ top: st.getBoundingClientRect().top + scrollY - (document.getElementById("mapStrip")?.offsetHeight || 0) - 8, behavior: "smooth" }); });
  function dayBar() {
    const st = $("#status"), h = st && st.querySelector("h3"), cal = $("#calView");
    const on = !!(ph() && h && cal && !cal.hidden && cal.offsetParent !== null && !document.documentElement.classList.contains("phlock"));
    const ms = document.getElementById("mapStrip");
    if (ms) document.body.style.setProperty("--phsh", ms.offsetHeight + "px"); if (h && on) { const cs = getComputedStyle(h); if (dayEl.style.getPropertyValue("--phdf") !== cs.fontFamily) { dayEl.style.setProperty("--phdf", cs.fontFamily); dayEl.style.setProperty("--phdw", cs.fontWeight); } }
    const lst = $("#list"), past = on && h.getBoundingClientRect().bottom < (ms ? ms.offsetHeight : 0) + 4 && lst && lst.getBoundingClientRect().bottom > 120;
    if (on) { const m = (st.querySelector(".lmeta")?.textContent || "").split("·")[0].trim(), t = h.textContent.trim(); const html = `<b>${E(t)}</b><span>${E(m)}</span>`; if (dayEl.innerHTML !== html) dayEl.innerHTML = html; }
    dayEl.classList.toggle("on", !!past);
  }

  /* ---------- menu drops: hide chips with nothing in them ---------- */
  function zeroChips() { $$("#drpChips button,#dlsChips button").forEach(b => { const n = b.querySelector(".cn"); b.classList.toggle("ph0", !!n && n.textContent.trim() === "0" && b.getAttribute("aria-pressed") !== "true"); }); }
  if (typeof renderDrops === "function") { const o = renderDrops; window.renderDrops = renderDrops = function () { const r = o.apply(this, arguments); zeroChips(); return r; }; }
  if (typeof renderDeals === "function") { const o = renderDeals; window.renderDeals = renderDeals = function () { const r = o.apply(this, arguments); zeroChips(); return r; }; }
  /* the date strip always keeps today on a phone when the picked day is in the coming week: opening a
     This week card (or Coming up) for Saturday used to start the strip on Saturday with no way back (the user, Dec 8) */
  if (typeof render === "function") { const o = render; window.render = render = function () {
    try { if (ph() && selKey && typeof clampStart === "function") { const t0 = clampStart(TODAY); if (+start > +t0 && selKey >= iso(TODAY) && selKey <= iso(addD(TODAY, 6))) start = t0; } } catch (x) { }
    return o.apply(this, arguments); }; }
  if (typeof render === "function") { const o = render; window.render = render = function () { const hm = document.getElementById("calFilt"); if (FB && hm && FB.parentNode !== hm) hm.appendChild(FB); const r = o.apply(this, arguments); try { filtBtn(); syncTabs(); } catch (x) { } return r; }; }

  /* leaving phone width with something open: put things back */
  MQ.addEventListener && MQ.addEventListener("change", () => { if (!MQ.matches) { closeFilt(true); document.documentElement.classList.remove("phlock"); $("#shared")?.classList.remove("phsheet"); } else { sheetSync(); sharedSync(); } try { anyPlace(); } catch (x) { } });

  window.DMVPhone = { sync: () => { syncTabs(); sheetSync(); sharedSync(); zeroChips(); filtBtn(); } };
  try { if (typeof renderTonight === "function") renderTonight(); } catch (x) { }
  window.DMVPhone.sync();
})();
