/* Flyer & Fork DMV: the map look (top of the Calendar tab).
   Loaded only when body.look-map is on. It draws into #mapHero and #mapStrip and reads the page's own data and
   functions (ITEMS, WX, selKey, weekKeys, catOk, whenOk, timeStr, timeRange, priceStr, townOf, imgSized, tnScore,
   openInList ...), so the map, the day strip and the list below always agree. index.html calls DMVMap.render()
   at the end of its own render(). The map art (towns, landmarks, Metro, colours) comes from the approved prototype. */
(function(){
"use strict";
if(window.DMVMap)return;
const host=document.getElementById("mapHero"),stripEl=document.getElementById("mapStrip");
if(!host||!stripEl)return;
const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mOK=()=>!document.body.classList.contains("nomotion")&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
const QS=new URLSearchParams(location.search);
// Restaurants mode (2026-12-09): index.html moves #mapHero into #restView and the same map shows restaurant openings, closings and
// last chances town by town instead of the day's events. The clock is not used there; the page puts its own timeline bar in #mhBar.
const RM=()=>!!host.closest("#restView");

// ---------------------------------------------------------------- styles
const css=`
html:has(body.look-map){scroll-padding-top:calc(150px + env(safe-area-inset-top,0px))}
#mapHero{--mink:#0e1a30;--mcream:#fff3d9;--mred:#C8322B;--mamber:#ffb648;--mbar:#fff8e6;--mbrick:#a33c26;--mline:#d6c79c;--mgrey:#4a556e;--cw:176px;--cs:1;--land:#cfd9a4;--water:#86c2d6;color:var(--mink);font-family:var(--sans);font-variant-numeric:tabular-nums;line-height:1.4;touch-action:pan-y;-webkit-user-select:none;user-select:none}
body.look-map #mapHero{background:var(--land)}body.look-map #mapHero.sel{background:var(--water)}
#mapHero *{box-sizing:border-box}
#mapHero [hidden]{display:none!important}
#mapHero .m-next{position:absolute;z-index:7;top:12px;left:12px;display:none;align-items:center;gap:8px;background:#fff8e6;color:#0e1a30;border-radius:999px;padding:5px 13px 5px 6px;font-weight:700;font-size:12.5px;box-shadow:0 0 0 1.5px #0e1a30,0 4px 12px rgba(40,30,10,.2);font-variant-numeric:tabular-nums;pointer-events:none}
#mapHero.rest .m-next{display:flex}
#mapHero .m-next svg{width:22px;height:22px;transform:rotate(-90deg)}
#mapHero .m-nb{fill:none;stroke:#e8dfc4;stroke-width:3}#mapHero .m-nr{fill:none;stroke:#C8322B;stroke-width:3;stroke-linecap:round;stroke-dasharray:56.5;stroke-dashoffset:56.5;transition:stroke-dashoffset .15s linear}
#mapHero .m-next.paused .m-nr{stroke:#8a8f9c}
#mapHero.rest .m-bar{display:block;min-height:0;padding:0;background:none;box-shadow:none}#mapHero.rest .m-bar>:not(.rtl){display:none!important}
#mapHero .m-pv .m-tp.st-n{background:#2f8f4e;color:#fff8e6}#mapHero .m-pv .m-tp.st-c{background:#C8322B;color:#fff8e6}
#mapHero.rest .m-pv small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mapHero.rest .m-pv .m-tp{max-width:calc(100% - 10px);overflow:hidden;text-overflow:ellipsis}
#mapHero .m-st{font-weight:700;font-size:12px;padding:1px 6px;border-radius:4px;background:#ffe2a8;color:#5c3b00}#mapHero .m-st.new{background:#d8ecd9;color:#1f5d33}#mapHero .m-st.closing{background:#f6d6cf;color:#8f2a1f}
#mapHero button{font:inherit;cursor:pointer}
#mapHero :focus-visible{outline:3px solid var(--mink);outline-offset:2px}
#mhWorld,#mhOver{position:absolute;left:0;top:0;height:100%}#mhOver{width:100%}
#mhWorld.ease{transition:transform .35s var(--ease-out)}
#mapHero.pan #mhWorld{transform-origin:0 0}
#mhBase{position:absolute;left:0;top:0;overflow:visible}
#mhBase text{font:800 15px var(--sans);fill:var(--ltx);letter-spacing:.3em}
#mhBase .sm{font-size:10.5px;letter-spacing:.08em}
#mhBase .lg{font-size:11px;letter-spacing:.04em;fill:#fff3d9}
#mhBase .sl{font:700 9.5px var(--sans);letter-spacing:0;paint-order:stroke;stroke:var(--land);stroke-width:3px;stroke-linejoin:round}
#mapHero.tight #mhBase .sl{display:none}
#mapHero.tight .m-pv{display:grid;grid-template-columns:56px minmax(0,1fr);padding:0;overflow:hidden}
#mapHero.tight .m-ph{grid-row:1/4;height:100%;min-height:66px;border-radius:0}#mapHero.tight .m-ph.no{height:100%}
#mapHero.tight .m-pv .m-tn{position:static;justify-self:start;margin:6px 8px 0;max-width:calc(100% - 16px);box-shadow:none;line-height:16px}
#mapHero.tight .m-pv b{font-size:12.5px;line-height:15px;padding:4px 8px 0}#mapHero.tight .m-pv small{padding:1px 8px 7px;font-size:11px;line-height:14px}
#mhBase .ring{fill:#fff;stroke:#0a0f1c;stroke-width:1.9px;transition:fill 1.4s,stroke 1.4s,stroke-width 1.4s}#mhBase .ring2{fill:none;stroke:#0a0f1c;stroke-width:1.5px;pointer-events:none}
#mhBase .car{fill:#f4f6f7;stroke:#0e1a30;stroke-width:1.3}#mhBase .mhd{opacity:calc(var(--nt,0)*1)}#mhBase .mhd .hc{fill:#fff4c2;stroke:#0e1a30;stroke-width:.5}
#mhBase .rc{fill:none;stroke:var(--edge);stroke-width:7;stroke-linecap:round;opacity:.5}#mhBase .rf{fill:none;stroke:var(--road);stroke-width:3.6;stroke-linecap:round}
#mhHl{fill:none;stroke:#f0a23a;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:.1 26;opacity:0;animation:mhDrive 4s linear infinite}
@keyframes mhDrive{to{stroke-dashoffset:-52.2}}
#mapHero.still #mhHl,body.nomotion #mhHl{animation-play-state:paused}
#mhBase .dsk{mix-blend-mode:soft-light;opacity:var(--dk,0)}#mhBase .vig{opacity:calc(var(--nt,0)*.5)}
#mhLamps{opacity:var(--nt,0)}#mhLamps .lc{fill:#fff7d6}
#mapHero.night #mhBase .car{fill:#fff8e2}
#mapHero.night #mhBase .ring{fill:#fffaf0}
#mhRain,#mhCloud{position:absolute;left:0;top:0;pointer-events:none}#mhCloud{mix-blend-mode:multiply;image-rendering:auto}
#mhShade{position:absolute;inset:0;background:rgba(255,248,230,.38);opacity:0;transition:opacity .25s;pointer-events:none}
#mapHero.sel #mhShade{opacity:1}
#mhLead{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none}
#mhLead line{stroke:var(--lead);stroke-width:2.6;stroke-linecap:round}#mhLead circle{fill:var(--mamber);stroke:var(--mink);stroke-width:2}
#mhLead g{opacity:0;transition:opacity .35s}#mhLead g.in{opacity:1}
#mapHero.sel #mhLead,#mapHero.sel #mhCards{opacity:.25}
.m-town{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;transition:opacity .25s,scale .15s var(--ease-out)}
@media (hover:hover) and (pointer:fine){body:not(.nomotion) #mapHero:not(.fit) .m-town:is(:hover,:has(:focus-visible)){scale:1.12;z-index:3}}
.m-town:not(.ev){opacity:.62}
#mapHero.srch .m-town:not(.ev){opacity:.3}
#mapHero.sel .m-town:not(.cur){opacity:.4}
.m-town.cur{z-index:2}
.m-glow{position:absolute;left:-44px;top:-34px;width:88px;height:68px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,96,.38),rgba(255,170,70,.12) 55%,rgba(255,170,70,0));opacity:0;transition:opacity .6s;pointer-events:none}
.m-glow.lit{opacity:.7}#mapHero.night .m-glow.lit{opacity:.85}
#mapHero.night .m-glow{left:-52px;top:-40px;width:104px;height:80px;background:radial-gradient(closest-side,rgba(255,218,128,.5),rgba(255,184,82,.2) 45%,rgba(255,170,70,.05) 75%,rgba(255,170,70,0))}
#mapHero.night .m-town.lit .m-clu{filter:drop-shadow(0 0 2px rgba(255,196,84,.9)) drop-shadow(0 0 5px rgba(255,170,60,.45))}#mapHero.sel #mhGlows{opacity:.45}
.m-clu{position:absolute;bottom:0;display:block;overflow:visible;transform-origin:50% 100%;transform:scale(var(--cs))}
.m-town.ev .m-clu{cursor:pointer}
.m-clu text{font:800 6px var(--sans);fill:#fff3d9}
.mw{fill:rgba(14,26,48,.3);transition:fill .7s}#mapHero.night .mw0,.m-town.lit .mw{fill:#ffb23e}#mapHero.night .mw0,#mapHero.night .m-town.lit .mw{fill:#ffc12e}
.mne{fill:var(--roof);transition:fill .7s}#mapHero.night .mne{fill:#e8452c}
.m-lb{position:absolute;display:flex;flex-direction:column;gap:2px;white-space:nowrap;align-items:center}
.m-lb.b{top:3px;left:0;transform:translateX(-50%)}
.m-lb.u{bottom:calc(var(--lh)*var(--cs) + 3px);left:0;transform:translateX(-50%)}
.m-lb.l{right:var(--o);top:-20px;align-items:flex-end}.m-lb.r{left:var(--o);top:-20px;align-items:flex-start}
/* a town with a Metro station: its ring sits on the line at the town's anchor, the name right beside the ring, the landmark beside both */
.m-town.ms .m-lb.b{top:calc(var(--rr) + 3px)}.m-town.ms .m-lb.u{bottom:calc(var(--rr) + 3px)}
.m-town.ms .m-lb.l{right:calc(var(--rr) + 4px);top:0;transform:translateY(-50%)}.m-town.ms .m-lb.r{left:calc(var(--rr) + 4px);top:0;transform:translateY(-50%)}
.m-ld{position:absolute;left:0;top:-.8px;height:1.6px;background:var(--mink);transform-origin:0 50%;opacity:.8;pointer-events:none}
.m-md{display:inline-block;width:6px;height:6px;border-radius:50%;margin-left:3px;box-shadow:0 0 0 1px #0e1a30}
.m-ql{font-size:11px;font-weight:600;line-height:16px;color:var(--ltx);text-shadow:0 0 3px var(--land),0 0 3px var(--land),0 0 2px var(--land)}
#mapHero .m-tl{position:relative;display:inline-flex;align-items:center;background:var(--mink);color:var(--mcream);border:0;border-radius:5px;padding:2px 4px 2px 7px;font-weight:700;font-size:12px;line-height:16px;box-shadow:0 0 0 1.5px rgba(255,243,217,.55)}
#mapHero .m-tl::before{content:"";position:absolute;inset:-6px -4px}
.m-town.lit .m-tl{background:var(--mamber);color:var(--mink);box-shadow:0 0 0 1.5px var(--mink)}
#mapHero .m-tl[aria-expanded=true]{background:var(--mred);color:#fff;box-shadow:0 0 0 2px #fff}
.m-tl b{margin-left:6px;min-width:18px;text-align:center;background:var(--mcream);color:var(--mink);border-radius:99px;padding:0 5px;font-weight:800;font-size:11px;line-height:15px}
.m-town.lit .m-tl b{background:var(--mink);color:var(--mcream)}
.m-dot{position:absolute;left:-6px;top:-14px;width:12px;height:12px;border-radius:50%;background:var(--mamber);box-shadow:0 0 0 2px var(--mink)}
#mapHero .m-pv{position:absolute;left:0;top:0;width:var(--cw);padding:0 0 7px;border:0;background:#fff8e6;color:var(--mink);border-radius:8px;box-shadow:0 0 0 2px var(--mink),0 6px 14px rgba(40,30,10,.22);text-align:left;opacity:0;pointer-events:none;transform:translate(var(--x,0px),var(--y,0px)) scale(.82);transition:transform .4s cubic-bezier(.3,0,.3,1),opacity .34s ease-out;-webkit-user-select:none;user-select:none}
#mapHero .m-pv.in{opacity:1;pointer-events:auto;transform:translate(var(--x,0px),var(--y,0px));transition:transform .5s cubic-bezier(.22,1.18,.36,1),opacity .3s ease-out}
body.nomotion #mapHero .m-pv,body.nomotion #mapHero .m-pv.in,body.nomotion #mhLead g{transition:none}
.m-pv .m-tp{position:absolute;right:5px;top:5px;background:var(--mamber);color:var(--mink);font-style:normal;font-weight:800;font-size:10px;letter-spacing:.02em;line-height:18px;padding:0 6px;border-radius:4px;box-shadow:0 0 0 1.5px #fff8e6;white-space:nowrap}
.m-pv.top .m-tn{max-width:calc(100% - 70px)}
#mapHero.tight .m-pv .m-tp{right:auto;left:3px;top:auto;bottom:4px;font-size:9px;line-height:15px;padding:0 4px;box-shadow:none}
@keyframes mhPulse{35%{transform:scale(1.55);background:#fff;color:#0e1a30}}
.m-tl b.pl{animation:mhPulse .7s ease-out 1}
.m-ph{display:block;height:64px;background:#e3d8b8;border-radius:6px 6px 0 0;overflow:hidden}
.m-ph img{width:100%;height:100%;object-fit:cover;display:block}
.m-ph.no{height:30px;background:#b8402f}
.m-pv .m-tn{position:absolute;left:5px;top:5px;max-width:calc(100% - 10px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:var(--mink);color:var(--mcream);font-weight:700;font-size:11px;line-height:18px;padding:0 7px;border-radius:4px;box-shadow:0 0 0 1.5px #fff8e6}
.m-pv em{font-style:normal;font-weight:800;color:var(--mink)}
.m-pv b{display:block;font-size:13px;font-weight:800;line-height:16px;padding:6px 9px 0;text-wrap:balance}
.m-pv small{display:block;font-size:11.5px;font-weight:600;line-height:15px;padding:2px 9px 0;color:#3d4860}
.m-hint{position:absolute;left:50%;top:10px;transform:translateX(-50%);margin:0;z-index:5;background:var(--mink);color:var(--mcream);font-size:12px;font-weight:600;line-height:1;padding:7px 12px;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(255,243,217,.25);pointer-events:none;white-space:nowrap}
/* clock bar */
.m-bar{position:absolute;z-index:6;left:12px;right:12px;bottom:12px;min-height:92px;background:var(--mbar);color:var(--mink);border-radius:12px;box-shadow:0 0 0 1px var(--mline),0 4px 16px rgba(60,45,10,.18);display:grid;grid-template-columns:minmax(210px,auto) minmax(0,1fr) minmax(210px,300px);gap:6px 26px;align-items:center;padding:12px 20px;-webkit-user-select:none;user-select:none}
.m-head{display:flex;flex-direction:column;gap:4px;min-width:0}
#mapHero .m-head h2{margin:0;font-family:var(--display);font-weight:800;font-size:clamp(1.25rem,2.1vw,1.7rem);line-height:1.05;letter-spacing:-.02em;color:var(--mink);white-space:nowrap}
#mapHero .m-head h2 em{font-style:normal;color:var(--mbrick)}
body.cap #mapHero .m-head h2{font-family:"Caprasimo",var(--display);font-weight:400;font-synthesis:none;letter-spacing:0;font-size:clamp(1.2rem,1.9vw,1.6rem);line-height:1.1}
body.cap #mapHero.ph .m-head h2{font-size:1.18rem}
#mhClk{font-weight:700;font-size:1.3rem;line-height:1;color:var(--mbrick);letter-spacing:-.01em;white-space:nowrap}
#mhClk small{font-size:.76rem;font-weight:600;color:var(--mgrey);margin-left:8px;letter-spacing:0}
.m-clock{display:flex;align-items:center;gap:14px;min-width:0}
#mapHero #mhPlay{flex:none;width:44px;height:44px;border-radius:50%;border:1.5px solid var(--mink);background:#fffdf6;color:var(--mink);display:grid;place-items:center;padding:0}
#mapHero #mhPlay[aria-pressed=true]{background:var(--mink);color:var(--mcream)}
#mhPlay svg{width:16px;height:16px;display:block}
.m-track{position:relative;flex:1 1 auto;min-width:0;height:56px}
.m-track::before{content:"";position:absolute;left:9px;right:9px;top:26px;height:2px;background:#8f96a6}
#mhRange{position:absolute;left:0;top:16px;width:100%;height:22px;margin:0;padding:0;background:none;-webkit-appearance:none;appearance:none;cursor:pointer;z-index:2}
#mhRange::-webkit-slider-runnable-track{height:22px;background:none}
#mhRange::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:2px;border-radius:50%;background:var(--mamber);box-shadow:0 0 0 2.5px var(--mink);border:0}
#mhRange::-moz-range-track{height:22px;background:none}
#mhRange::-moz-range-thumb{width:18px;height:18px;border:0;border-radius:50%;background:var(--mamber);box-shadow:0 0 0 2.5px var(--mink)}
.m-tk{position:absolute;top:22px;width:2px;height:10px;margin-left:-1px;background:#6f7789}
.m-tk span{position:absolute;top:15px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:600;line-height:1;color:#333f58;white-space:nowrap}
.m-tk i{font-style:normal}.m-tk .nw,#mapHero.ph .m-tk .wd,#mapHero.mid .m-tk .wd{display:none}#mapHero.ph .m-tk .nw,#mapHero.mid .m-tk .nw{display:inline}
.m-tk.e span{left:auto;right:-8px;transform:none}.m-tk.s span{left:-8px;transform:none}
.m-hatch{position:absolute;top:22px;height:10px;border-radius:5px;background:repeating-linear-gradient(115deg,#3f73b8 0 3px,#dbe7f3 3px 7px);box-shadow:inset 0 0 0 1px #3f73b8}
.m-sun{position:absolute;top:21px;width:12px;height:12px;margin-left:-6px;pointer-events:none} /* just the "sunset" label, no dot (the user, 2026-12-08) */
.m-sun u,.m-hl{position:absolute;top:0;white-space:nowrap;text-decoration:none;font-size:11px;font-weight:600;line-height:1;color:var(--mgrey)}
.m-sun u{top:-19px;left:50%;transform:translateX(-50%)}
.m-hl{transform:translateX(-50%);color:#2c5a90}
.m-now{min-width:0;font-size:.8rem;line-height:1.35;color:var(--mgrey)}
.m-now p{margin:0}
#mhCnt{font-weight:700;font-size:.95rem;color:var(--mink)}#mhCnt b{color:var(--mbrick);font-weight:800}
#mapHero .m-all{border:1.5px solid var(--mink);border-radius:999px;background:#fffdf6;color:var(--mink);font:700 .76rem/1 var(--sans);padding:5px 11px;margin:3px 0;cursor:pointer}
#mapHero .m-all[aria-pressed=true]{background:var(--mink);color:var(--mcream)}
#mapHero.all .m-track{opacity:.45}
.m-outb{background:none;border:0;padding:3px 0;color:var(--mbrick);font-weight:600;text-decoration:underline;text-underline-offset:3px;text-align:left}
#mhRainNote{font-size:.72rem;color:var(--mgrey)}
/* town panel (page colours, so it follows the light and dark schemes) */
.m-panel{position:absolute;z-index:8;right:12px;top:12px;bottom:calc(var(--barh,104px) + 20px);width:360px;max-width:calc(100% - 24px);display:flex;flex-direction:column;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow-lg);overflow:hidden;-webkit-user-select:text;user-select:text}
.m-panel header{display:flex;align-items:flex-start;gap:10px;padding:12px 10px 10px 16px;border-bottom:1px solid var(--line)}
#mapHero .m-panel h3{margin:0;flex:1;font-family:var(--display);font-weight:700;font-size:1.08rem;line-height:1.25;letter-spacing:-.01em;color:var(--ink)}
.m-panel h3 small{display:block;font-family:var(--sans);font-weight:500;font-size:.8rem;letter-spacing:0;color:var(--muted);margin-top:2px}
#mapHero .m-x{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);display:grid;place-items:center;padding:0}
#mapHero .m-panel :focus-visible{outline:2px solid var(--blossom);outline-offset:2px}
.m-panel ol{list-style:none;margin:0;padding:4px 0;overflow-y:auto;overscroll-behavior:contain;flex:1}
.m-panel li{position:relative;display:flex;align-items:center;gap:4px;padding:0 8px 0 6px}
.m-panel li+li{border-top:1px solid var(--line)}
#mapHero .m-row{flex:1;min-width:0;display:flex;gap:11px;align-items:flex-start;text-align:left;background:none;border:0;border-radius:10px;padding:9px 6px 9px 10px;color:inherit}
#mapHero .m-row:hover{background:var(--chip)}
.m-row .thumb{flex:none;width:54px;height:54px;border-radius:9px;margin:0}
.m-rb{min-width:0;display:flex;flex-direction:column;gap:3px}
.m-rb b{font-weight:700;font-size:.9rem;line-height:1.25}
.m-rm{display:flex;flex-wrap:wrap;gap:4px 7px;align-items:center;font-size:.8rem;color:var(--muted)}
.m-rm .m-tm{font-weight:600;color:var(--ink)}
.m-rw{font-size:.78rem;line-height:1.3;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-rw i{font-style:normal;margin-right:3px}
.m-rn{font-size:.8rem;line-height:1.38;color:var(--ink);opacity:.82;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.m-panel.d1 .m-rn{-webkit-line-clamp:2}.m-panel.d2 .m-rn,.m-panel.d3 .m-rn{display:none}.m-panel.d3 .m-rw{display:none}
#mapHero.ph .m-rn{display:none}
.m-panel .save{flex:none;position:static;box-shadow:none;border:1px solid var(--line)}
/* phones and narrow windows */
#mapHero.ph .m-bar{left:0;right:0;bottom:0;border-radius:0;grid-template-columns:1fr;gap:2px;padding:9px 14px 9px}
#mapHero.ph .m-head{flex-direction:row;align-items:baseline;justify-content:space-between;gap:10px}
#mapHero.ph .m-head h2{font-size:1.3rem}#mapHero.ph #mhClk{font-size:1.1rem}#mapHero.ph #mhClk small{display:none}
#mapHero.ph .m-clock{gap:10px}#mapHero.ph #mhPlay{width:40px;height:40px}
#mapHero.ph .m-track{height:42px}
#mapHero.ph .m-sun u{display:none}#mapHero.ph #mhRainNote{display:none}
#mapHero.ph .m-md{display:none}
#mapHero.ph .m-now{display:flex;flex-wrap:wrap;gap:0 12px;align-items:baseline}
#mapHero.ph #mhCnt{font-size:.86rem}
#mapHero.ph .m-panel{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:62%;border-radius:16px 16px 0 0;border-width:1px 0 0}
#mapHero.mid .m-bar{grid-template-columns:minmax(190px,auto) minmax(0,1fr) minmax(190px,250px);gap:6px 18px;padding:10px 16px}
@media (prefers-reduced-motion:reduce){#mhHl,.m-tl b.pl{animation:none}#mapHero .m-town{scale:none!important}.m-town,.m-glow,.mw,.mne,#mhBase .ring,#mapHero .m-pv,#mapHero .m-pv.in,#mhLead g,#mhWorld.ease{transition:none}}
/* day strip */
#mapStrip{position:sticky;top:var(--tbh,67px);z-index:20;width:var(--mapw,100vw);margin-left:calc(50% - var(--mapw,100vw)/2);background:var(--bg);border-bottom:1px solid var(--line);font-family:var(--sans)}
.ms-in{max-width:1200px;margin:0 auto;padding:8px 20px;display:flex;gap:10px;align-items:stretch}
@media (min-width:900px){.ms-in{padding:8px 40px}}
.ms-days{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;padding:2px;margin:-2px}
.ms-days::-webkit-scrollbar{display:none}
.ms-day{flex:1 0 132px;min-width:0;display:grid;grid-template-columns:auto 22px 1fr;column-gap:6px;row-gap:1px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:5px 10px 6px;font:inherit;line-height:1.2;cursor:pointer;min-height:46px;transition:border-color .15s}
.ms-day:hover{border-color:var(--ink)}
.ms-day:focus-visible,.ms-nav button:focus-visible{outline:2px solid var(--blossom);outline-offset:2px}
.ms-d{font-weight:700;font-size:.9rem;white-space:nowrap}
.ms-day .wxsvg{width:22px;height:22px;display:block}
.ms-t{font-weight:600;font-size:.86rem}
.ms-m{grid-column:1/-1;font-size:.72rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ms-m .rn{color:var(--rain);font-weight:600}
.ms-day.past{opacity:.6}
.ms-day.mapday:not([aria-pressed=true]){border-color:var(--blossom);box-shadow:inset 0 0 0 1px var(--blossom)}
.ms-day[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--mcream,#fff3d9)}
.ms-day[aria-pressed=true] :is(.ms-m,.ms-m .rn){color:inherit}
.ms-nav{display:flex;gap:4px;align-items:center;flex:0 0 auto}
.ms-nav button{height:46px;min-width:38px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;font:inherit;font-weight:600;font-size:.86rem;padding:0 11px;cursor:pointer}
.ms-nav button:disabled{opacity:.3;cursor:default}
#mapStripSub{display:flex;flex-wrap:wrap;gap:2px 16px;align-items:center;font-size:.8rem;color:var(--muted);padding:8px 0 0;font-family:var(--sans)}
#mapStripSub .howpick{margin:0;flex-basis:auto}
#mapStripSub .howpick[open]{flex-basis:100%}
#mapStripSub .linkbtn{min-height:0;padding:4px 0;font-size:.8rem}
#mapStripSub .ms-nav{display:none}
body:not(.look-map) #mapStripSub{display:none}
/* left rail: on wide screens the margin beside the day list holds the day at a glance; it stays put while the list scrolls */
#mapRail{display:none}
@media (min-width:1820px){
body.look-map #calView{position:relative}
body.look-map #mapRail{display:block;position:absolute;right:calc(100% + 40px);top:var(--rtop0,900px);bottom:0;width:min(320px,calc((100vw - 1200px)/2 - 28px));font-family:var(--sans);color:var(--ink)}
/* right rail: Coming up, a long list that grows as the page scrolls (the user, 2026-12-07) */
body.look-map #mapRail2{display:block;position:absolute;left:calc(100% + 40px);top:var(--rtop0,900px);bottom:0;overflow:hidden;width:min(320px,calc((100vw - 1200px)/2 - 28px));font-family:var(--sans);color:var(--ink)}}
#mapRail2{display:none}
/* smaller laptops and iPads held sideways (the user, 2026-12-08): the day-at-a-glance column sits inside a wider page, no Coming up column;
   it stays put while the events scroll (rows are one line shorter so more fit; railFit drops what still doesn't), and the day list stays 4 across, iPads included (the user, 2026-12-08), 3 under 1024px */
@media (min-width:860px) and (max-width:1819px){
body.look-map .wrap:has(>#calView:not([hidden])){max-width:1640px}
body.look-map:has(#calView:not([hidden])) .ms-in{max-width:1640px;padding-left:40px;padding-right:40px}
body.look-map #calView{position:relative;--rw:clamp(230px,21vw,300px);--rg:28px}
body.look-map #mapRail{display:block;position:absolute;left:0;top:var(--rtop0,900px);bottom:0;width:var(--rw);font-family:var(--sans);color:var(--ink)}
body.look-map #mapRail .mr-pick p{display:none}
body.look-map #calView>:is(.calfilt,.chips,.status,.list,.restbar,.bigwrap,.followend){margin-left:calc(var(--rw) + var(--rg))}
body.look-map #list .list{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
body.look-map #mapRail h2{font-size:1.6rem}}
@media (min-width:860px) and (max-width:1279px){body.look-map .wrap:has(>#calView:not([hidden])){padding-left:24px;padding-right:24px}
body.look-map:has(#calView:not([hidden])) .ms-in{padding-left:24px;padding-right:24px}
body.look-map #calView{--rw:200px;--rg:22px}body.look-map #list .list{gap:12px}}
@media (min-width:860px) and (max-width:1023px){body.look-map #list .list{grid-template-columns:repeat(3,minmax(0,1fr))}}
/* the phone's "Updated" line is for phones only; wider screens have it in the subtitle */
@media (min-width:641px){#phUpd{display:none}}
#mapRail2 .mr-sec{gap:4px}
#mapRail2 .mr-more{height:1px}
.mr-pick p{margin:2px 0 0;font-size:.8rem;line-height:1.4;color:var(--ink);opacity:.8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mr-pick{align-items:flex-start!important}.mr-pick .thumb{margin-top:2px!important}
/* the rail stays put while the page scrolls and never scrolls on its own (the user, 2026-12-07): rows that don't fit the window are dropped by railFit */
.mr-in{position:sticky;top:var(--rtop,150px);display:flex;flex-direction:column;gap:14px;overflow:hidden;padding:2px 4px 8px 2px}
#mapRail h2{margin:0;font-family:var(--display);font-weight:800;font-size:1.9rem;line-height:1.05;letter-spacing:-.02em;color:var(--ink)}
body.cap #mapRail h2{font-family:"Caprasimo",var(--display);font-weight:400;letter-spacing:0;font-size:1.85rem;line-height:1.1}
#mapRail h2 em{font-style:normal;color:var(--mbrick,#a33c26)}
.mr-day{display:grid;grid-template-columns:30px 1fr;gap:0 10px;align-items:center;margin:0;font-size:.9rem;line-height:1.3;color:var(--muted)}
.mr-day .wxsvg{width:30px;height:30px;grid-row:1/3}.mr-day b{color:var(--ink);font-weight:700}
.mr-cnt{margin:0;font-size:.95rem;font-weight:600;color:var(--ink)}.mr-cnt b{color:var(--mbrick,#a33c26);font-weight:800}
#mapRail .mr-map{align-self:flex-start;display:inline-flex;align-items:center;gap:7px;border:1px solid var(--ink);background:var(--surface);color:var(--ink);border-radius:99px;padding:7px 14px;font:inherit;font-weight:600;font-size:.86rem;cursor:pointer}
#mapRail .mr-map:hover{background:var(--ink);color:var(--surface)}
#mapRail .mr-map svg{width:15px;height:15px}
.mr-sec{display:flex;flex-direction:column;gap:2px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 8px 8px}
:is(#mapRail,#mapRail2) h3{margin:0 6px 4px;font-family:var(--sans);font-size:.78rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
:is(#mapRail,#mapRail2) .mr-row{display:flex;gap:10px;align-items:center;text-align:left;width:100%;background:none;border:0;border-radius:10px;padding:6px;color:inherit;font:inherit;cursor:pointer}
:is(#mapRail,#mapRail2) .mr-row:hover{background:var(--chip)}
:is(#mapRail,#mapRail2) .mr-row:focus-visible,#mapRail .mr-map:focus-visible{outline:2px solid var(--blossom);outline-offset:2px}
.mr-up{align-items:flex-start!important}.mr-up i{font-style:normal;font-size:.74rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mbrick,#a33c26)}
.mr-up p{margin:3px 0 0;font-size:.82rem;line-height:1.45;color:var(--ink);opacity:.85;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.mr-up .thumb{margin-top:3px!important}
.mr-row .thumb{flex:none;width:52px;height:52px;border-radius:9px;margin:0}
.mr-row span{min-width:0;display:flex;flex-direction:column;gap:2px}
.mr-row b{font-weight:700;font-size:.88rem;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mr-row small{font-size:.78rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:640px){.ms-in{padding:6px 12px}.ms-in .ms-nav{display:none}#mapStripSub .ms-nav{display:flex}#mapStripSub .ms-nav button{height:36px}}
`;
{const st=document.createElement("style");st.id="mapCss";st.textContent=css;document.head.appendChild(st);}

// ---------------------------------------------------------------- towns, projection, geography (from the prototype)
// towns: name, state, real lat, real lng, label side (b below, u above, l left, r right)
const T0={fr:['Frederick','MD',39.414,-77.411,'b'],ga:['Gaithersburg','MD',39.143,-77.201,'u'],np:['North Potomac','MD',39.083,-77.265,'b'],ro:['Rockville','MD',39.084,-77.153,'b',1],ol:['Olney','MD',39.153,-77.067,'b'],be:['Bethesda','MD',38.985,-77.095,'l'],cc:['Chevy Chase','MD',38.971,-77.077,'r'],ss:['Silver Spring','MD',38.991,-77.026,'b',1],gb:['Greenbelt','MD',39.005,-76.876,'u'],gd:['Glenn Dale','MD',38.988,-76.820,'b'],bl:['Bladensburg','MD',38.939,-76.934,'b'],co:['Columbia','MD',39.204,-76.861,'l'],ec:['Ellicott City','MD',39.267,-76.798,'u'],ba:['Baltimore','MD',39.290,-76.612,'b',1],an:['Annapolis','MD',38.978,-76.492,'b'],nh:['National Harbor','MD',38.783,-77.017,'r',1],
gt:['Georgetown','DC',38.906,-77.066,'l'],wp:['Woodley Park','DC',38.925,-77.052,'l'],du:['Dupont','DC',38.910,-77.043,'l'],br:['Brookland','DC',38.933,-76.995,'l'],nm:['National Mall','DC',38.889,-77.023,'r'],wh:['The Wharf','DC',38.879,-77.024,'b'],dt:['Downtown','DC',38.900,-77.030,'l'],
ar:['Arlington','VA',38.881,-77.105,'b',1],al:['Alexandria','VA',38.805,-77.047,'l'],mc:['McLean','VA',38.934,-77.177,'b'],ty:['Tysons','VA',38.918,-77.231,'u',0,'Layered pastry cafe just opened'],vi:['Vienna','VA',38.901,-77.265,'l'],fc:['Falls Church','VA',38.882,-77.171,'b',0,'Bagel Beast opens Sat Dec 5'],gf:['Great Falls','VA',38.998,-77.288,'r',0,'Colvin Run Mill lantern tour, Dec 18'],re:['Reston','VA',38.959,-77.357,'r',1],he:['Herndon','VA',38.970,-77.386,'b',0,'Narenj Iranian Restaurant just opened'],st:['Sterling','VA',39.006,-77.429,'r'],le:['Leesburg','VA',39.116,-77.564,'b'],fx:['Fairfax','VA',38.846,-77.306,'b'],ce:['Centreville','VA',38.840,-77.429,'b'],sp:['Springfield','VA',38.789,-77.187,'b'],oc:['Occoquan','VA',38.684,-77.260,'b']};
// The map is light at every hour: no dark night. Each colour has four looks, picked by u = hours past sunset (or before sunrise):
// day; golden hour (warm land, apricot water); dusk (rose water, lilac stone); blue hour, which holds all evening (cool mint land,
// periwinkle water, lamp-lit gold roads). Hues stay clean: the land cools toward mint, never toward grey, and the labels keep their ink.
const PAL={'--land':['cfd9a4','d9dc9a','d1dba9','c4dcb2'],'--park':['9dbf7c','a6c274','9dbf86','8fbd92'],'--water':['86c2d6','f1cc96','d8bddb','a3b5ee'],
 '--road':['fbf3d6','fff1c4','ffebc8','ffe39c'],'--edge':['8d9a68','949a60','8d9a74','7c967e'],'--bld0':['f1e4c8','f9e5c2','f8e2d4','f1e6ef'],'--bld1':['ddc9a6','eacb9e','e6c6ba','d8c9dc'],
 '--roof':['b5533c','c2553a','b94d40','ad4542'],'--tree':['5f8f55','5c8a4c','588a5a','4b8364'],'--ltx':['46522f','4a4b2b','465039','33463f'],'--lead':['0e1a30','0e1a30','0e1a30','0e1a30'],
 '--dk1':['ffffff','ffb43c','ffa47c','8d8cf2'],'--dk2':['ffffff','ffc27a','c99cf0','f6a3c4']};
const PU=[-1,-.2,.45,1.1];
for(const k in PAL)PAL[k]=PAL[k].map(h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)));
// how far into the evening: 0 = day, 3 = blue hour
const phase=u=>u<=PU[0]?0:u>=PU[3]?3:(i=>i+(u-PU[i])/(PU[i+1]-PU[i]))(PU.findIndex((v,i)=>u<PU[i+1]));
const ramp=(k,f)=>{const P=PAL[k],i=Math.min(2,Math.floor(f)),g=f-i,a=P[i],b=P[i+1];return 'rgb('+a.map((v,j)=>Math.round(v+(b[j]-v)*g))+')'};
// projection: real lat/lng, with the crowded centre stretched (not to scale, but north stays north and west stays west)
const KX=[[-77.66,0],[-77.45,.065],[-77.31,.2],[-77.07,.49],[-77.01,.66],[-76.93,.755],[-76.36,1]],KY=[[39.47,0],[39.2,.1],[39.02,.25],[38.94,.38],[38.87,.7],[38.77,.89],[38.6,1]];
const pw=(K,v)=>{let i=0;const up=K[1][0]>K[0][0];while(i<K.length-2&&(up?v>K[i+1][0]:v<K[i+1][0]))i++;const a=K[i],b=K[i+1];return a[1]+(v-a[0])/(b[0]-a[0])*(b[1]-a[1])};
const ipw=(K,f)=>{let i=0;while(i<K.length-2&&f>K[i+1][1])i++;const a=K[i],b=K[i+1];return a[0]+(f-a[1])/(b[1]-a[1])*(b[0]-a[0])};
let VW=0,VH=0,WW=0,CW=176,Y0=8,Y1=0,B=[0,0,0,0],pan=0,panMode=false,OB=[],C=[0,0],CX=0,HL=null,CS=1;
const X=ln=>B[0]+pw(KX,ln)*(B[2]-B[0]),Y=la=>B[1]+pw(KY,la)*(B[3]-B[1]);
function sm(pts,closed){const P=pts.map(([la,ln])=>[X(ln),Y(la)]),n=P.length,g=i=>closed?P[(i+n)%n]:P[clamp(i,0,n-1)];let d='M'+P[0].map(v=>v.toFixed(1));
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),e=g(i+2);d+='C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(v=>v.toFixed(1))}return d+(closed?'Z':'')}
const RIV=[[39.36,-77.78],[39.27,-77.55],[39.16,-77.52],[39.07,-77.36],[39.0,-77.25],[38.965,-77.18],[38.93,-77.115],[38.902,-77.068],[38.87,-77.04],[38.83,-77.035],[38.79,-77.032],[38.72,-77.045],[38.66,-77.1],[38.56,-77.2],[38.4,-77.25]],
 ANA=[[38.955,-76.93],[38.92,-76.94],[38.87,-76.95],[38.83,-76.965],[38.805,-76.995],[38.81,-77.035]],OCC=[[38.75,-77.44],[38.7,-77.32],[38.68,-77.25],[38.655,-77.19],[38.64,-77.13]],
 BAY=[[39.62,-76.2],[39.42,-76.3],[39.31,-76.42],[39.26,-76.5],[39.275,-76.59],[39.245,-76.59],[39.2,-76.48],[39.08,-76.42],[39.0,-76.44],[38.972,-76.475],[38.93,-76.46],[38.8,-76.52],[38.68,-76.53],[38.5,-76.5],[38.3,-76.5]],
 DCB=[[38.996,-77.041],[38.893,-76.909],[38.791,-77.039],[38.83,-77.035],[38.87,-77.04],[38.902,-77.068],[38.934,-77.118]],
 BELT=[[39.02,-77.1],[39.012,-77.03],[39.02,-76.95],[38.992,-76.89],[38.93,-76.855],[38.85,-76.87],[38.8,-76.95],[38.793,-77.04],[38.797,-77.12],[38.79,-77.18],[38.85,-77.215],[38.92,-77.21],[38.97,-77.18],[39.0,-77.15]],
 ROADS=[[[39.02,-77.12],[39.09,-77.17],[39.14,-77.21],[39.28,-77.32],[39.4,-77.42]],[[39.02,-76.94],[39.15,-76.85],[39.24,-76.7],[39.285,-76.63]],[[38.89,-77.08],[38.887,-77.17],[38.88,-77.26],[38.858,-77.31],[38.84,-77.43],[38.8,-77.7]],[[38.79,-77.18],[38.685,-77.25],[38.5,-77.33]],[[38.93,-77.22],[38.952,-77.35],[38.962,-77.39],[38.99,-77.45],[39.11,-77.56]],[[38.92,-76.95],[38.95,-76.8],[38.985,-76.52]],[[39.41,-77.4],[39.33,-77.0],[39.29,-76.68]]],
 PARKS=[[39.27,-77.47,56,20],[38.962,-77.047,9,34],[39.03,-77.27,40,16],[39.06,-76.8,46,22],[38.8,-77.53,52,26],[38.67,-77.42,64,22],[39.36,-76.9,70,16],[38.85,-76.7,70,44],[39.12,-77.42,44,16],[38.74,-77.12,40,14],[39.2,-76.55,40,18]],
 TXT=[['MARYLAND',39.31,-77.13],['VIRGINIA',38.745,-77.5],['D.C.',38.905,-76.985],['Potomac River',39.115,-77.47,24,1],['Chesapeake Bay',38.84,-76.4,90,1],['Capital Beltway',38.825,-76.9,-22,1],['I-270',39.25,-77.33,38,1],['I-95',39.2,-76.8,-40,1],['I-66',38.815,-77.55,8,1],['I-70',39.4,-77.25,10,1]];
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
TXT[1][1]=38.725;TXT[1][2]=-77.37; // "VIRGINIA" sits clear of the Metro legend
const world=document.createElement("div");world.id="mhWorld";
host.setAttribute("role","region");host.setAttribute("aria-label","Map of the day’s events, town by town");
host.innerHTML=`<p class="m-hint" id="mhHint" hidden>Pinch to zoom · drag to move</p>
<aside class="m-panel" id="mhPanel" hidden></aside>
<div class="m-bar" id="mhBar">
 <div class="m-head"><h2 id="mhH">Got plans tonight?</h2><output id="mhClk" for="mhRange"></output></div>
 <div class="m-clock"><button type="button" id="mhPlay" aria-pressed="false" aria-label="Play the day, 8 am to midnight"></button>
  <div class="m-track" id="mhTrack"><span id="mhMarks"></span><input type="range" id="mhRange" min="8" max="24" step="0.25" value="18" aria-label="Time of day, 8 am to midnight"></div></div>
 <div class="m-now"><p id="mhCnt"></p><p class="m-allp"><button type="button" class="m-all" id="mhAll" aria-pressed="false">See all day</button></p><p id="mhOut" hidden><button type="button" class="m-outb" id="mhOutB"></button></p><p id="mhRainNote"></p></div>
</div>`;
world.innerHTML=`<svg id="mhBase" aria-hidden="true"></svg><canvas id="mhCloud" aria-hidden="true" hidden></canvas><canvas id="mhRain" aria-hidden="true"></canvas><div id="mhShade"></div><div id="mhOver"><div id="mhGlows" aria-hidden="true"></div><svg id="mhLead" aria-hidden="true"></svg><div id="mhTowns"></div><div id="mhCards"></div></div>`;
host.prepend(world);
{const n=document.createElement("div");n.className="m-next";n.id="mhNext";n.setAttribute("aria-hidden","true");n.innerHTML=`<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" class="m-nb"/><circle cx="11" cy="11" r="9" class="m-nr"/></svg><span></span>`;host.appendChild(n);}
const base=$("mhBase"),over=$("mhOver"),panel=$("mhPanel"),bar=$("mhBar"),range=$("mhRange");
function draw(){seed=11;let pk='',dots='';const rd=sm(BELT,1)+ROADS.map(a=>sm(a)).join('');
 PARKS.forEach(([la,ln,rx,ry])=>{const cx=X(ln),cy=Y(la);pk+=`<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx}" ry="${ry}"/>`;for(let i=0;i<7;i++)dots+=`<circle cx="${(cx+(rnd()*2-1)*rx*.8).toFixed(0)}" cy="${(cy+(rnd()*2-1)*ry*.7).toFixed(0)}" r="${(3+rnd()*3).toFixed(1)}"/>`});
 base.setAttribute('width',WW);base.setAttribute('height',VH);
 base.innerHTML=`<rect x="-80" y="-80" width="${WW+160}" height="${VH+160}" fill="var(--land)"/><g fill="var(--park)">${pk}</g><g fill="var(--tree)" opacity=".7">${dots}</g>
 <path class="wb" fill="var(--water)" d="${sm(BAY)}L${WW+80} ${VH+120}L${WW+80} -80L${X(-76.2).toFixed(0)} -80Z"/>
 <g fill="none" stroke="var(--water)" stroke-linecap="round" stroke-linejoin="round"><path class="wv" stroke-width="9" d="${sm(RIV)}"/><path class="wv" stroke-width="24" d="${sm(RIV.slice(8))}"/><path class="wv" stroke-width="7" d="${sm(ANA)}"/><path class="wv" stroke-width="6" d="${sm(OCC)}"/></g>
 <path d="M${DCB.map(([la,ln])=>X(ln).toFixed(0)+' '+Y(la).toFixed(0)).join('L')}Z" fill="none" stroke="var(--ltx)" stroke-width="1.6" stroke-dasharray="3 7" opacity=".7"/>
 <path class="rc" d="${rd}"/><path class="rf" d="${rd}"/><path id="mhHl" d="${rd}"/>
 <defs><linearGradient id="mhDg" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" style="stop-color:var(--dk1)"/><stop offset="1" style="stop-color:var(--dk2)"/></linearGradient>
 <radialGradient id="mhVg" cx=".5" cy=".46" r=".72"><stop offset=".5" stop-color="#8d8cf2" stop-opacity="0"/><stop offset="1" stop-color="#8d8cf2" stop-opacity=".55"/></radialGradient>
 <radialGradient id="mhLg"><stop offset="0" stop-color="#ffd36e" stop-opacity=".5"/><stop offset=".45" stop-color="#ffbe55" stop-opacity=".18"/><stop offset="1" stop-color="#ffb040" stop-opacity="0"/></radialGradient></defs>
 <g opacity=".62">${TXT.map(([s,la,ln,rot,sml])=>{const x=X(ln).toFixed(0),y=Y(la).toFixed(0);return `<text ${s=='D.C.'?'id="mhDC" ':''}${sml?'class="sm" ':''}x="${x}" y="${y}"${rot?` transform="rotate(${rot} ${x} ${y})"`:''}>${s}</text>`}).join('')}</g>
 <rect class="dsk" x="-80" y="-80" width="${WW+160}" height="${VH+160}" fill="url(#mhDg)"/><rect class="vig" x="0" y="0" width="${WW}" height="${VH}" fill="url(#mhVg)"/><g id="mhLamps"></g>
 <rect x="18" y="${Y1-33}" width="124" height="21" rx="10.5" fill="#0e1a30" stroke="#fff3d9" stroke-opacity=".4" stroke-width="1.2"/><text class="lg" x="30" y="${Y1-18.5}">Metro</text>${Object.values(MC).map((c,i)=>`<circle cx="${78+i*10}" cy="${Y1-22.5}" r="3.4" fill="${c}"/>`).join('')}${metro()}`;HL=$('mhHl');rails();lamps()}
// Street lamps along the roads (lit from sunset), and the points where wet roads and water catch the light in the rain
let LAMPS=[],RPTS=[],WPTS=[];
// points every `step` px along the same smooth curve sm() draws (sampled here in JS: asking the SVG path is far slower)
function curve(pts,closed,step){const P=pts.map(([la,ln])=>[X(ln),Y(la)]),n=P.length,g=i=>closed?P[(i+n)%n]:P[clamp(i,0,n-1)],out=[];let carry=0;
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),e=g(i+2),c1=[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],c2=[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6];
  let px=b[0],py=b[1];for(let k=1;k<=24;k++){const t=k/24,u=1-t,x=u*u*u*b[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*c[0],y=u*u*u*b[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*c[1],l=Math.hypot(x-px,y-py);
   let d=step-carry;while(d<=l){const f=d/l;out.push([px+(x-px)*f,py+(y-py)*f,Math.atan2(y-py,x-px)]);d+=step;}carry=l-(d-step);px=x;py=y;}}return out;}
function lamps(){seed=23;LAMPS=[];RPTS=[];WPTS=[];const inMap=(x,y)=>x>4&&x<WW-4&&y>4&&y<Y1-4;let h='';
 [[BELT,1],...ROADS.map(r=>[r,0])].forEach(([r,c])=>{let px=-99,py=-99,i=0;for(const [x,y] of curve(r,c,6)){i++;if(!inMap(x,y))continue;
   if(i%6==0&&Math.hypot(x-px,y-py)>22){px=x;py=y;LAMPS.push([x,y]);h+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="url(#mhLg)"/><circle class="lc" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3"/>`;}
   if(i%2==0)RPTS.push([x+(rnd()-.5)*2,y+(rnd()-.5)*2,rnd()]);}});
 [[RIV,9],[RIV.slice(8),24],[ANA,7],[OCC,6]].forEach(([r,w])=>{for(const [x0,y0,a] of curve(r,0,9)){const o=(rnd()*2-1)*w*.32,x=x0-Math.sin(a)*o,y=y0+Math.cos(a)*o;if(inMap(x,y))WPTS.push([x,y,rnd()]);}});
 const poly=curve(BAY,0,14).map(q=>[q[0],q[1]]).concat([[WW+80,VH+120],[WW+80,-80],[X(-76.2),-80]]),inP=(x,y)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
 const bx=Math.max(0,Math.min(...poly.map(q=>q[0])));for(let i=0;i<700&&WPTS.length<1400;i++){const x=bx+rnd()*(WW-bx),y=rnd()*Y1;if(inMap(x,y)&&inP(x,y))WPTS.push([x,y,rnd()]);}
 $('mhLamps').innerHTML=h;}
// ---- Metro: six lines drawn like the official diagram (straight runs, rounded 45-degree bends, parallel stripes on shared track).
// A station that belongs to a drawn town sits on that town; the others are placed from the towns so the runs come out straight.
const MC={O:'#ED8B00',S:'#919D9D',B:'#009CDE',Y:'#FFD100',G:'#00B140',R:'#BF0D3E'};
// stations that are not labelled towns: label ('' = none), label side, 1 = a stop with a dot (0 = only a bend in the line)
// Every ring on the map is a station with its name beside it: a drawn town, or one of the named stations here. Gallery Place, Stadium-Armory and
// Fort Totten are only bends (no ring), so no ring is left without a name.
const ST={sg:['Shady Grove','l',1],gm:['Glenmont','u',1],us:['Union Station','b',1],ry:['Rosslyn','u',1],nc:['New Carrollton','r',1],as:['Ashburn','l',1],ia:['Dulles Airport','b',1],lg:['Largo','r',1],na:['National Airport','r',1],pe:['Pentagon','l',1],hu:['Huntington','r',1],mv:['Mt Vernon|Sq','r',1],bv:['Branch Avenue','r',1],ny:['Navy Yard','b',1],cp:['College Park','b',1],gp:['','',0],sa:['','',0],ft:['','',0],ch:['','',0],an:['','',0]};
// interchanges drawn with a double ring: Metro Center, Gallery Place, L'Enfant Plaza, Fort Totten, Rosslyn, Pentagon, King Street, East Falls Church, Stadium-Armory
const HUB={dt:1,gp:1,nm:1,ft:1,ry:1,pe:1,al:1,fc:1,sa:1};
const LN=[['O','vi fc ar ry dt nm sa nc'],['S','as ia he re ty mc fc ar ry dt nm sa lg'],['B','sp al na pe ry dt nm sa lg'],['Y','hu al na pe nm gp mv'],['G','bv an ny wh nm gp mv ch ft cp gb'],['R','sg ro be wp du dt gp us br ft ss gm']].map(([c,s])=>[MC[c],s.split(' ')]);
// how a stretch gets from one station to the next: s straight, d the 45-degree part first, o the flat or upright part first. Unlisted: straight when it is already close to flat, upright or 45 degrees, else d.
const EM={vifc:'o',arry:'d',rety:'d',tymc:'d',spal:'o',pery:'d',ftcp:'d',ftss:'d',here:'s',mcfc:'s',fcar:'s',whnm:'s',dtnm:'s',robe:'s',bewp:'s',wpdu:'s',dudt:'s'};
const stop=k=>!ST[k]||ST[k][2],EDG={},ON={},TR=[],RR={};let M=[],ax=0,ay=0,TS=1,SL=[],LR=[],MKS=[];
const hitA=(a,b,m)=>Math.max(0,Math.min(a[2],b[2]+m)-Math.max(a[0],b[0]-m))*Math.max(0,Math.min(a[3],b[3]+m)-Math.max(a[1],b[1]-m)); // overlap area of two boxes
LN.forEach(([c,ks],li)=>{ks.forEach((k,i)=>{if(stop(k))(ON[k]=ON[k]||[]).push(c);if(i){const a=ks[i-1],e=a<k?a+k:k+a;(EDG[e]=EDG[e]||{d:a,l:[]}).l.push(li)}});
 const n=ks.filter(stop).length,m=li==3||li==4?2:3;for(let j=0;j<m;j++)TR.push({l:li,i:Math.round((j+.3)*(n-1)/m),d:j%2?-1:1,w:.4+j*.7+li*.13,s:null})}); // 2 or 3 trains a line, parked at stations to begin with
// Downtown is drawn as a diagram, not from its real spots (they are a few hundred metres apart and would pile up): Metro Center (Downtown),
// Gallery Place and Union Station on one flat run, L'Enfant Plaza (National Mall) a 45-degree step south-east of Metro Center, the Wharf
// below it on the water, Dupont and Woodley Park up the Red Line to the north-west, and Pentagon, National Airport and Alexandria stacked
// on the Yellow and Blue to the south-west. Offsets in pixels at 1440 wide, from where Metro Center really projects; the real
// lat/lng still decide which town an event belongs to.
let KDY=1;const CORE={gt:[-128,-56],du:[-56,-52],wp:[-114,-108],nm:[84,76],wh:[84,150],br:[178,-104],al:[-44,214],nh:[96,244]};let KD=1;
function core(){KD=panMode?1.3:clamp(WW/1440,.86,1.1);KDY=panMode?Math.min(KD,clamp((Y1-Y0)/713,.55,1.1)):KD;const a=[T.dt.x,T.dt.y];for(const k in CORE){T[k].x=a[0]+CORE[k][0]*KD;T[k].y=a[1]+CORE[k][1]*KDY;}} // a short map (a phone in its browser) squeezes downtown upright, not sideways
// where every station and bend sits, in map pixels
function geo(k){const p={};for(const q in T)p[q]=[T[q].x,T[q].y];const {dt,nm,al,ar,br,ss,gb,he,ro,be,wh}=p,u=Math.hypot(be[0]-ro[0],be[1]-ro[1])||1,d=KD,dy=KDY;
 p.sg=[ro[0]-(be[0]-ro[0])/u*36*k,ro[1]-(be[1]-ro[1])/u*36*k];                   // Red: Shady Grove carries the Rockville–Bethesda run on up
 p.gp=[nm[0],dt[1]];p.us=[br[0],dt[1]];p.ft=[br[0],br[1]-34*dy];p.gm=[ss[0],ss[1]-66*k]; // flat run Metro Center–Gallery Place–Union Station, then north; Glenmont due north of Silver Spring
 p.mv=[nm[0],dt[1]-62*dy];p.ch=[nm[0],p.ft[1]];p.cp=[gb[0]-46*k,gb[1]];           // Green and Yellow go north from L'Enfant; Green turns east at Columbia Heights
 p.ny=[wh[0]+86*d,wh[1]];p.an=[wh[0]+124*d,wh[1]];p.bv=[p.an[0]+64*k,p.an[1]+64*k];
 p.hu=[al[0],al[1]+42*k];p.na=[al[0],al[1]-40*dy];p.pe=[al[0],p.na[1]-40*dy];    // Alexandria, National Airport, Pentagon: one straight run up the Yellow and Blue
 p.ry=[Math.min(ar[0]+Math.abs(ar[1]-dt[1])+18*k,dt[0]-128*d),dt[1]];
 p.sa=[nm[0]+112*d,nm[1]];p.lg=[p.sa[0]+124*k,nm[1]];p.nc=[p.sa[0]+94*k,nm[1]-94*k];
 p.ia=[he[0]-64*k,he[1]];p.as=[p.ia[0]-50*k,p.ia[1]-50*k];return p}
function metro(){const k=clamp((panMode?1240:WW)/1440,.66,1.1),p=geo(k),LW=5*k,GAP=LW+1.3,RAD=12*k,big={},f1=v=>v.toFixed(1);SL=[];LR=[];let cas='',col='',rg='',tx='',tr='';TS=clamp(k*1.2,.85,1.25);
 const elbow=(a,b,m)=>{const dx=b[0]-a[0],dy=b[1]-a[1],mn=Math.min(Math.abs(dx),Math.abs(dy)),mx=Math.max(Math.abs(dx),Math.abs(dy));
  if(!m)m=mn<mx*.21||mn>mx*.65?'s':'d';if(m=='s'||mn<3||mx-mn<3)return null;const sx=Math.sign(dx)*mn,sy=Math.sign(dy)*mn;return m=='d'?[a[0]+sx,a[1]+sy]:[b[0]-sx,b[1]-sy]};
 M=LN.map(([c,ks],li)=>{const P=[],sg=[],si=[];
  ks.forEach((b,i)=>{if(i){const a=ks[i-1],e=EDG[a<b?a+b:b+a],f=e.d===a,n=e.l.length,el=elbow(p[f?a:b],p[f?b:a],EM[f?a+b:b+a]),off=(e.l.indexOf(li)-(n-1)/2)*GAP*(f?1:-1);
    big[a]=Math.max(big[a]||1,n);big[b]=Math.max(big[b]||1,n);if(el){P.push(el);sg.push([0,0,off,n])}sg.push([0,0,off,n])}
   P.push(p[b]);if(stop(b))si.push(P.length-1)});const atStop=new Set(si);
  sg.forEach((s,i)=>{const dx=P[i+1][0]-P[i][0],dy=P[i+1][1]-P[i][1],l=Math.hypot(dx,dy)||1;s[0]=dx/l;s[1]=dy/l;const h=LW/2+2+(s[3]-1)*GAP/2;for(let d=0;d<=l;d+=4)LR.push([P[i][0]+s[0]*d-h,P[i][1]+s[1]*d-h,P[i][0]+s[0]*d+h,P[i][1]+s[1]*d+h])}); // unit direction and sideways offset of each stretch
  const Q=P.map((q,i)=>{const s=sg[Math.max(0,i-1)],u=sg[Math.min(sg.length-1,i)],cr=s[0]*u[1]-s[1]*u[0];
   if(Math.abs(cr)<.2)return [q[0]-(s[1]*s[2]+u[1]*u[2])/2,q[1]+(s[0]*s[2]+u[0]*u[2])/2];
   const t=clamp(((s[1]*s[2]-u[1]*u[2])*u[1]-(u[0]*u[2]-s[0]*s[2])*u[0])/cr,-GAP*2.5,GAP*2.5);return [q[0]-s[1]*s[2]+s[0]*t,q[1]+s[0]*s[2]+s[1]*t]});
  let d='M'+f1(Q[0][0])+' '+f1(Q[0][1]);
  for(let i=1;i<Q.length;i++){const v=Q[i],a=Q[i-1],b=Q[i+1];
   if(b){const la=Math.hypot(v[0]-a[0],v[1]-a[1]),lb=Math.hypot(b[0]-v[0],b[1]-v[1]);
    if(!atStop.has(i)&&la>2&&lb>2&&Math.abs((v[0]-a[0])*(b[1]-v[1])-(v[1]-a[1])*(b[0]-v[0]))/la/lb>.1){ /* a bend at a station stays sharp, so the line runs through the middle of its ring */const r=Math.min(RAD,la/2,lb/2); // a rounded bend
     d+='L'+f1(v[0]-(v[0]-a[0])/la*r)+' '+f1(v[1]-(v[1]-a[1])/la*r)+'Q'+f1(v[0])+' '+f1(v[1])+' '+f1(v[0]+(b[0]-v[0])/lb*r)+' '+f1(v[1]+(b[1]-v[1])/lb*r);continue}}
   d+='L'+f1(v[0])+' '+f1(v[1])}
  cas+=`<path d="${d}"/>`;col+=`<path id="ml${li}" stroke="${c}" d="${d}"/>`;return {c,sp:si.map(i=>Q[i]),ks:ks.filter(stop)}});
 for(const q in ON){const c=p[q],n=big[q]||1,hub=HUB[q],r=LW/2+1.3+(n-1)*GAP/2+(hub?2.2*k:0),s=ST[q];RR[q]=r;
  rg+=`<circle class="ring" id="rg${q}" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}"/>`+(hub?`<circle class="ring2" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r-3*k)}"/>`:'');
  SL.push(Object.assign([c[0]-r-1,c[1]-r-1,c[0]+r+1,c[1]+r+1],{st:1,k:q}));} // town labels keep clear of these dots and their names (see fitLabels)
 // a named station's label: its usual side if that is clear of the lines and other names, else the nearest clear side or nudge
 STN={};for(const q in ON){const s=ST[q];if(!s||!s[0])continue;const ls=s[0].split('|'),bx=Object.assign([0,0,0,0],{st:1,tx:1,k:q});
  STN[q]={c:p[q],r:RR[q],ls,w:Math.max(...ls.map(textW)),nl:ls.length-1,pref:s[1],bx};SL.push(bx);snPick(q,[]);tx+=`<text class="sl" id="sn${q}" data-k="${q}" text-anchor="${STN[q].sd=='r'?'start':STN[q].sd=='l'?'end':'middle'}">${snTxt(q)}</text>`;}
 TR.forEach((t,j)=>{tr+=`<g id="tr${j}">`+`<g><rect class="car" x="-4.8" y="-3.3" width="9.6" height="6.6" rx="2.3"/><rect x="-4.3" y="-1" width="8.6" height="2" fill="${LN[t.l][0]}"/></g>`.repeat(3)+'<g class="mhd"><circle r="7" fill="url(#mhLg)"/><circle class="hc" r="2.1"/></g></g>'});
 return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#0e1a30" stroke-width="${f1(LW+2.2)}" opacity=".9">${cas}</g><g stroke-width="${f1(LW)}">${col}</g></g>${rg}${tx}<g>${tr}</g>`}
// station names: the text's real width (from the page font), the best spot, and its tspans
let STN={},MCV=null;
function textW(v){if(!MCV){MCV=document.createElement('canvas').getContext('2d');}MCV.font='700 9.5px '+(getComputedStyle(host).getPropertyValue('--sans')||'sans-serif');return MCV.measureText(v).width+1;}
function snPick(q,extra){const o=STN[q],{c,r,w,nl}=o;let best=null,bs=1e12;
 [o.pref,...['r','l','u','b'].filter(v=>v!==o.pref)].forEach((sd,si)=>{for(const n of [0,6,-6,12,-12,18,-18,26,-26])for(const f of [0,7,14]){
  const hz=sd=='r'||sd=='l',x=Math.round(c[0]+(sd=='r'?r+5+f:sd=='l'?-r-5-f:n)),y=Math.round(c[1]+(sd=='u'?-r-5-f-nl*10:sd=='b'?r+12+f:3.4-nl*5)+(hz?n:0)),x0=sd=='r'?x:sd=='l'?x-w:x-w/2,bx=[x0,y-9,x0+w,y+3+nl*10];
  let a=si*5+Math.abs(n)+f*1.5;if(a>=bs)continue;for(const b of LR)a+=hitA(bx,b,-.5)*40;for(const b of SL)if(b!==o.bx)a+=hitA(bx,b,1)*40;for(const b of extra)a+=hitA(bx,b,1)*40;if(a<bs){bs=a;best=[sd,x,y,bx];}}});
 const [sd,x,y,bx]=best;o.sd=sd;o.x=x;o.y=y;bx.forEach((v,i)=>{o.bx[i]=v;});}
const snTxt=q=>{const o=STN[q];return o.ls.map((v,i)=>`<tspan x="${o.x}"${i?' dy="10"':` y="${o.y}"`}>${v}</tspan>`).join('');};
const snSet=q=>{const el=$('sn'+q);if(!el)return;el.setAttribute('text-anchor',STN[q].sd=='r'?'start':STN[q].sd=='l'?'end':'middle');el.innerHTML=snTxt(q);};
// a station's ring is lit in the colour of a train stopped there, and stays lit until the last stopped train has left
const lit=(r,c,on)=>{const a=r._c||(r._c=[]);if(on)a.push(c);else{const i=a.indexOf(c);if(i>=0)a.splice(i,1)}r.style.cssText=a.length?`fill:${a[a.length-1]};stroke:#fff;stroke-width:2.6px;transition:none`:''};
function rails(){M.forEach((m,li)=>{const el=$('ml'+li),len=m.len=el.getTotalLength(),n=Math.ceil(len/4)+2,tab=m.tab=new Float32Array(n*2); // sample each SVG path once; frames then read the table, no layout
  for(let j=0;j<n;j++){const q=el.getPointAtLength(Math.min(len,j*4));tab[j*2]=q.x;tab[j*2+1]=q.y}
  m.stops=m.sp.map(q=>{let b=0,bd=1e9;for(let j=0;j<n;j++){const d=(tab[j*2]-q[0])**2+(tab[j*2+1]-q[1])**2;if(d<bd){bd=d;b=j}}return clamp(b*4,17,len-17)});m.rings=m.ks.map(k=>$('rg'+k))});
 TR.forEach((t,j)=>{const m=M[t.l];t.el=$('tr'+j).children;t.s=t.s==null||t.w>0?m.stops[t.i]:t.s*m.len/t.L;t.L=m.len;if(t.w>0&&t.on)lit(m.rings[t.i],m.c,true);put(t)})}
const at=(m,s)=>{s=clamp(s,0,m.len-.5)/4;const i=s|0,f=s-i,b=m.tab;ax=b[i*2]+(b[i*2+2]-b[i*2])*f;ay=b[i*2+1]+(b[i*2+3]-b[i*2+1])*f};
function put(t){const m=M[t.l];for(let k=0;k<4;k++){const s=t.s+(k<3?(k-1)*10.6*TS:t.d*17*TS);at(m,s-3.5);const x=ax,y=ay;at(m,s+3.5); // three cars, then the headlight out in front
  t.el[k].setAttribute('transform',`translate(${((x+ax)/2).toFixed(1)} ${((y+ay)/2).toFixed(1)})`+(k<3?` rotate(${(Math.atan2(ay-y,ax-x)*57.3).toFixed(0)}) scale(${TS.toFixed(2)})`:''))}}
function step(dt){TR.forEach(t=>{const m=M[t.l],n=m.stops.length;
 if(t.w>0){t.w-=dt;if(t.w<=0){if(t.on){t.on=false;lit(m.rings[t.i],m.c,false)}if(t.i+t.d<0||t.i+t.d>=n)t.d=-t.d;t.to=t.i+t.d}return} // waiting at a platform; the ring fades as the last train leaves
 const g=m.stops[t.to]-t.s,rem=Math.abs(g),v=Math.min(44,9+rem*1.5,9+Math.abs(t.s-m.stops[t.i])*2.4)*dt; // ease out of one station and into the next
 if(rem<=v){t.s=m.stops[t.to];t.i=t.to;t.w=1.1;t.on=true;lit(m.rings[t.i],m.c,true)}else t.s+=Math.sign(g)*v;put(t)})}
// ---- one landmark per town, drawn flat in the map's colours
const fl=k=>(k+'').length>1?k:'var(--'+{0:'bld0',1:'bld1',r:'roof',e:'edge',a:'water',x:'ltx',d:'road'}[k]+')',pa=(k,c)=>c?`class="${c}"`:`fill="${fl(k)}"`;
const Rc=(x,y,w,h,k=0,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${pa(k,c)}/>`,A=(d,k=0,c)=>`<path d="${d}" ${pa(k,c)}/>`,O=(x,y,r,k=0,c)=>`<circle cx="${x}" cy="${y}" r="${r}" ${pa(k,c)}/>`;
const S=(d,k='x',w=1.4)=>`<path d="${d}" fill="none" stroke="${fl(k)}" stroke-width="${w}" stroke-linecap="round"/>`,Oo=(x,y,r,w=1.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--ltx)" stroke-width="${w}"/>`;
const Wn=(x,y,nx=1,ny=1,dx=4.6,dy=6)=>{let s='';for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)s+=`<rect class="mw${(i*3+j*5+nx)%4?'':' mw0'}" x="${(x+i*dx).toFixed(1)}" y="${(y+j*dy).toFixed(1)}" width="2.4" height="3.2"/>`;return s}; // windows: some lit every night, all lit when the town has something on
const Gb=(x,y,w,h=5,k='r')=>A(`M${x-1} ${y}L${x+w/2} ${y-h}L${x+w+1} ${y}Z`,k),sp=(x,y,w=6)=>Rc(x,y,w,40-y)+Gb(x-.4,y,w+.8,11)+Wn(x+w/2-1.2,y+3);
const cab=(x,b)=>Rc(x,b-9.6,15,7,'r')+Rc(x+5,b-12.6,5,3,'r')+Rc(x+6.2,b-11.8,2.6,1.6,0,'mw mw0')+Wn(x+2,b-8)+Wn(x+10.6,b-8)+O(x+3.5,b-1.6,1.6,'e')+O(x+11.5,b-1.6,1.6,'e'); // a red caboose
const K='#1b2233',Wh='#f6f1e4',sk=x=>O(x,20.5,1.3,'x')+S(`M${x} 22V25.5l-1.6 2M${x} 25.5l1.8 1.8M${x-2} 23.4h4`,'x',.9);
// town: [width, height, drawing, sideways nudge]
const L={
ba:[60,40,Rc(5,12,10,28)+Rc(4,9.5,12,2.8,'r')+Rc(7.5,3,5,6.5,1)+A('M7 3L10 0L13 3Z','r')+O(10,17,3,0,'mw mw0')+Wn(7,24,2,2,4,6)+Rc(22,22,36,18,1)+Rc(20,20,40,2.4,'r')+S('M27 20V17M53 20V17','e',1.2)+'<rect class="mne" x="23" y="6" width="34" height="11" rx="1.5"/><text x="40" y="13.8" text-anchor="middle">Domino</text>'+Wn(25,26,7,2,4.6,6.5)], // Bromo Seltzer tower, Domino Sugars sign
an:[52,40,Rc(6,26,28,14)+A('M5 26L20 19L35 26Z','r')+Rc(15,14,10,6,1)+A('M14 14Q20 3 26 14Z','r')+Rc(18.6,3,2.8,4)+S('M20 3V0','x',1)+Wn(9,30,5,1,5)+Wn(17,15.5,2,1,4)+S('M44 34V8M39 34V17','x',1.1)+A('M45 10V31H51Z')+A('M36 34H52L50 38H38Z','e')+A('M34 38h18v2h-18z','a')], // State House, masts
fr:[46,40,Rc(2,28,42,12,1)+A('M1 28L8 23H38L45 28Z','r')+sp(6,17)+sp(20,12,7)+sp(34,19)+Wn(13.5,32,2,1,3.6)+Wn(28,32,2,1,3.4)], // clustered spires
ec:[58,38,A('M0 20H22V38H18Q18 27 11 27Q4 27 4 38H0Z',1)+Rc(0,17.6,24,2.4,'e')+Rc(24,24,10,14)+Gb(24,24,10)+Rc(35,19,10,19,1)+Gb(35,19,10)+Rc(46,13,10,25)+Gb(46,13,10)+Wn(26,27,2,2,4,5.5)+Wn(37,22,2,3,4,5.5)+Wn(48,16,2,3,4,6)+A('M22 38L58 34V38Z','e'),16], // B&O bridge, Main Street climbing the hill
co:[50,36,A('M0 36Q25 27 50 36Z','a')+S('M16 32V19','x',1.8)+[...Array(9)].map((_,i)=>{const a=Math.PI*(1+i/8),x=(16+11*Math.cos(a)).toFixed(1),y=(18+11*Math.sin(a)).toFixed(1);return S(`M16 18L${x} ${y}`,'x',.9)+O(x,y,1.5,0,'mne')}).join('')+Rc(32,24,14,9)+Gb(32,24,14)+Wn(35,27,2,1,5),-14], // the People Tree by the lake
ga:[58,30,Rc(5,15,22,15,'r')+A('M0 15L6 8H26L32 15Z','e')+Rc(14,4,4,5,'r')+Wn(8,19,4,1,5)+cab(39,30)+S('M33 29.5H58','e',1)], // B&O station and caboose
ro:[42,42,Rc(3,22,34,20,'r')+A('M2 22L9 15L16 22Z','r')+A('M24 22L31 15L38 22Z','r')+Rc(15.5,7,9,16,'r')+A('M14 7L20 0L26 7Z','e')+Rc(2,21.4,36,1.2)+O(20,12,2.8,0,'mw mw0')+Wn(6,26,6,2,5.2,7)+Rc(18.5,35,3,7),17], // Red Brick Courthouse
ol:[46,30,A('M6 30V15L11 8L23 3L35 8L40 15V30Z','r')+Rc(19,20,8,10)+S('M19 20L27 30M27 20L19 30','e',.8)+Rc(21.2,9,3.6,4,0,'mw mw0')+Rc(40,21,6,9,1)+Wn(41.8,24)], // Olney Theatre's barn
be:[36,44,Rc(12,3,13,41)+Rc(11,1.5,15,2.2,'r')+Wn(14,7,2,6,5,6)+Rc(1,22,10,22,1)+Wn(3,25,2,3,4,6)+Rc(26,16,9,28,1)+Wn(28,19,2,4,3.6,6)+Rc(0,20.5,12,1.8,'r')+Rc(25.4,14.5,10.2,1.8,'r'),-9], // Bethesda Metro tower
cc:[48,24,Rc(2,9,44,15)+Rc(1,7,46,2.4,'r')+Rc(18,3,12,5,1)+[0,1,2,3].map(i=>A(`M${4+i*11} 13h8l1.5 3h-11z`,'r')+Rc(4.5+i*11,17.5,7,4.5,0,'mw mw0')).join(''),20], // The Collection shops
ss:[56,40,Rc(2,18,22,22)+Rc(9,3,5,16,0,'mne')+A('M0 27h26v4.4h-26z','r')+Wn(2,27.6,6,1,4)+Wn(6,34,4,1,4)+Rc(30,7,24,33,1)+Rc(34,2,16,5)+Rc(29,6,26,1.6,'r')+Wn(32.5,10,5,5,4.4,5.8)], // AFI Silver marquee, Discovery building
gb:[40,36,A('M15 30L19 15L23 30Z','e')+'<ellipse cx="19" cy="13" rx="14" ry="5.5" transform="rotate(-28 19 13)" fill="var(--bld0)"/>'+S('M19 13L27 1','x',1.2)+O(27,1.6,1.4,'r')+Rc(11,30,16,6,1)+Wn(14,31.5,3,1,4)], // NASA Goddard dish
gd:[44,32,Rc(8,13,28,19,'r')+A('M6 13L12 6H32L38 13Z','e')+Rc(9,2,3,6,'r')+Rc(32,2,3,6,'r')+Wn(11,16,5,2,5,7)+Rc(20.4,25,3.2,7)], // Marietta House
bl:[30,40,Rc(12,3,6,31)+Rc(5,10,20,6)+O(15,13,2.2,'r')+Rc(8,34,14,3,1)+Rc(5,37,20,3,1)], // Peace Cross
np:[46,30,Rc(4,10,36,20,'r')+Rc(3,8,38,2.4,'e')+Rc(31,1,7,8,'r')+Rc(8,17,12,13)+Rc(24,17,12,13)+Wn(9.5,19,2,1,5)+Wn(25.5,19,2,1,5)+S('M7 8V1','x',.9)+A('M7 1h5v3h-5z','r')], // fire engine house
nh:[60,44,S('M16 19L8 44M16 19L24 44','x',1.6)+Oo(16,19,15,1.5)+S('M1 19H31M16 4V34M5.4 8.4L26.6 29.6M26.6 8.4L5.4 29.6','x',.7)+[[31,19],[26.6,29.6],[16,34],[5.4,29.6],[1,19],[5.4,8.4],[16,4],[26.6,8.4]].map(p=>O(p[0],p[1],1.8,0,'mne')).join('')+Rc(32,20,26,24,1)+Rc(31,18.5,28,1.8,'r')+A('M36 44V28Q45 14 54 28V44Z')+Wn(38.5,28,4,3,3.6,5)], // Capital Wheel, Gaylord atrium
gt:[38,30,Rc(2,14,22,16,'r')+A('M1 14L13 9L25 14Z','e')+Rc(9.5,4,7,11,'r')+A('M9 5L13 0L17 5Z','e')+Wn(3.5,17,5,2,4,5.5)+Rc(11.5,25,3,5,1)+Rc(27,17,5,13,1)+Rc(32,19,5,11,'r')+A('M26.6 17H32.4L29.5 14.5Z','e')], // Healy Hall's tower, Georgetown rowhouses
wp:[40,28,Rc(2,9,6,19,1)+Rc(32,9,6,19,1)+Rc(1,7,8,2.4,'r')+Rc(31,7,8,2.4,'r')+A('M4 8Q20 -3 36 8V11.5Q20 1.5 4 11.5Z','r')+O(16.6,14.6,2,K)+O(23.4,14.6,2,K)+O(20,23.5,5.6,Wh)+A('M14 22q-1 5 2 6h2zM26 22q1 5 -2 6h-2z',K)+O(20,17.6,4.3,Wh)+O(18.4,17.2,1.2,K)+O(21.6,17.2,1.2,K)+O(20,19.4,.7,K)], // Zoo gate and a panda
du:[48,32,Rc(2,28.5,20,3.5,1)+Rc(10.6,14,2.8,15)+A('M4 12H20Q18 17 12 17T4 12Z')+S('M5.5 13q-3 7 -1 15M18.5 13q3 7 1 15','a',1.3)+Rc(27,11,12,21,'r')+Rc(38,7,8,25,'r')+A('M37 7L42 0L47 7Z','e')+Rc(26,9.6,13,1.6,'e')+Wn(29,14,2,3,4.6,6)+Wn(40.8,10,1,3,4,6.5)+Rc(31.5,26.5,3,5.5),-8], // Dupont Circle fountain, a rowhouse
br:[54,36,Rc(4,21,26,15)+A('M9 21Q17 6 25 21Z','a')+Rc(16.2,6.5,1.6,4)+Rc(33,8,5,28)+A('M32.4 8L35.5 0L38.6 8Z','r')+Wn(34.3,11,1,3,4,7)+Wn(7,25,5,1,4.6)+Rc(15,29,4,7,1)+S('M47 24V36','x',1.1)+Rc(41,15,12,9,'r')+'<text x="47" y="21.6" text-anchor="middle" font-size="4.6">ARTS</text>',10], // the Basilica, Arts Walk sign
nm:[52,28,Rc(2,19,34,9)+Rc(1,18,36,1.4,1)+Rc(11,14,16,5)+Rc(13,9,12,5,1)+A('M12.5 9Q19 -1 25.5 9Z')+Rc(18.2,1.5,1.6,3)+Wn(4.5,22,7,1,4.4)+Wn(14.5,10,3,1,3.6)+A('M42 28L43.3 5L44.5 1L45.7 5L47 28Z'),30], // the Capitol, Washington Monument
wh:[54,24,Rc(0,16,54,2,'e')+S('M4 18V24M16 18V24M28 18V24M40 18V24M51 18V24','e',1.4)+Rc(4,7,18,9)+A('M2 7L13 2L24 7Z','r')+Wn(6.5,10,3,1,5)+A('M30 12H52L49 16H33Z','r')+Rc(37,8,8,4)+S('M41 8V1','x',1)+A('M41.6 1.6L47 6H41.6Z')+A('M0 22h54v2h-54z','a'),-31], // fish market shed on the pier, a boat
dt:[36,22,Rc(2,9,32,13)+Rc(1,7.6,34,1.6,'e')+A('M11 9L18 4L25 9Z')+Rc(12,9,12,13,1)+[12.6,15.8,19,22.2].map(x=>Rc(x,9,1.3,13)).join('')+Wn(3.5,12,2,2,4,5)+Wn(26,12,2,2,4,5)+S('M18 4V0','x',.8)+A('M18 0h4v2.4h-4z','r'),-4], // White House front
ar:[38,44,S('M17 43Q15 20 4 3','x',2)+S('M19 43Q19 16 21 0','x',2)+S('M21 43Q25 22 35 8','x',2)+Rc(9,42,20,2,1)], // Air Force Memorial spires
al:[54,44,Rc(3,30,20,14)+Rc(6,21,14,9,1)+Rc(8.5,13,9,8)+Rc(10.5,6,5,7,1)+A('M9.5 6L13 0L16.5 6Z','r')+Wn(5.5,34,4,1,4.4)+Wn(8.5,24,3,1,3.6)+Wn(11.8,15.5)+Rc(27,27,8,17,'r')+Rc(36,23,8,21)+Rc(45,28,8,16,1)+Gb(36,23,8,4)+Rc(26.4,25.6,9.2,1.6,'e')+Rc(44.4,26.6,9.2,1.6,'e')+Wn(29,30,1,2,4,6.5)+Wn(37.6,26,2,3,3.4,6)+Wn(47.6,31,1,2,4,6)], // Masonic Memorial, King Street rowhouses
mc:[48,22,Rc(3,10,42,12)+A('M0 10L24 3L48 10Z','r')+Wn(6,13.5,8,1,4.7)+Rc(22,15,4,7,1)], // community center hall
ty:[56,46,Rc(5,4,12,42)+A('M5 4L17 0.5V4Z',1)+Wn(7,7,2,6,5,6.2)+Rc(19,15,10,31,1)+Wn(21,18,2,4,4.2,6.2)+Rc(31,21,9,25)+Wn(33,24,2,2,3.8,5.5)+Rc(26,34,30,2.2,'e')+S('M31 36V46M43 36V46M54 36V46','e',1.8)+Rc(36,30.4,16,3.4,'#d5dadd')], // Capital One tower, Silver Line viaduct
vi:[54,28,Rc(4,11,20,17)+Gb(4,11,20,8)+Rc(2,19.4,24,1.6,'e')+Wn(7,13.5,3,1,5.6)+Wn(7,22,3,1,5.6)+cab(35,28)+S('M30 27.6H54','e',.9)], // Freeman Store, red caboose
fc:[56,34,Rc(4,15,22,19,'r')+A('M2 15L8 8H22L28 15Z','e')+Wn(7,20,4,1,5)+Rc(13.5,27,3,7)+Rc(32,10,22,24)+Rc(41,1,4.4,10,0,'mne')+A('M30 22h26v4.4h-26z',0,'mne')+Wn(34.5,13,4,1,4.8)+Wn(35,28.5,4,1,4.6)], // The Falls Church, State Theatre marquee
gf:[56,30,A('M0 30V15L7 13L11 19L18 18L22 25L28 30Z','e')+A('M0 15L7 13L11 19L18 18L22 25L28 30H22L17 23L10 24L6 18L0 20Z','a')+S('M3 16.5l3 2M12 21.5l4 1M20 26l3 2.4',Wh,.9)+Rc(36,12,16,18,'r')+A('M35 12L44 5L53 12Z','e')+Wn(39,15,2,2,6,6)+Oo(33,22,6.5)+S('M26.5 22H39.5M33 15.5V28.5M28.4 17.4L37.6 26.6M37.6 17.4L28.4 26.6','x',.7)], // the falls, Colvin Run Mill's wheel
re:[48,30,A('M3 15Q24 -3 45 15Z')+S('M3 15Q24 -3 45 15M12 9.6V15M24 6V15M36 9.6V15','x',.9)+S('M5 15V28M43 15V28M18 15V28M30 15V28','x',1.2)+Rc(2,27.5,44,2.5,'a')+sk(11)+sk(24)+sk(37),14], // Town Center pavilion, skaters
he:[46,26,Rc(3,12,22,14)+A('M0 12L5 5H23L28 12Z','r')+Wn(6,16,4,1,5)+cab(30,26)+S('M26 25.6H46','e',.9),-14], // Herndon Depot, caboose
st:[60,32,A('M5 16Q28 27 50 11V32H5Z',1)+A('M2 11Q28 25 54 6V9.5Q28 28.5 2 14.5Z')+S('M8 17V32M16 20V32M24 21.6V32M32 21V32M40 18V32M47 13.6V32','x',.8)+Wn(10,25,8,1,5)+Rc(54.4,9,2.6,23)+Rc(52,5,7.4,4,1)+O(55.7,4,2.6)+Wn(53.2,5.6,2,1,3)], // Dulles terminal roof and tower
le:[40,40,Rc(4,22,32,18,'r')+Rc(3,21,34,1.4)+A('M9 22L20 14L31 22Z')+[11,16,21.6,27].map(x=>Rc(x,22,1.8,18)).join('')+Rc(16.5,7,7,8)+A('M15.5 7Q20 -1 24.5 7Z','e')+Wn(18.8,9.5)+Wn(5.6,27)+Wn(32,27)], // Loudoun County Courthouse
fx:[40,32,Rc(5,12,30,20)+A('M3 12L20 3L37 12Z',1)+S('M3 12L20 3L37 12','r',1.2)+Rc(9,13,22,19,1)+[9,15.3,22.7,29].map(x=>Rc(x,12,2,20)).join('')+Wn(12,16,1,2,1,7)+Wn(18.8,16)+Wn(25.6,16,1,2,1,7)+Rc(18.5,24,3,8,'r')], // Old Town Hall
ce:[50,22,A('M0 8H50V22H44Q44 12 37 12Q30 12 30 22H20Q20 12 13 12Q6 12 6 22H0Z',1)+Rc(0,6,50,2.4)+Rc(6,20,14,2,'a')+Rc(30,20,14,2,'a')], // Bull Run stone bridge
sp:[60,30,S('M14 12V30M30 9V30M46 12V30','e',1.8)+S('M0 24Q30 -2 60 20','e',4.4)+S('M0 24Q30 -2 60 20','d',2.4)+S('M0 8Q30 30 60 6','e',4.4)+S('M0 8Q30 30 60 6','d',2.4)], // the interchange flyovers
oc:[58,28,Rc(3,12,12,16)+Gb(3,12,12)+Rc(16,8,10,20,'r')+A('M15 8L21 2L27 8Z','e')+Wn(5.5,15,2,2,4.6,6)+Wn(18,11,2,2,4,6.5)+Rc(28,24,30,4,'a')+S('M28 19Q43 11 58 19M30 19V26M56 19V26','x',1.5)+S('M28 15Q43 7 58 15M33 13.6v4M38 11.6v4M43 11v4M48 11.6v4M53 13.6v4','x',.7)]}; // mill houses, footbridge
const T={};
for(const k in T0){const [nm,st,la,ln,sd]=T0[k];T[k]={k,nm,st,la,ln,sd,ev:[],x:0,y:0,el:null,lb:null,mk:null,tl:null,oi:-1};}
// ---- preview placement (from the prototype): each takes the free spot with the shortest leader
const ov=(a,b,m)=>a[0]<b[2]+m&&a[2]>b[0]-m&&a[1]<b[3]+m&&a[3]>b[1]-m;
const lh=(s,q)=>{for(let i=1;i<7;i++){const x=s[0]+(s[2]-s[0])*i/7,y=s[1]+(s[3]-s[1])*i/7;if(x>q[0]&&x<q[2]&&y>q[1]&&y<q[3])return 1}return 0};
const tw=(a,b,c,d,e,f)=>(e-a)*(d-b)-(c-a)*(f-b),xs=(s,g)=>tw(s[0],s[1],s[2],s[3],g[0],g[1])*tw(s[0],s[1],s[2],s[3],g[2],g[3])<0&&tw(g[0],g[1],g[2],g[3],s[0],s[1])*tw(g[0],g[1],g[2],g[3],s[2],s[3])<0; // do two leaders cross?
const seg=(t,q)=>[t.x,t.y-8,clamp(t.x,q[0]+8,q[2]-8),clamp(t.y-8,q[1]+6,q[3]-6)];
function run(list,done,x0,x1,MAX,G,SOFT){let score=0;const out=[],segs=done.map(q=>seg(q.t,q));
 list.forEach(e=>{const t=e.t;if(t.x<x0||t.x>x1)return;const ax=t.x,ay=t.y-8,dl=Math.hypot(ax-C[0],ay-C[1])||1,ux=(ax-C[0])/dl,uy=(ay-C[1])/dl;let best=MAX,bq=null;
  for(let y=Y0;y<=Y1-e.h;y+=G)for(let x=x0;x<=x1-CW;x+=G){const dd=Math.hypot(clamp(ax,x,x+CW)-ax,clamp(ay,y,y+e.h)-ay);let c=dd+dd*dd/200-.1*((x+CW/2-ax)*ux+(y+e.h/2-ay)*uy)-(e.pos&&e.pos[0]===x&&e.pos[1]===y?40:0);if(c>=best)continue;
   const q=[x,y,x+CW,y+e.h];let bad=0;for(const o of OB)if(ov(q,o,1)){if(o.q)c+=SOFT;else{bad=1;break}}if(bad||c>=best||done.some(o=>ov(q,o,6)))continue;
   const s=seg(t,q);if(done.some(o=>lh(s,o))||segs.some(g=>lh(g,q)||xs(s,g)))continue; // a leader never runs under a preview and never crosses another leader
   c+=OB.some((o,i)=>i!==t.oi&&lh(s,o))?80:0;if(c<best){best=c;bq=q}}
  if(bq){bq.t=t;bq.c=best;out.push([e,bq]);done.push(bq);segs.push(seg(t,bq));score+=best}else{out.push([e,null]);score+=5000}});
 return [score,out]}

// ---------------------------------------------------------------- state
let day=null,clockDay=null,hour=18,playing=false,sel=null,EV=[],PICKS=[],OUT=0,sun={sr:7.2,ss:16.8},night=false;
let NT=0,RAIN=null,rainState="wait",raf=0,lastT=0,visible=true,ready=false,dx0=null,moved=0,sizeKey="",hookDone=false,evSig="",force=false,pending=false,toneKey="",onSig=null,sraf=0;
// set an element's HTML only when it differs from what this script last put there (so an unchanged render touches nothing)
const setH=(el,h)=>{if(el._h===h)return false;el._h=h;el.innerHTML=h;return true;};
const lab=h=>{const m=Math.round(h*60),H=Math.floor(m/60),mi=m%60;return ((H+11)%12+1)+":"+String(mi).padStart(2,"0")+(H>=12&&H<24?" pm":" am")};
const labShort=h=>lab(h).replace(":00","");

// ---------------------------------------------------------------- events of the day, from the page's own data and filters
const TOWN_OF=new Map();
function townKey(it){if(TOWN_OF.has(it.id))return TOWN_OF.get(it.id);let best=null;
  if(it.ll){let bd=5;for(const k in T){const d=miles(it.ll,[T[k].la,T[k].ln]);if(d<bd){bd=d;best=k;}}}
  if(!best){const nm=String(townOf(it)||"").split(",")[0].trim().toLowerCase();for(const k in T)if(T[k].nm.toLowerCase()===nm){best=k;break;}}
  TOWN_OF.set(it.id,best);return best;}
const qNow=()=>typeof calQ==="string"?calQ.trim():"";
const dayList=k=>{const tk=iso(TODAY),qw=qNow().toLowerCase().split(/\s+/).filter(Boolean); // with a search typed, only the events that match it
  return ITEMS.filter(it=>catOk(it)&&it.days.includes(k)&&whenOk(it,k)&&!(hideOver&&k===tk&&endedToday(it))&&(!qw.length||(h=>qw.every(w=>h.includes(w)))(qHay(it))));};
// on at hour h? Times the page cannot parse count as on all day; a start with no end counts for two hours.
const isOn=(e,h)=>{const w=e.w;if(!w)return true;if(w.e==null)return h>=w.s&&h<w.s+2;return h>=w.s&&(h<w.e||(w.e>=24&&h>=24));};
// Returns true when the day's events (which ones, their times, scores and top picks) differ from the last render. When nothing differs the
// old list is kept as it is, with its previews and their places, so a repeated render changes nothing on the map.
// Restaurants mode: the previews take turns, one at a time (the user, Dec 9). The order deals closing, new and opening-soon in turn, each
// group best first (closing soonest first). The map opens full, then every few seconds the one that has been up longest
// folds away and the next in the order pops in. A pill in the corner counts down to the next one; it pauses while the pointer is on a restaurant.
let RORD=[],SH=[],ROTP=0,NEXT_AT=0,PER=1,PLEFT=0,FILLED=false;const TICK=5000,FILLT=1500;
function rotOrder(){const g={closing:[],new:[],soon:[]};EV.forEach(e=>{(g[e.st]||g.soon).push(e);});for(const k in g)g[k].sort((a,b)=>b.sc-a.sc);
  RORD=[];const n=Math.max(g.closing.length,g.new.length,g.soon.length);for(let i=0;i<n;i++)for(const k of ["closing","new","soon"])if(g[k][i])RORD.push(g[k][i]);}
function rotReset(){EV.forEach(e=>{e.top=false;e.rk=0;});SH=[];ROTP=0;PER=TICK;NEXT_AT=performance.now()+TICK;PLEFT=0;FILLED=false;}
function rotStep(){const N=CAP();if(!RORD.length||!N)return;SH=SH.filter(e=>e.top);
  while(SH.length>=N){const o=SH.shift();o.top=false;}
  const towns=new Set(SH.map(townId));let added=false;
  for(let t=0;t<Math.min(RORD.length,40)&&!added;t++){const e=RORD[ROTP%RORD.length];ROTP++;if(e.top||towns.has(townId(e))||!e.t)continue;
    e.top=true;e.rk=10;SH.push(e);EPOCH++;onSig=null;popSync();if(e.up)added=true;else{e.top=false;SH.pop();}}
  if(!added)popSync();}
setInterval(()=>{const pill=$("mhNext");if(!RM()||!ready||!host.offsetWidth){return;}const now=performance.now(),paused=!visible||document.hidden||!!host.querySelector(".m-pv:hover,#mhPanel .m-row:hover"); // only a pointer on a restaurant holds it (the user, Dec 9)
  if(!FILLED){FILLED=true;for(let i=0;i<CAP()+6&&SH.filter(e=>e.up).length<CAP();i++)rotStep();PER=TICK;NEXT_AT=now+TICK;} // the map opens already full
  if(paused){if(!PLEFT)PLEFT=Math.max(1,NEXT_AT-now);NEXT_AT=now+PLEFT;}else PLEFT=0;
  if(!paused&&now>=NEXT_AT){rotStep();PER=TICK;NEXT_AT=now+PER;}
  if(pill){const left=Math.max(0,NEXT_AT-now),f=1-left/PER,sec=Math.max(1,Math.ceil(left/1000));pill.classList.toggle("paused",paused);
   const tx=paused?"Paused":`Next restaurant in ${sec}s`;if(pill._t!==tx){pill._t=tx;pill.querySelector("span").textContent=tx;}
   pill.querySelector(".m-nr").style.strokeDashoffset=(56.5*(1-Math.min(1,Math.max(0,f)))).toFixed(1);}},150);
function collect(){const tk=iso(TODAY);
  if(RM()){day=tk;const L=typeof window.restMapList==="function"?window.restMapList():[];
   const ev=L.map(x=>({it:x.it,id:x.it.id,k:townKey(x.it),time:x.lab,w:null,on:true,sc:x.sc,up:false,top:!!x.top,st:x.st,rest:1}));
   ev.sort((a,b)=>b.sc-a.sc||a.it.t.localeCompare(b.it.t));
   const sig="R|"+ev.map(e=>e.id+"~"+e.k+"~"+e.st+"~"+e.time+"~"+(e.it.img||"")).join("|"),changed=sig!==evSig;
   if(changed){evSig=sig;EV=ev;rotOrder();rotReset();PICKS=[];for(const k in T)T[k].ev=[];OUT=0;EV.forEach(e=>{if(e.k)T[e.k].ev.push(e);else OUT++;});}
   if(clockDay!=="R"){clockDay="R";MEM.clear();setPlay(false);setAll(false);}
   return changed;}
  const wk=weekKeys();
  day=selKey&&wk.includes(selKey)?selKey:wk.includes(tk)?tk:wk[0];
  const ev=dayList(day).map(it=>{const time=timeStr(it,day);return {it,id:it.id,k:townKey(it),time,w:timeRange(time),on:false,sc:tnScore(it,day),up:false,top:false};});
  ev.sort((a,b)=>((a.w?a.w.s:99)-(b.w?b.w.s:99))||a.it.t.localeCompare(b.it.t));
  // the same three the page marks "Top pick" for this day
  const picks=ev.slice().sort((a,b)=>b.sc-a.sc).slice(0,3);picks.forEach(e=>{e.top=true;});
  const sig=day+"|"+ev.map(e=>e.id+"~"+e.time+"~"+e.k+"~"+(+e.sc).toFixed(3)+(e.top?"*":"")+"~"+e.it.t+"~"+(e.it.img||"")+"~"+priceOf(e.it)).join("|"),changed=sig!==evSig;
  if(changed){evSig=sig;EV=ev;PICKS=picks;for(const k in T)T[k].ev=[];OUT=0;EV.forEach(e=>{if(e.k)T[e.k].ev.push(e);else OUT++;});}
  if(day!==clockDay){clockDay=day;MEM.clear();setPlay(false);const n=new Date();hour=day===tk?clamp(Math.round((n.getHours()+n.getMinutes()/60)*4)/4,8,24):18;sun=sunFor(day);}
  return changed;}

// ---------------------------------------------------------------- sunrise and sunset
function sunCalc(k){const d=P(k),N=Math.round((d-new Date(d.getFullYear(),0,0))/864e5),rad=Math.PI/180,lat=38.9,lng=-77.04;
  const dec=-23.44*Math.cos(rad*360/365*(N+10)),Bq=rad*360/365*(N-81),eot=9.87*Math.sin(2*Bq)-7.53*Math.cos(Bq)-1.5*Math.sin(Bq);
  const w=Math.acos(clamp((Math.sin(-.833*rad)-Math.sin(lat*rad)*Math.sin(dec*rad))/(Math.cos(lat*rad)*Math.cos(dec*rad)),-1,1))/rad/15;
  const y=d.getFullYear(),nth=(m,n)=>{const f=new Date(y,m,1).getDay();return new Date(y,m,1+((7-f)%7)+7*(n-1));},dst=d>=nth(2,2)&&d<nth(10,1)?1:0;
  const noon=12+(4*(-75-lng)-eot)/60+dst;return {sr:noon-w,ss:noon+w};}
function sunFor(k){const s=RAIN&&RAIN.sun&&RAIN.sun[k];return s?{sr:s[0],ss:s[1],real:true}:sunCalc(k);}

// ---------------------------------------------------------------- rain: Open-Meteo hourly forecast on a 5 x 4 grid over the map
const GLAT=[38.65,38.92,39.18,39.45],GLNG=[-77.6,-77.31,-77.03,-76.74,-76.45],CELL=12;
// Two layers, both safe by construction. #mhCloud is a tiny canvas (one pixel a grid cell) stretched over the map by CSS: the soft
// cloud shadow over the wet areas, written whole with putImageData (nothing can build up) and hidden when nowhere is wet.
// #mhRain holds only the streaks: it is cleared in device pixels with the transform reset on every draw, and not drawn at all when dry.
let rctx=null,rcv=null,cldEl=null,cldX=null,cldD=null,RDPR=1,RW=0,RH=0,GW=0,GH=0,GFX=null,GFY=null,FLD=null,STK=null,rainOn=false,rainDirty=true,rainClean=false,rainKey="";
const rval=(p,i)=>{const pp=RAIN.pp[p][i]||0,pr=RAIN.pr[p][i]||0;return (pr>.1?Math.max(pp,55):pp)/100;};
const rwet=(p,i)=>(RAIN.pp[p][i]||0)>=50||(RAIN.pr[p][i]||0)>.1;
const dayOff=k=>RAIN?Math.round((P(k)-P(RAIN.d0))/864e5):-1;
const hasRainDay=()=>{if(RM())return false;const o=dayOff(day);return rainState==="ok"&&o>=0&&(o+1)*24<=RAIN.n;};
const sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
function loadRain(){let c=null;try{c=JSON.parse(localStorage.getItem("dmvMapRain")||"null");}catch(e){}
  const done=()=>{sun=sunFor(day);marks();rainDirty=true;scene();kick();};
  if(c&&c.v===1&&Date.now()-c.t<3600e3&&c.pp&&c.pp.length===20){RAIN=c;rainState="ok";done();return;}
  const la=[],lo=[];GLAT.forEach(a=>GLNG.forEach(b=>{la.push(a);lo.push(b);}));
  (typeof wxFile==="function"?wxFile():Promise.resolve(null)).then(f=>f&&Array.isArray(f.rain)&&f.rain.length===20?f.rain: // saved file first (weather.yml)
   fetch("https://api.open-meteo.com/v1/forecast?latitude="+la.join(",")+"&longitude="+lo.join(",")+"&hourly=precipitation_probability,precipitation&daily=sunrise,sunset&timezone=America%2FNew_York&forecast_days=7")
   .then(r=>{if(!r.ok)throw 0;return r.json();})).then(j=>{if(!Array.isArray(j))j=[j];if(j.length!==20||!j[0].hourly||!j[0].hourly.time.length)throw 0;
    const hr=s=>+s.slice(11,13)+(+s.slice(14,16))/60,mid=j[7],sunT={};mid.daily.time.forEach((k,i)=>{sunT[k]=[hr(mid.daily.sunrise[i]),hr(mid.daily.sunset[i])];});
    RAIN={v:1,t:Date.now(),d0:j[0].hourly.time[0].slice(0,10),n:j[0].hourly.time.length,pp:j.map(x=>x.hourly.precipitation_probability),pr:j.map(x=>x.hourly.precipitation.map(v=>v==null?0:Math.round(v*10)/10)),sun:sunT};
    rainState="ok";try{localStorage.setItem("dmvMapRain",JSON.stringify(RAIN));}catch(e){}done();})
   .catch(()=>{if(c&&c.v===1&&Date.now()-c.t<12*3600e3&&c.pp&&c.pp.length===20){RAIN=c;rainState="ok";}else{RAIN=null;rainState="fail";}done();});}
function rainSetup(){const cv=rcv=$("mhRain");RDPR=Math.min(window.devicePixelRatio||1,1.5);RW=WW;RH=VH;cv.width=Math.max(1,Math.round(RW*RDPR));cv.height=Math.max(1,Math.round(RH*RDPR));cv.style.width=RW+"px";cv.style.height=RH+"px";
  rctx=cv.getContext("2d");GW=Math.ceil(RW/CELL)+1;GH=Math.ceil(RH/CELL)+1;GFX=new Float32Array(GW);GFY=new Float32Array(GH);
  for(let i=0;i<GW;i++)GFX[i]=clamp((ipw(KX,(i*CELL-B[0])/(B[2]-B[0]))-GLNG[0])/(GLNG[4]-GLNG[0]))*4;
  for(let j=0;j<GH;j++)GFY[j]=clamp((ipw(KY,(j*CELL-B[1])/(B[3]-B[1]))-GLAT[0])/(GLAT[3]-GLAT[0]))*3;
  FLD=new Float32Array(GW*GH);cldEl=$("mhCloud");cldEl.width=GW;cldEl.height=GH;cldEl.style.cssText=`left:${-CELL/2}px;top:${-CELL/2}px;width:${GW*CELL}px;height:${GH*CELL}px`;cldEl.hidden=true;cldX=cldEl.getContext("2d");cldD=cldX.createImageData(GW,GH);
  let s=5;const rn=()=>(s=s*16807%2147483647)/2147483647,n=Math.round(RW*RH/700);STK=new Float32Array(n*4);
  for(let i=0;i<n;i++){STK[i*4]=rn()*(RW+20);STK[i*4+1]=rn()*RH;STK[i*4+2]=330+rn()*220;STK[i*4+3]=rn();}rainDirty=true;rainClean=false;rainOn=false;}
const rainClear=()=>{rctx.setTransform(1,0,0,1,0,0);rctx.clearRect(0,0,rcv.width,rcv.height);rctx.setTransform(RDPR,0,0,RDPR,0,0);};
// the rain field at the clock's hour: forecast values blended between the two nearest hours and between neighbouring grid points
function rainField(){rainDirty=false;if(!FLD)return;if(!hasRainDay()||!(hour>=0)){rainOn=false;cldEl.hidden=true;return;}
  const h=Math.min(hour,23.999),h0=Math.floor(h),f=h-h0,i0=dayOff(day)*24+h0,i1=Math.min(i0+1,RAIN.n-1),v=new Float32Array(20);let mx=0;
  for(let p=0;p<20;p++){v[p]=rval(p,i0)*(1-f)+rval(p,i1)*f;if(v[p]>mx)mx=v[p];}
  rainOn=mx>=.4;if(!rainOn){cldEl.hidden=true;return;}const px=cldD.data; // nowhere wet: no cloud, no streaks
  for(let j=0;j<GH;j++){const gy=GFY[j],r0=Math.min(2,Math.floor(gy)),fy=gy-r0;
   for(let i=0;i<GW;i++){const gx=GFX[i],c0=Math.min(3,Math.floor(gx)),fx=gx-c0,a=r0*5+c0;
    const val=(v[a]*(1-fx)+v[a+1]*fx)*(1-fy)+(v[a+5]*(1-fx)+v[a+6]*fx)*fy,q=j*GW+i;FLD[q]=val;
    px[q*4]=176;px[q*4+1]=204;px[q*4+2]=255;px[q*4+3]=Math.round(sstep(.4,.62,val)*72);}}
  cldX.putImageData(cldD,0,0);cldEl.hidden=false;}
// Rain as light catches it: fine pale streaks with a faint cool edge, roads and water that glint and ripple where it is wet, and at
// night the street lamps reflected in the wet road. Everything is stroked inside the wet cells only; the canvas is wiped every frame.
let RT=0;
const BK=4,bks=()=>Array.from({length:BK},()=>new Path2D());
function rainDraw(dt){if(!rctx)return;if(rainDirty)rainField();
  if(!rainOn){if(!rainClean){rainClear();rainClean=true;}return;} // dry: wipe once, then leave the canvas alone
  rainClear();rainClean=false;dt=dt>0?Math.min(dt,.05):0;RT+=dt;
  const wet=(x,y)=>{const ci=Math.min(GW-1,Math.max(0,Math.round(x/CELL))),cj=Math.min(GH-1,Math.max(0,Math.round(y/CELL))),v=FLD[cj*GW+ci];return v>=.4?sstep(.4,.62,v):0;};
  // glints on wet roads and water: short bright dashes that twinkle; small rings spreading on the water
  const gl=bks(),rp=bks(),lr=new Path2D();let nl=0;
  for(const [x,y,ph] of RPTS){const w=wet(x,y);if(!w)continue;const a=w*Math.pow(.5+.5*Math.sin(RT*1.6+ph*40),5);if(a<.12)continue;const b=Math.min(BK-1,a*BK|0);gl[b].moveTo(x-1.6,y);gl[b].lineTo(x+1.6,y);}
  for(const [x,y,ph] of WPTS){const w=wet(x,y);if(!w)continue;
   if(ph<.45){const fr=(RT*.5+ph*9)%1,r=1.2+5.5*fr,a=w*(1-fr);if(a<.1)continue;const b=Math.min(BK-1,a*BK|0);rp[b].moveTo(x+r,y);rp[b].ellipse(x,y,r,r*.42,0,0,6.2832);}
   else{const a=w*Math.pow(.5+.5*Math.sin(RT*1.3+ph*50),4);if(a<.12)continue;const b=Math.min(BK-1,a*BK|0);gl[b].moveTo(x-2.2,y);gl[b].lineTo(x+2.2,y);}}
  if(NT>.05)for(const [x,y] of LAMPS){if(wet(x,y)<.3)continue;lr.moveTo(x,y+2.5);lr.lineTo(x,y+10);nl++;}
  rctx.lineCap="round";
  if(nl){rctx.strokeStyle="#ffcf6e";rctx.lineWidth=2.2;rctx.globalAlpha=NT*(.5+.12*Math.sin(RT*2.2));rctx.stroke(lr);}
  rctx.lineWidth=1.1;rctx.strokeStyle="#ffffff";for(let b=0;b<BK;b++){rctx.globalAlpha=.3+.7*(b+1)/BK;rctx.stroke(gl[b]);}
  rctx.lineWidth=.9;rctx.strokeStyle="#f2f7ff";for(let b=0;b<BK;b++){rctx.globalAlpha=.25+.55*(b+1)/BK;rctx.stroke(rp[b]);}
  // the streaks
  const lo=new Path2D(),hi=new Path2D(),n=STK.length/4;
  for(let i=0;i<n;i++){let y=STK[i*4+1]+STK[i*4+2]*dt;if(!(y<=RH+10))y=y>RH+10&&y<RH*2?y-(RH+24):-14;STK[i*4+1]=y;const x=STK[i*4];
   const ci=Math.min(GW-1,Math.max(0,Math.round(x/CELL))),cj=Math.min(GH-1,Math.max(0,Math.round(y/CELL))),val=FLD[cj*GW+ci];
   if(!(val>=.4)||STK[i*4+3]>(val-.3)/.6)continue;const p=val>=.58?hi:lo;p.moveTo(x,y);p.lineTo(x-3.2,y+11);}
  rctx.lineWidth=1.6;rctx.strokeStyle="#3f63a8";rctx.globalAlpha=.16;rctx.stroke(lo);rctx.globalAlpha=.24;rctx.stroke(hi);
  rctx.lineWidth=.9;rctx.strokeStyle="#ffffff";rctx.globalAlpha=.62;rctx.stroke(lo);rctx.globalAlpha=.92;rctx.stroke(hi);rctx.globalAlpha=1;}

// ---------------------------------------------------------------- measure the block, project the towns, draw the base map
// the map fills the first screen: index.html sets its height to the viewport less --maptop, the distance from the top of the page to the map
function mapTop(){if(!host.offsetWidth)return;const tb=document.querySelector(".topbar"),y=Math.round(host.getBoundingClientRect().top+(window.scrollY||0));document.body.style.setProperty("--maptop",Math.max(tb?tb.offsetHeight:0,y)+"px");}
function measure(){const de=document.documentElement,tb=document.querySelector(".topbar");
  document.body.style.setProperty("--mapw",de.clientWidth+"px");if(tb)document.body.style.setProperty("--tbh",tb.offsetHeight+"px");mapTop();
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return false;VW=w;VH=h; // a hidden map (another tab, the classic look) keeps its last real size
  panMode=VW<860;host.classList.toggle("pan",panMode);host.classList.toggle("ph",panMode);host.classList.toggle("mid",!panMode&&VW<1180);host.classList.toggle("tight",!panMode&&VW<1180);
  WW=panMode?1440:VW;world.style.width=WW+"px";Y0=8;Y1=bar.offsetTop-8;host.style.setProperty("--barh",bar.offsetHeight+"px");
  CS=panMode?.86:clamp(Math.min(VW/1340,(Y1-Y0)/540),.62,1);host.style.setProperty("--cs",CS.toFixed(3));CW=panMode?150:VW<1180?198:176;host.style.setProperty("--cw",CW+"px");
  B=[panMode?74:60,Y0+40*CS+12,WW-(panMode?74:66),Y1-24];C=[X(-77.045),Y(38.915)];CX=X(-77.085);
  for(const k in T){const t=T[k];t.x=X(t.ln);t.y=Y(t.la);}
  core();CX=T.dt.x-20*KD;draw();rainSetup();MEM.clear();toneKey="";rainKey=""; // a phone opens on downtown
  $("mhHint").hidden=!panMode||hintGone;
  panY=0;Z=1;host.style.touchAction="";if(sel&&!panel.hidden)showTown(sel,false);else setPan(panMode?VW/2-CX:0,false);
  return true;}
let hintGone=false;
let panY=0,Z=1; // Z: how far a phone has pinched the map (1 = as laid out; down to the whole width on screen, up to 2.5x)
const zMin=()=>Math.min(1,VW/WW);
function setPan(v,ease,free){const w=WW*Z;pan=free?v:w<=VW?(VW-w)/2:clamp(v,VW-w,0);
  if(panMode&&Z!==1){const h=Y1;panY=Z<1?(h-h*Z)/2:clamp(panY,h-h*Z,0);}
  world.classList.toggle("ease",!!ease&&mOK());world.style.transform=pan||panY||Z!==1?`translate(${pan.toFixed(1)}px,${panY.toFixed(1)}px)${Z!==1?` scale(${Z.toFixed(4)})`:""}`:"";}
function showTown(k,ease){const t=T[k],ph=host.classList.contains("ph");panY=0;if(Z!==1){Z=1;host.style.touchAction="";}
  if(ph){const vis=panel.offsetTop;if(t.y>vis-34)panY=vis-44-t.y;setPan(VW/2-t.x,ease);}
  else{const r=t.oi>=0?OB[t.oi]:null,right=Math.max(t.x+50,r?r[2]:0)+16,edge=panel.offsetLeft,base=panMode?clamp(VW/2-t.x,VW-WW,0):0;setPan(right+base>edge?edge-right:base,ease,true);}}

// ---------------------------------------------------------------- towns: landmark, name and (when it has events) a count badge that is a button
// Where a town's landmark stands (its bottom centre, measured from the town's anchor). A station town: beside its ring, on the side with the
// least Metro line under it. A town with no station: where it always stood, unless a Metro line runs through it; then it steps sideways
// until it is clear, so it never reads as a stop.
function markSpot(t,w,h,dx){const W=w*CS,H=h*CS,st=ON[t.k],g=(RR[t.k]||0)+3;
  const cs=st?[[0,-g],[-(W/2+g*.7),-g-1],[W/2+g*.7,-g-1],[-(W/2+g),H/2],[W/2+g,H/2],[-(W/2+g*.7),H+g*.7],[W/2+g*.7,H+g*.7],[0,H+g+2]]:[0,1,-1,2,-2,3,-3,4,-4,5,-5].map(i=>[dx+i*9,0]);let best=null,bs=1e12;
  cs.forEach(([ox,oy],i)=>{const q=[t.x+ox-W/2-2,t.y+oy-H-2,t.x+ox+W/2+2,t.y+oy+2];let s=i*(st?40:30);
   for(const p of LR)s+=hitA(q,p,st?0:3)*3;for(const p of SL)if(!(p.st&&p.k===t.k))s+=hitA(q,p,1)*3;for(const p of MKS)s+=hitA(q,p,2)*2;
   if(q[0]<2||q[2]>WW-2||q[1]<2||q[3]>Y1)s+=1e6;if(s<bs){bs=s;best=[ox,oy,q];}});
  MKS.push(best[2]);return best;}
function buildTowns(){const box=$("mhTowns"),glows=$("mhGlows");box.textContent="";glows.textContent="";MKS=[];
  const order=Object.keys(T).sort((a,b)=>(ON[b]?1:0)-(ON[a]?1:0)),spot={};order.forEach(k=>{spot[k]=markSpot(T[k],L[k][0],L[k][1],L[k][3]||0);}); // station towns choose first
  for(const k in T){const t=T[k],n=t.ev.length,[w,h,g]=L[k],[dx,oy]=spot[k],d=document.createElement("div"),md=n?(RM()?[["new","#2f8f4e"],["soon","#ffb648"],["closing","#C8322B"]].filter(([s])=>t.ev.some(e=>e.st===s)).map(([s,c])=>c):(ON[k]||[])).map(c=>`<i class="m-md" style="background:${c}"></i>`).join(""):""; // line-colour dots only inside a busy town's pill
   d.className="m-town"+(n?" ev":"")+(ON[k]?" ms":"")+(sel===k?" cur":"");d.dataset.t=k;
   d.style.cssText=`--lh:${h}px;--rr:${(RR[k]||0).toFixed(1)}px;--o:calc(${Math.max(5,w/2+(t.sd=="l"?-dx:dx))}px*var(--cs) + 4px);translate:${t.x.toFixed(1)}px ${t.y.toFixed(1)}px`; // "translate", so the hover "scale" grows it from this anchor
   d.innerHTML=`<svg class="m-clu" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="left:${(dx-w/2).toFixed(1)}px;bottom:${(-oy).toFixed(1)}px" aria-hidden="true">${g}</svg><i class="m-ld" hidden></i><div class="m-lb ${t.sd}">${n?`<button type="button" class="m-tl" aria-expanded="${sel===k}" aria-controls="mhPanel" aria-label="${esc(t.nm)}, ${n} ${RM()?"restaurant":"event"}${n===1?"":"s"}">${esc(t.nm)}${md}<b>${n}</b></button>`:`<span class="m-ql">${esc(t.nm)}${md}</span>`}</div>`;
   box.appendChild(d);t.gl=null;if(n){const g=t.gl=document.createElement("i");g.className="m-glow";g.style.transform=`translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px) scale(var(--cs))`;glows.appendChild(g);}t.el=d;t.lb=d.querySelector(".m-lb");t.ld=d.querySelector(".m-ld");t.mk=d.querySelector(".m-clu");t.tl=d.querySelector(".m-tl");t.lit=false;}}
const ovl=(a,b,m)=>a[0]<b[2]+m&&a[2]>b[0]-m&&a[1]<b[3]+m&&a[3]>b[1]-m;
// keep names apart: a busy town's label may move to another side; a quiet town's label (and landmark) steps aside when it would touch a busy one
function fitLabels(){host.classList.add("fit");try{fitLabels0();}finally{host.classList.remove("fit");}} // measured at rest, never while a town is grown by hover
function fitLabels0(){const o=over.getBoundingClientRect(),rc=el=>{const r=el.getBoundingClientRect();return [r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top];};
  // "busy" here = towns whose name is always fitted and shown: those with events, then quiet towns that are Metro stations (their name belongs beside their ring)
  const busy=Object.values(T).filter(t=>t.ev.length).sort((a,b)=>b.ev.length-a.ev.length).concat(Object.values(T).filter(t=>!t.ev.length&&ON[t.k])),quiet=Object.values(T).filter(t=>!t.ev.length&&!ON[t.k]),placed=[];
  placed.push(Object.assign([14,Y1-37,146,Y1-8],{mk:1})); // Metro legend
  busy.forEach(t=>{const r=rc(t.mk);r.k=t.k;r.mk=1;t.mr=r;placed.push(r);});
  {const dc=$("mhDC");if(dc){dc.removeAttribute("transform");const b=dc.getBBox(),bx=[b.x,b.y,b.x+b.width,b.y+b.height];let best=[0,0],bs=1e12; // the D.C. name steps off the Metro lines downtown
   for(const dx of [0,20,-20,40,-40,60,-60,80])for(const dy of [0,16,-16,32,-32,48]){const r=[bx[0]+dx,bx[1]+dy,bx[2]+dx,bx[3]+dy];let a=Math.abs(dx)+Math.abs(dy);if(a>=bs)continue;for(const q of LR)a+=hitA(r,q,1)*40;for(const q of SL)a+=hitA(r,q,2)*40;if(a<bs){bs=a;best=[dx,dy];}}
   if(best[0]||best[1])dc.setAttribute("transform",`translate(${best[0]} ${best[1]})`);}}
  {const mk=busy.map(t=>t.mr);for(const q in STN)if(mk.some(m=>hitA(STN[q].bx,m,1))){snPick(q,mk);snSet(q);}} // a station name that a landmark landed on moves
  const tight=host.classList.contains("tight");SL.forEach(r=>{if(!r.tx||!tight)placed.push(r);}); // Metro station dots and their names
  // Candidate spots: each side of the town, nudged along it and (for a station) pushed out from its ring; a name never covers another name,
  // a station ring, a landmark or a Metro line if any spot can avoid it, and the nearest clear spot wins. The label's size is measured
  // once a side and the nudges are worked out from that, so the search costs four layouts a town.
  const NUDGE0=[],NUDGE1=[];for(const x of [0,12,-12,24,-24,36,-36,50,-50])for(const y of [0,10,-10,20,-20,30,-30,42,-42])NUDGE0.push([x,y]);
  for(const out of [0,8,16,26,38,52])for(const side of [0,4,-4,7,-7,10,-10,14,-14,18,-18,22,-22,32,-32,44,-44,58,-58,72,-72])NUDGE1.push([out,side]); // [away from the ring, along the side]
  const hit=hitA;
  busy.forEach(t=>{t.el.hidden=false;t.lb.hidden=false;t.ld.hidden=true;const st=!!ON[t.k],sides=[t.sd,...["b","u","r","l"].filter(s=>s!==t.sd)];let best=null,bs=1e12;
   const lr=LR.filter(p=>Math.abs(p[0]-t.x)<300&&Math.abs(p[1]-t.y)<160); // only the stretches of line near this town
   for(let si=0;si<4;si++){const s=sides[si];t.lb.className="m-lb "+s;t.lb.style.translate="";const r0=rc(t.lb),hz=s=="l"||s=="r",sg=s=="l"||s=="u"?-1:1;
    for(const [n0,n1] of st?NUDGE1:NUDGE0){const nx=st?(hz?sg*n0:n1):n0,ny=st?(hz?n1:sg*n0):n1,r=[r0[0]+nx,r0[1]+ny,r0[2]+nx,r0[3]+ny];let c=Math.abs(nx)+Math.abs(ny)+si*6;if(c>=bs)continue;
     let a=(r[0]<4||r[2]>WW-4||r[1]<4||r[3]>Y1+6)?1e6:0;
     for(const p of placed){if(p.st&&p.k===t.k&&!p.tx){if(hit(r,p,-1))a+=1e4;continue;}a+=hit(r,p,p.mk?(p.k===t.k?-1:1):3)*40;}
     for(const p of lr)a+=hit(r,p,-.5)*40;
     if(st&&a<1e4){const px=clamp(t.x,r[0],r[2]),py=clamp(t.y,r[1],r[3]),D=Math.hypot(px-t.x,py-t.y);if(D>(RR[t.k]||0)+8){const sg=[t.x,t.y,px,py]; // a leader may not cross a landmark or another name
       for(const p of placed)if((p.mk||!p.st)&&lh(sg,[p[0]+1,p[1]+1,p[2]-1,p[3]-1])){a+=1e4;break;}c+=D*.6;}}
     if(a>0)a+=1e4;a+=c;if(a<bs){bs=a;best=[s,nx,ny];}}}
   t.lb.className="m-lb "+best[0];t.lb.style.translate=best[1]||best[2]?best[1]+"px "+best[2]+"px":"";const ok=rc(t.lb);ok.k=t.k;t.lr=ok;placed.push(ok);
   if(st){const el=t.lb.firstElementChild,b=el?rc(el):ok,x0=b[0]-t.x,y0=b[1]-t.y,x1=b[2]-t.x,y1=b[3]-t.y,px=clamp(0,x0,x1),py=clamp(0,y0,y1),D=Math.hypot(px,py),rr=RR[t.k]||0; // pushed away from its ring: a short leader joins them
    if(D>rr+8){const ux=px/D,uy=py/D;t.ld.hidden=false;t.ld.style.cssText=`width:${(D-rr-2).toFixed(1)}px;transform:translate(${(ux*(rr+1)).toFixed(1)}px,${(uy*(rr+1)).toFixed(1)}px) rotate(${(Math.atan2(uy,ux)*57.2958).toFixed(1)}deg)`;}}});
  quiet.forEach(t=>{t.el.hidden=false;t.lb.hidden=false;t.mk.style.visibility="";const m=rc(t.mk),r=rc(t.lb);t.mr=m;t.lr=r;
   const hitM=placed.some(p=>!p.mk&&!p.st&&ovl(m,p,1));if(hitM){t.el.hidden=true;t.lr=t.mr=null;return;}
   const near=LR.filter(q=>Math.abs(q[0]-t.x)<240&&Math.abs(q[1]-t.y)<140),bad=r=>ovl(r,m,-1)||placed.some(p=>(!p.st||p.k!==t.k)&&ovl(r,p,p.mk?0:2))||near.some(q=>ovl(r,q,-.5));
   let ok=bad(r)?null:r;if(!ok){for(const s of ["b","u","r","l"]){if(s===t.sd)continue;t.lb.className="m-lb "+s;const q=rc(t.lb);if(!bad(q)){ok=q;break;}}if(!ok)t.lb.className="m-lb "+t.sd;} // a quiet name tries the other sides before it gives way
   if(!ok){t.lb.hidden=true;t.lr=null;}else{ok.k=t.k;t.lr=ok;placed.push(ok);}});
  {const mk=Object.values(T).filter(t=>t.mr).map(t=>t.mr);for(const q in STN)if(mk.some(m=>hitA(STN[q].bx,m,1))){snPick(q,mk);snSet(q);}} // and one a quiet town's landmark sits on
  OB=[];for(const k in T){const t=T[k];t.oi=-1;if(!t.mr)continue;const a=t.lr||t.mr,b=t.mr;t.oi=OB.length;OB.push(Object.assign([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],{q:!t.ev.length}));}
  for(const k in ON)if(RR[k]&&T[k]&&!ST[k]){const t=T[k],r=RR[k]+2;OB.push(Object.assign([t.x-r,t.y-r,t.x+r,t.y+r],{q:1}));}
  OB.push([12,Y1-40,148,Y1+9]);if(!tight)SL.forEach(r=>{if(r.tx)OB.push(Object.assign(r.slice(),{q:1}));});} // the legend is off limits to previews; station names they would rather not cover

// ---------------------------------------------------------------- previews: events that are on at the clock's time stand up at their towns and fold away when they end
// Chosen by the page's pick score, one a town, a few at once (9 on a wide screen, 6 mid, 3 on a phone). A preview that is up stays until its event
// ends or a clearly better one needs its place, so nudging the clock does not make them flicker. The day's top three carry a "Top pick" tag.
const tagOf=it=>it.days.length===1?"One day only":it.days[it.days.length-1]===day?"Last day":"";
const priceOf=it=>(it.est?"Est. ":"")+priceStr(it,day);
const BARE=QS.get("mapbare")==="1",HYS=.5,NS="http://www.w3.org/2000/svg"; // ?mapbare=1 hides the previews (to check the map under them)
const CAP=()=>BARE||ALL?0:VW>=1280?9:VW>=860?6:3,townId=e=>e.k||e.id;
let ALL=false; // "See all day": every event of the day counts as on, the previews fold away and each town just shows its number
let UP=[],GONE=[],EPOCH=0,firstPop=true,lastH=NaN;const MEM=new Map();
const ST_TAG={closing:"m-tp st-c",new:"m-tp st-n",soon:"m-tp st-s"};
function restCardEl(e){const it=e.it,town=e.k?T[e.k].nm:String(townOf(it)).split(",")[0],b=document.createElement("button"),src=it.img?imgSized(it.img,400):"";b.type="button";b.className="m-pv rest";b.dataset.e=it.id;
  b.setAttribute("aria-label",`${it.t}, ${town}, ${e.time}${it.cuisine?", "+it.cuisine:""}`);
  b.innerHTML=`<span class="m-ph${src?"":" no"}">${src?`<img src="${esc(src)}"${src!==it.img?` data-orig="${esc(it.img)}"`:""} alt="" decoding="async" referrerpolicy="no-referrer">`:""}</span><span class="m-tn">${esc(town)}</span><i class="${ST_TAG[e.st]||"m-tp"}">${esc(e.time)}</i><b>${esc(it.t)}</b><small>${esc(it.cuisine||"Restaurant")}</small>`;
  const im=b.querySelector("img");if(im)im.onerror=()=>{const og=im.dataset.orig;if(og&&im.src!==og){im.removeAttribute("data-orig");im.src=og;return;}im.parentNode.classList.add("no");im.remove();};
  return b;}
function card(e){if(e.rest)return restCardEl(e);const it=e.it,town=e.k?T[e.k].nm:String(townOf(it)).split(",")[0],b=document.createElement("button"),src=it.img?imgSized(it.img,400):"";b.type="button";b.className="m-pv"+(e.top?" top":"");b.dataset.e=it.id;
  b.setAttribute("aria-label",`${e.top?"Top pick: ":""}${it.t}, ${town}, ${e.time}, ${priceOf(it)}`);
  b.innerHTML=`<span class="m-ph${src?"":" no"}">${src?`<img src="${esc(src)}"${src!==it.img?` data-orig="${esc(it.img)}"`:""} alt="" decoding="async" referrerpolicy="no-referrer">`:""}</span><span class="m-tn">${esc(town)}</span>${e.top?'<i class="m-tp">Top pick</i>':""}<b>${esc(it.t)}</b><small>${esc(e.time)} · <em>${esc(shortPrice(priceOf(it)))}</em></small>`;
  const im=b.querySelector("img");if(im)im.onerror=()=>{const og=im.dataset.orig;if(og&&im.src!==og){im.removeAttribute("data-orig");im.src=og;return;}im.parentNode.classList.add("no");im.remove();};
  return b;}
// the towns were rebuilt: clear the previews, but remember which were up and where, so a re-render puts them back in place
function popReset(){const was=new Set(UP.map(e=>e.id));GONE.forEach(g=>clearTimeout(g.tm));UP=[];GONE=[];EPOCH++;firstPop=true;lastH=NaN;onSig=null;$("mhCards").textContent="";$("mhLead").textContent="";
  for(const k in T)T[k].gone=!!(T[k].el&&T[k].el.hidden);
  EV.forEach(e=>{e.up=false;e.b=null;e.keep=was.has(e.id);e.pos=MEM.get(e.id)||null;e.t=e.k?T[e.k]:e.top&&e.it.ll?{x:clamp(X(e.it.ll[1]),10,WW-10),y:clamp(Y(e.it.ll[0]),Y0+20,Y1-6),oi:-1,loose:true}:null;});}
// the part of the map a preview may use: all of it, less whatever the open town panel covers
function popArea(){let x0=6,x1=WW-6,y0=panMode&&!hintGone?44:Y0,y1=Y1;if(sel&&!panel.hidden){if(host.classList.contains("ph")){y0-=panY;y1=Math.min(Y1,panel.offsetTop-panY-8);}else{x0=Math.max(6,6-pan);x1=Math.min(WW-6,panel.offsetLeft-pan-10);}}return [x0,x1,y0,y1];}
function spot(e,done,a){const s0=Y0,s1=Y1;Y0=a[2];Y1=a[3];const r=run([e],done.slice(),a[0],a[1],330,8,45);Y0=s0;Y1=s1;return r[1].length?r[1][0][1]:null;}
function setSpot(e,q){e.q=q;e.pos=[q[0],q[1]];MEM.set(e.id,e.pos);const b=e.b,g=seg(e.t,q);b.style.setProperty("--x",q[0].toFixed(1)+"px");b.style.setProperty("--y",q[1].toFixed(1)+"px");
  b.style.transformOrigin=(g[2]-q[0]).toFixed(0)+"px "+(g[3]-q[1]).toFixed(0)+"px"; // it rises from the end of its leader
  if(!e.lg){e.lg=document.createElementNS(NS,"g");e.lg.append(document.createElementNS(NS,"line"),document.createElementNS(NS,"circle"));$("mhLead").appendChild(e.lg);}
  const ln=e.lg.firstChild,c=e.lg.lastChild;["x1","y1","x2","y2"].forEach((n,i)=>ln.setAttribute(n,g[i].toFixed(1)));c.setAttribute("cx",g[0].toFixed(1));c.setAttribute("cy",g[1].toFixed(1));c.setAttribute("r",4.5);}
function raise(e,q,inst){if(e.tm){clearTimeout(e.tm);e.tm=0;GONE=GONE.filter(g=>g.e!==e);}e.up=true;UP.push(e);setSpot(e,q);
  if(e.t.loose&&!e.dot){e.dot=document.createElement("i");e.dot.className="m-dot";e.dot.style.transform=`translate(${e.t.x.toFixed(1)}px,${(e.t.y+8).toFixed(1)}px)`;$("mhCards").prepend(e.dot);}
  const b=e.b;if(inst)b.style.transition="none";void b.offsetWidth;b.classList.add("in");e.lg.classList.add("in");if(inst){void b.offsetWidth;b.style.transition="";}}
function fold(e,inst){e.up=false;UP=UP.filter(x=>x!==e);e.b.classList.remove("in");if(e.lg)e.lg.classList.remove("in");
  const end=()=>{e.tm=0;GONE=GONE.filter(g=>g.e!==e);e.b.remove();if(e.lg){e.lg.remove();e.lg=null;}if(e.dot){e.dot.remove();e.dot=null;}EPOCH++;};
  if(inst){end();return;}const g={e,q:e.q,tm:setTimeout(()=>{end();popSync();},420)};e.tm=g.tm;GONE.push(g);}
// a quiet town under a preview steps aside whole, never half cut, and comes back when the preview folds
function quietSync(){for(const k in T){const t=T[k];if(t.ev.length||t.oi<0||!t.el||t.gone)continue;t.el.hidden=UP.some(e=>ovl(e.q,OB[t.oi],1));}}
function popSync(again){const box=$("mhCards");if(!ready&&!box)return;const N=CAP(),inst=firstPop||!mOK(),a=popArea(),inA=q=>q[0]>=a[0]-1&&q[2]<=a[1]+1&&q[1]>=a[2]-1&&q[3]<=a[3]+1;let folded=0;
  const cand=EV.filter(e=>e.t&&e.id!=="cheapmovietue"&&(e.w?e.on:e.top)); // no readable time: it does not pop, unless it is a top pick
  cand.forEach(e=>{e.pr=e.rest?e.rk:e.sc+(e.up||e.keep?HYS:0);});cand.sort((x,y)=>y.pr-x.pr);const live=new Set(cand);
  UP.slice().forEach(e=>{if(!live.has(e)){fold(e,inst);folded++;}}); // ended
  UP.slice().forEach(e=>{if(inA(e.q))return;const q=spot(e,UP.filter(x=>x!==e).map(x=>x.q).concat(GONE.map(g=>g.q)),a);if(q)setSpot(e,q);else{fold(e,inst);folded++;}}); // under the town panel: move, or fold
  const towns=new Set();let n=0;
  for(const e of cand){const tk=townId(e);
   if(n>=N||towns.has(tk)){if(e.up){fold(e,inst);folded++;}continue;} // pushed out by clearly better ones
   if(e.up){towns.add(tk);n++;continue;}
   if(e.fail===EPOCH)continue;
   const b=e.b||(e.b=card(e));if(b.parentNode!==box)box.appendChild(b);e.h=b.offsetHeight;
   const q=spot(e,UP.map(x=>x.q).concat(GONE.filter(g=>g.e!==e).map(g=>g.q)),a);
   if(!q){e.fail=EPOCH;if(!e.tm)b.remove();continue;}
   raise(e,q,inst);towns.add(tk);n++;}
  EV.forEach(e=>{e.keep=false;});quietSync();
  if(inst&&folded&&!again){popSync(true);return;}firstPop=false;}

// ---------------------------------------------------------------- town panel
const X_ICO='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const dayLabel=k=>{const d=P(k);return DOW[d.getDay()]+" "+MS[d.getMonth()]+" "+d.getDate();};
const venueOf=it=>{const w=String(it.w||"").trim();if(!w)return "";const a=w.split(",").map(x=>x.trim()).filter(Boolean);return /^\d/.test(a[0])&&a.length>1?a.slice(0,2).join(", "):a.length>2?a[0]+", "+a[a.length-1]:a.join(", ");};
const catOf=it=>{const c=(typeof CATS!=="undefined"?CATS:[]).find(x=>x[0]===it.c);return c?c:null;};
function rowMore(it){const v=venueOf(it),c=catOf(it),n=String(it.n||"").trim();
  const w=v||c?`<span class="m-rw">${c?`<i aria-hidden="true">${c[2]}</i>${esc(c[1])}`:""}${c&&v?" · ":""}${esc(v)}</span>`:"";
  return w+(n?`<span class="m-rn">${esc(n)}</span>`:"");}
// show as much detail as fits: full notes, then 2-line notes, then no notes, then no venue line
function fitPanel(){const ol=panel.querySelector("ol");if(!ol)return;panel.classList.remove("d1","d2","d3");
  for(const d of ["d1","d2","d3"]){if(ol.scrollHeight<=ol.clientHeight+1)return;if(d==="d3"&&ol.clientHeight>=360)return;panel.classList.add(d);}}
let fitRO=null;
const ST_ORD={closing:0,new:1,soon:2};
function renderPanel(){if(!sel){panel.hidden=true;return;}const t=T[sel],n=t.ev.length,ol=panel.querySelector("ol"),top=ol?ol.scrollTop:0;
  if(RM()){panel.setAttribute("aria-label",`Restaurants in ${t.nm}`);const ev=t.ev.slice().sort((a,b)=>(ST_ORD[a.st]-ST_ORD[b.st])||b.sc-a.sc);
   setH(panel,`<header><h3 id="mhPT" tabindex="-1">${esc(t.nm)} · ${n} restaurant${n===1?"":"s"}<small>Last chances first, then the newest. Pick one to see it in the list below.</small></h3><button type="button" class="m-x" aria-label="Close ${esc(t.nm)}">${X_ICO}</button></header><ol>${ev.map(e=>{const it=e.it;
    return `<li><button type="button" class="m-row" data-e="${esc(it.id)}">${thumb({...it,c:"food"})}<span class="m-rb"><b>${esc(it.t)}</b><span class="m-rm"><span class="m-st ${e.st}">${esc(e.time)}</span></span><span class="m-rw">${esc(it.cuisine||"Restaurant")}${it.p&&it.p.length<14?" · "+esc(it.p):""}</span></span></button></li>`;}).join("")}</ol>`);
   panel.hidden=false;fitPanel();panel.querySelector("ol").scrollTop=top;return;}
  panel.setAttribute("aria-label",`Events in ${t.nm} on ${dayLabel(day)}`);
  setH(panel,`<header><h3 id="mhPT" tabindex="-1">${esc(t.nm)} · ${esc(dayLabel(day))} · ${n} event${n===1?"":"s"}<small>In the order they start. Pick one to open it in the list below.</small></h3><button type="button" class="m-x" aria-label="Close ${esc(t.nm)}">${X_ICO}</button></header><ol>${t.ev.map(e=>{const it=e.it,tg=tagOf(it),on=savedOn(it,day),pr=priceOf(it);
   return `<li><button type="button" class="m-row" data-e="${esc(it.id)}">${thumb(it)}<span class="m-rb"><b>${esc(it.t)}</b><span class="m-rm"><span class="m-tm">${esc(e.time)}</span><span class="price${it.est?" est":isFree(it)?" free":""}" title="${esc(pr)}">${esc(shortPrice(pr))}</span>${tg?`<span class="lastb">${tg}</span>`:""}</span>${rowMore(it)}</span></button><button class="save" type="button" data-id="${esc(it.id)}" data-day="${day}"${it.days.length>1?' data-multi="1"':""} aria-pressed="${on}" aria-label="${on?"Remove from saved:":"Save"} ${esc(it.t)}">${on?HEART_F:HEART_O}</button></li>`;}).join("")}</ol>`);
  panel.hidden=false;fitPanel();panel.querySelector("ol").scrollTop=top;
  if(!fitRO){fitRO=1;addEventListener("resize",()=>{if(!panel.hidden)fitPanel();});}}
function openTown(k,focus){if(!T[k]||!T[k].ev.length)return;sel=k;host.classList.add("sel");for(const q in T){const t=T[q];if(!t.el)continue;t.el.classList.toggle("cur",q===k);if(t.tl)t.tl.setAttribute("aria-expanded",q===k);}
  renderPanel();showTown(k,true);EPOCH++;popSync();if(focus){const x=panel.querySelector(".m-x");if(x)x.focus({preventScroll:true});}}
function closeTown(refocus){const k=sel;if(!k)return;sel=null;host.classList.remove("sel");panel.hidden=true;if(panY||!panMode){panY=0;setPan(panMode?pan:0,true);}EPOCH++;popSync();const t=T[k];if(t.el)t.el.classList.remove("cur");if(t.tl){t.tl.setAttribute("aria-expanded","false");if(refocus)t.tl.focus({preventScroll:true});}}

// ---------------------------------------------------------------- clock bar
const PLAY='<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>',PAUSE='<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
const tpos=h=>`calc(9px + (100% - 18px)*${((h-8)/16).toFixed(4)})`;
function marks(){let s="";for(let h=8;h<=24;h++){const txt=h===8?"8 am":h===12?"noon":h===24?'<i class="wd">midnight</i><i class="nw">12 am</i>':h%2===0?String((h+11)%12+1):"";s+=`<i class="m-tk${h===8?" s":h===24?" e":""}" style="left:${tpos(h)}">${txt?`<span>${txt}</span>`:""}</i>`;}
  if(hasRainDay()){const o=dayOff(day)*24;let a=-1,first=true;for(let h=8;h<=24;h++){let wet=false;if(h<24){let n=0;for(let p=0;p<20;p++)if(rwet(p,o+h))n++;wet=n>=5;}
    if(wet&&a<0)a=h;if(!wet&&a>=0){s+=`<i class="m-hatch" style="left:${tpos(a)};width:calc((100% - 18px)*${((h-a)/16).toFixed(4)})"></i>`;if(first){s+=`<span class="m-hl" style="left:${tpos((a+h)/2)}">rain</span>`;first=false;}a=-1;}}}
  if(sun.ss>8&&sun.ss<24)s+=`<i class="m-sun" style="left:${tpos(sun.ss)}"><u>sunset ${labShort(sun.ss).replace(" pm","")}</u></i>`;
  setH($("mhMarks"),s);
  $("mhRainNote").textContent=[rainState==="wait"?"":hasRainDay()?"Rain: hourly forecast by area, Open-Meteo":"No rain forecast for this day",typeof updatedText==="function"?updatedText():""].filter(Boolean).join(" · ");}
function setAll(on){ALL=!!on;const b=$("mhAll");if(b){b.setAttribute("aria-pressed",String(ALL));b.textContent=ALL?(panMode?"Back to clock":"Back to the clock"):"See all day";}host.classList.toggle("all",ALL);if(ALL)setPlay(false);onSig=null;lastTxt="";scene();}
function setPlay(on){playing=!!on;const b=$("mhPlay");if(!b)return;b.setAttribute("aria-pressed",String(playing));b.setAttribute("aria-label",playing?"Pause the clock":"Play the day, 8 am to midnight");b.innerHTML=playing?PAUSE:PLAY;if(playing)kick();}
let lastTxt="";
// everything that follows the clock: sky colours, which towns glow, the previews, the count line and the rain
function scene(){if(!ready)return;const h=RM()?13:hour,ss=sun.ss,sr=sun.sr,u=Math.max(h-ss,sr-h),f=phase(u),tn=f.toFixed(3);
  if(tn!==toneKey){toneKey=tn;for(const k in PAL)host.style.setProperty(k,ramp(k,f));NT=clamp((u+.15)/.75);host.style.setProperty("--nt",NT.toFixed(3));host.style.setProperty("--dk",(Math.min(1,f)*.55).toFixed(3));
   if(HL)HL.style.opacity=(clamp((u+.25)/.9)*.55).toFixed(2);}
  const nt=u>=.02;if(nt!==night){night=nt;host.classList.toggle("night",nt);}
  let n=0;const fwd=h>lastH,began=[];lastH=h;EV.forEach(e=>{const was=e.on;e.on=ALL||isOn(e,h);if(e.on){n++;if(!was&&fwd&&e.w&&e.k)began.push(e);}});
  const rmNow=RM();for(const k in T){const t=T[k];if(!t.el)continue;const lit=!rmNow&&t.ev.some(e=>e.on);if(lit!==t.lit){t.lit=lit;t.el.classList.toggle("lit",lit);if(t.gl)t.gl.classList.toggle("lit",lit);}}
  {const s=EV.filter(e=>e.on).map(e=>e.id).join("|");if(firstPop||s!==onSig){onSig=s;popSync();}} // the placement pass runs only when the set of events that are on has changed
  if(mOK())began.forEach(e=>{const b=!e.up&&T[e.k].tl&&T[e.k].tl.querySelector("b");if(b){b.classList.remove("pl");void b.offsetWidth;b.classList.add("pl");}}); // another one started in a town whose preview is something else: its count pulses once
  const tk=iso(TODAY),d=P(day),q=qNow(),txt=lab(h)+"|"+n+"|"+EV.length+"|"+day+"|"+OUT+"|"+q+"|"+ALL;
  if(txt!==lastTxt){lastTxt=txt;$("mhClk").innerHTML=`${ALL?"All day":lab(h)}<small>${esc(dayLabel(day))}</small>`;
   if(panMode&&!q){const dw=day===tk?"today":esc(d.toLocaleDateString("en-US",{weekday:"short"}));$("mhCnt").innerHTML=ALL?`<b>${EV.length}</b> on ${dw}`:`<b>${n}</b> at ${labShort(h)} · ${EV.length} ${dw}`;} // a phone keeps the line short
   else $("mhCnt").innerHTML=ALL?`<b>${EV.length}</b> ${q?`match${EV.length===1?"":"es"} for “${esc(q)}”`:"on"} ${day===tk?"today":esc(d.toLocaleDateString("en-US",{weekday:"long"}))}, town by town`:`<b>${n}</b> on at ${lab(h)} · ${EV.length} ${q?`match${EV.length===1?"":"es"} for “${esc(q)}”`:"on"} ${day===tk?"today":esc(d.toLocaleDateString("en-US",{weekday:"long"}))}`;
   range.setAttribute("aria-valuetext",`${lab(h)}, ${n} on`);}
  if(document.activeElement!==range||playing)range.value=String(h);
  {const rk=day+"|"+h+"|"+rainState+"|"+(RAIN?RAIN.t:0);if(rk!==rainKey){rainKey=rk;rainDirty=true;}}if(!raf&&!inFrame)rainDraw(0);}

// ---------------------------------------------------------------- day strip (under the map, sticky)
let sub=null,stripDay=null,inFrame=false;
function buildStrip(){const wk=weekKeys(),tk=iso(TODAY),act=document.activeElement,fk=act&&stripEl.contains(act)&&act.dataset?act.dataset.k:null,old=stripEl.querySelector(".ms-days"),sx=old?old.scrollLeft:0;
  const pv=$("prevW"),nx=$("nextW"),nav=`<div class="ms-nav" role="group" aria-label="Change week"><button type="button" data-nav="prevW" aria-label="Earlier week"${pv&&pv.disabled?" disabled":""}>‹</button><button type="button" data-nav="openCal" aria-haspopup="dialog">Month</button><button type="button" data-nav="nextW" aria-label="Later week"${nx&&nx.disabled?" disabled":""}>›</button></div>`;
  const html=`<div class="ms-in"><div class="ms-days" role="group" aria-label="Pick a day">${wk.map(k=>{const d=P(k),n=dayList(k).length,w=WX[k],today=k===tk;
   return `<button type="button" class="ms-day${today?" today":""}${d<TODAY?" past":""}${k===day?" mapday":""}" data-k="${k}" aria-pressed="${selKey===k}" aria-label="${today?"Today, ":""}${DOW[d.getDay()]} ${MN[d.getMonth()]} ${d.getDate()}: ${w?wxText(w)+", ":""}${n} event${n===1?"":"s"}"><span class="ms-d">${today?"Today":DOW[d.getDay()]} ${d.getDate()}</span>${w?wxSvg(w.c,k)+`<span class="ms-t">${w.hi}°</span>`:"<span></span><span></span>"}<span class="ms-m">${w&&w.pp>=30?`<span class="rn">${w.pp}% rain</span> · `:""}${n?n+" event"+(n===1?"":"s"):"None"}</span></button>`;}).join("")}</div>${nav}</div>`;
  const fresh=setH(stripEl,html),days=stripEl.querySelector(".ms-days");if(fresh)days.scrollLeft=sx; // unchanged: the strip's DOM is left alone
  if(days.scrollWidth>days.clientWidth+2&&stripDay!==day){stripDay=day;const b=days.querySelector(`[data-k="${day}"]`);if(b)days.scrollLeft=Math.max(0,b.offsetLeft-days.offsetLeft-24);}
  if(fresh&&fk){const b=stripEl.querySelector(`[data-k="${fk}"]`);if(b)b.focus({preventScroll:true});}
  if(!sub){sub=document.createElement("div");sub.id="mapStripSub";sub.innerHTML=`<span id="msRange"></span><span id="msActs"></span><span id="msNav"></span>`;stripEl.after(sub);
   const hp=document.querySelector("#calView .cal .howpick");if(hp){const c=hp.cloneNode(true);c.removeAttribute("open");sub.appendChild(c);}
   sub.addEventListener("click",onStripClick);}
  const a=P(wk[0]),b=P(wk[6]),ck=typeof updatedText==="function"&&updatedText();
  {const el=$("msRange"),tx=`${MS[a.getMonth()]} ${a.getDate()} – ${MS[b.getMonth()]} ${b.getDate()}, ${b.getFullYear()}${ck?` · ${ck} · real time and price`:""}`;if(el.textContent!==tx)el.textContent=tx;}
  setH($("msActs"),(selKey&&wk.includes(selKey)?`<button class="linkbtn" type="button" data-act="all">Show the whole week</button>`:"")+(wk.includes(tk)||!inRange?"":` <button class="linkbtn" type="button" data-act="today">Back to today</button>`));
  setH($("msNav"),nav);}
function onStripClick(ev){const d=ev.target.closest(".ms-day");
  if(d){const k=d.dataset.k;if(k===selKey)return;const b=document.querySelector(`#strip .sday[data-k="${k}"]`);if(b)b.click();else{selKey=k;render();}return;}
  const n=ev.target.closest("[data-nav]");if(n){const b=$(n.dataset.nav);if(b)b.click();return;}
  const a=ev.target.closest("[data-act]");if(a){const b=document.querySelector(`#stripActs [data-stripact="${a.dataset.act}"]`);if(b)b.click();else if(a.dataset.act==="all"){selKey=null;render();}}}
stripEl.addEventListener("click",onStripClick);

// ---------------------------------------------------------------- left rail (wide screens): the day at a glance beside the list
let rail=null;
const MAP_ICO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
// a top pick with its one-line note under the time (the user asked for fuller top picks, 2026-12-07)
function railPick(e){const it=e.it,town=e.k?T[e.k].nm:String(townOf(it)).split(",")[0],n=String(it.n||"").split(/(?<=[.!?])\s/)[0];return `<button type="button" class="mr-row mr-pick" data-e="${esc(it.id)}">${thumb(it)}<span><b>${esc(it.t)}</b><small>${esc(e.time)} · ${esc(shortPrice(priceOf(it)))} · ${esc(town)}</small>${n?`<p>${esc(n)}</p>`:""}</span></button>`;}
function railRow(e){const it=e.it,town=e.k?T[e.k].nm:String(townOf(it)).split(",")[0];return `<button type="button" class="mr-row" data-e="${esc(it.id)}">${thumb(it)}<span><b>${esc(it.t)}</b><small>${esc(e.time)} · ${esc(shortPrice(priceOf(it)))} · ${esc(town)}</small></span></button>`;}
// Coming up: the page's big upcoming events (the same ones as its Coming up row), each with its whole paragraph, since the margin has the room
function railUp(x){const {it,k}=x,town=String(townOf(it)).split(",")[0];return `<button type="button" class="mr-row mr-up" data-e="${esc(it.id)}" data-k="${k}">${thumb(it)}<span><i>${esc(fmtD(k))}${it.days.length>1&&it.days.filter(q=>q>k).length?` · +${it.days.filter(q=>q>k).length} more days`:""}</i><b>${esc(it.t)}</b><small>${esc(town)} · ${esc(shortPrice(priceStr(it,k)))}</small><p>${esc(whyText(it,k))}</p></span></button>`;}
function railRender(){const cv=$("calView");if(!cv||!(ready||document.body.classList.contains("nomap"))||RM())return; // map switched off: the rails still show, beside the strip
  if(!rail){rail=document.createElement("aside");rail.id="mapRail";rail.setAttribute("aria-label","The day at a glance");cv.appendChild(rail);
   rail.addEventListener("click",ev=>{const r=ev.target.closest("[data-e]");if(r){openInList(r.dataset.e,r.dataset.k||day);return;}
    if(ev.target.closest(".mr-map"))host.scrollIntoView({behavior:mOK()?"smooth":"auto",block:"start"});});}
  if(!matchMedia("(min-width:860px)").matches)return;
  const tk=iso(TODAY),today=day===tk,d=P(day),w=WX[day],n=new Date(),nowH=n.getHours()+n.getMinutes()/60;
  const picks=[...PICKS,...EV.filter(e=>!PICKS.includes(e)&&!(today&&e.w&&e.w.e!=null&&e.w.e<=nowH)).sort((a,b)=>b.sc-a.sc)].slice(0,6),pk=new Set(picks),started=today?EV.filter(e=>e.w&&isOn(e,nowH)).length:0;
  let more=[],moreT="";
  if(today){more=EV.filter(e=>e.w&&!pk.has(e)&&e.w.s>=nowH-.01&&e.w.s<=nowH+4).sort((a,b)=>a.w.s-b.w.s).slice(0,3);moreT="Starting soon";}
  else{more=EV.filter(e=>e.w&&!pk.has(e)&&e.w.s>=17).sort((a,b)=>b.sc-a.sc).slice(0,3);moreT="This evening";}
  const dn=d.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"});
  {const sz=innerWidth+"x"+innerHeight;if(rail._sz!==sz){rail._sz=sz;rail._h="";}} // a new window size rebuilds the rail, so rows railFit dropped come back
  setH(rail,`<div class="mr-in"><h2>Got plans <em>${today?"tonight":esc(d.toLocaleDateString("en-US",{weekday:"long"}))}?</em></h2>
   <p class="mr-day">${w?wxSvg(w.c,day):"<span></span>"}<b>${today?"Today, ":""}${esc(dn)}</b><span>${w?`${w.hi}° / ${w.lo}°${w.pp>=30?` · ${w.pp}% rain`:""}`:"&nbsp;"}</span></p>
   <p class="mr-cnt">${today?`<b>${started}</b> on right now · `:""}${EV.length} event${EV.length===1?"":"s"} ${today?"today":"that day"}</p>
   <button type="button" class="mr-map">${MAP_ICO}Back to the map</button>
   ${picks.length?`<section class="mr-sec"><h3>Top picks for ${today?"today":esc(d.toLocaleDateString("en-US",{weekday:"long"}))}</h3>${picks.map(railPick).join("")}</section>`:""}
   ${more.length?`<section class="mr-sec"><h3>${moreT}</h3>${more.map(railRow).join("")}</section>`:""}</div>`);
  const sub=$("mapStripSub")||stripEl,cr=cv.getBoundingClientRect(),sr=sub.getBoundingClientRect();
  rail.style.setProperty("--rtop0",Math.round(sr.bottom-cr.top+24)+"px");rail.style.setProperty("--rtop",Math.round((parseFloat(getComputedStyle(document.body).getPropertyValue("--tbh"))||67)+stripEl.offsetHeight+20)+"px");railFit();
  rail2Render(cv,Math.round(sr.bottom-cr.top+24)+"px");}
// ---------------------------------------------------------------- right rail: Coming up, more as you scroll (the user, 2026-12-07)
// The page's big upcoming events plus each coming day's best four, in date order; 8 at first, 8 more each time its end scrolls near.
let rail2=null,r2Sig="",r2N=8,r2Pool=[];
function r2Fill(){const ls=rail2&&rail2.querySelector(".mr-sec");if(!ls)return;const have=ls.querySelectorAll(".mr-row").length;
  if(have<Math.min(r2N,r2Pool.length))ls.insertAdjacentHTML("beforeend",r2Pool.slice(have,r2N).map(railUp).join(""));}
function rail2Render(cv,top){
  if(!rail2){rail2=document.createElement("aside");rail2.id="mapRail2";rail2.setAttribute("aria-label","Coming up");cv.appendChild(rail2);
   rail2.addEventListener("click",ev=>{const r=ev.target.closest("[data-e]");if(r)openInList(r.dataset.e,r.dataset.k);});
   addEventListener("scroll",r2Grow,{passive:true});}
  rail2.style.setProperty("--rtop0",top);
  const tk=iso(TODAY),lim=typeof RMAX!=="undefined"?iso(RMAX):"9999",sig=day+"|"+area+"|"+qNow()+"|"+ITEMS.length;
  if(sig!==r2Sig){r2Sig=sig;r2N=8;
    const first=it=>it.days.find(q=>q>tk&&q!==day),seen=new Set(),per={};
    const cand=ITEMS.filter(it=>areaOk(it)&&catOk(it)&&!it.days.includes(day)).map(it=>({it,k:first(it)})).filter(x=>x.k&&x.k<=lim).map(x=>({...x,sc:tnScore(x.it,x.k)}));
    cand.sort((a,b)=>a.k.localeCompare(b.k)||(b.it.big?1:0)-(a.it.big?1:0)||b.sc-a.sc);
    r2Pool=cand.filter(x=>{if(seen.has(x.it.id))return false;per[x.k]=(per[x.k]||0)+1;if(!x.it.big&&per[x.k]>4)return false;seen.add(x.it.id);return true;});
    setH(rail2,r2Pool.length?`<section class="mr-sec"><h3>Coming up</h3></section>`:"");
    r2Fill();}r2Grow();}
// add 8 more when the list's end comes within 500px of the window, while it still ends above the bottom of the day list beside it
function r2Grow(){if(!rail2||!rail2.offsetParent)return;const ls=rail2.querySelector(".mr-sec");if(!ls)return;
  for(let i=0;i<20&&r2N<r2Pool.length;i++){const lb=ls.getBoundingClientRect().bottom;if(lb>innerHeight+500||lb>rail2.getBoundingClientRect().bottom-120)break;r2N+=8;r2Fill();}}
// no scrollbar in the rail: drop rows from the bottom (Coming up first) until it fits under the sticky top
function railFit(){const inn=rail&&rail.querySelector(".mr-in");if(!inn)return;
  const room=innerHeight-(parseFloat(getComputedStyle(rail).getPropertyValue("--rtop"))||150)-16;
  for(let i=0;i<40&&inn.scrollHeight>room;i++){const secs=inn.querySelectorAll(".mr-sec");const last=secs[secs.length-1];if(!last)break;
   const rows=last.querySelectorAll(".mr-row");if(rows.length>1)rows[rows.length-1].remove();else last.remove();}}
addEventListener("resize",()=>{if(rail&&document.body.classList.contains("look-map"))railRender();});
setInterval(()=>{if(rail&&!document.hidden&&document.body.classList.contains("look-map"))railRender();},60000); // "on right now" keeps up with the time

// ---------------------------------------------------------------- render (called by the page after each of its own renders)
function refocus(fn){const a=document.activeElement,inMap=a&&host.contains(a)&&a!==range&&!bar.contains(a),key=inMap?(a.classList.contains("save")?["save",a.dataset.id]:a.dataset.e?["e",a.dataset.e,!!a.closest(".m-panel")]:a.classList.contains("m-tl")?["t",a.closest(".m-town").dataset.t]:a.classList.contains("m-x")?["x"]:null):null;fn();
  if(!key)return;let el=null;if(key[0]==="save")el=panel.querySelector(`.save[data-id="${CSS.escape(key[1])}"]`);else if(key[0]==="e")el=(key[2]?panel:host).querySelector(`[data-e="${CSS.escape(key[1])}"]`);else if(key[0]==="t")el=T[key[1]]&&T[key[1]].tl;else el=panel.querySelector(".m-x");
  if(el)el.focus({preventScroll:true});}
// Cheap and repeatable: the page calls this after every one of its own renders. The map's DOM (towns, labels, previews) is rebuilt only
// when the day's events or the size of the map have changed; otherwise nothing is rebuilt, re-placed or restarted.
const sizeNow=()=>host.clientWidth+"x"+host.clientHeight+"x"+bar.offsetHeight;
let probeW=0;
function paint(){if(!document.body.classList.contains("look-map"))return;
  if(window.tbSync)tbSync();
  if(!host.offsetWidth||!host.offsetHeight){pending=true;if(stripEl.offsetWidth&&!RM()){collect();buildStrip();if(document.body.classList.contains("nomap"))railRender();}return;} // a phone shows no map but still uses the day strip // hidden (another tab): draw when it is back, at its real size
  pending=false;const rm=RM();host.classList.toggle("srch",!rm&&!!qNow());host.classList.toggle("rest",rm);host.setAttribute("aria-label",rm?"Map of new restaurants and last chances, town by town":"Map of the day’s events, town by town");
  if(rm&&typeof window.restTLPlace==="function")window.restTLPlace(); // the page's timeline bar goes into #mhBar before the map is measured
  const changed=collect();if(!rm)buildStrip();let sized=false;
  if(sizeNow()!==sizeKey||!ready){if(!measure())return;sizeKey=sizeNow();sized=true;}
  ready=true;
  setH($("mhH"),"Got plans <em>"+(day===iso(TODAY)?"tonight":P(day).toLocaleDateString("en-US",{weekday:"long"}))+"?</em>");
  {const ob=$("mhOut"),tx=panMode?`+${OUT} below`:`${OUT} more outside these towns, in the list below`,b=$("mhOutB");if(ob.hidden!==!OUT)ob.hidden=!OUT;if(OUT&&b.textContent!==tx)b.textContent=tx;}
  if(sized||changed||force){force=false;
   refocus(()=>{if(sel&&!T[sel].ev.length){sel=null;host.classList.remove("sel");panel.hidden=true;}buildTowns();fitLabels();popReset();EV.forEach(e=>{e.on=ALL||e.rest||isOn(e,hour);});popSync();renderPanel();});
   probeW=T.ba.lb?T.ba.lb.offsetWidth:0;lastTxt="";}
  else if(sel)renderPanel(); // saved hearts in the open panel
  marks();scene();railRender();
  if(!hookDone){hookDone=true;const mh=parseFloat(QS.get("maphour")),mt=QS.get("maptown"); // checking hooks: ?maphour=18 sets the clock, ?maptown=Rockville opens a town
   if(mh>=8&&mh<=24){hour=mh;firstPop=true;scene();}if(mt){const k=Object.keys(T).find(q=>T[q].nm.toLowerCase()===mt.toLowerCase());if(k){firstPop=true;openTown(k,false);}}
   setTimeout(loadRain,300);}
  kick();}

// ---------------------------------------------------------------- animation loop: trains, rain and the play sweep. Stops off screen, in a hidden tab and when motion is off.
const shouldRun=()=>visible&&!document.hidden&&ready&&document.body.classList.contains("look-map")&&host.offsetWidth>0&&(mOK()||playing);
function frame(now){raf=0;const real=clamp((now-lastT)/1000||0,0,.1),dt=Math.min(.05,real);lastT=now; // a long gap (the tab was away) counts as one short step: nothing jumps
  inFrame=true;if(playing){hour+=real*16/30;if(hour>=24){hour=24;setPlay(false);}scene();}inFrame=false;
  if(mOK()){step(dt);rainDraw(dt);}else if(playing)rainDraw(0);
  if(!shouldRun())host.classList.add("still");else if(!raf)raf=requestAnimationFrame(frame);}
function kick(){const go=shouldRun();host.classList.toggle("still",!go);if(go&&!raf){lastT=performance.now();raf=requestAnimationFrame(frame);}if(!go&&ready)rainDraw(0);}

// ---------------------------------------------------------------- events
host.addEventListener("click",ev=>{if(moved){moved=0;return;}const x=ev.target;if(x.closest(".save"))return;
  const row=x.closest("[data-e]");if(row){const id=row.dataset.e,k=day;if(sel)closeTown(false);if(RM()){if(typeof window.openRestFromMap==="function")window.openRestFromMap(id);return;}openInList(id,k);return;}
  if(x.closest(".m-x")){closeTown(true);return;}
  if(x.closest("#mhAll")){setAll(!ALL);return;}
  if(x.closest("#mhPlay")){if(ALL)setAll(false);if(!playing&&hour>=24)hour=8;setPlay(!playing);if(!playing)kick();return;}
  if(x.closest("#mhOutB")){const s=$("status");if(s)s.scrollIntoView({behavior:mOK()?"smooth":"auto",block:"start"});return;}
  if(x.closest("#mhPanel")||x.closest("#mhBar"))return;
  const t=x.closest(".m-town.ev");if(t){const k=t.dataset.t;if(sel===k)closeTown(false);else openTown(k,ev.detail===0);return;}
  if(sel)closeTown(false);});
// the slider: at most one scene pass a frame, however many input events arrive
range.addEventListener("input",()=>{setPlay(false);if(ALL)setAll(false);hour=clamp(+range.value||8,8,24);if(!sraf)sraf=requestAnimationFrame(()=>{sraf=0;scene();});});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&sel&&document.body.classList.contains("look-map")&&!document.querySelector("dialog[open]")){closeTown(true);}});
// a phone drags the map with one finger (up and down too once it is zoomed in) and pinches it with two; the world point under the fingers stays under them
const PT=new Map();let pinch=null;
const hideHint=()=>{if(!hintGone){hintGone=true;$("mhHint").hidden=true;}};
host.addEventListener("pointerdown",ev=>{moved=0;if(!panMode||ev.target.closest(".m-bar,.m-panel"))return;PT.set(ev.pointerId,[ev.clientX,ev.clientY]);
  if(PT.size===2&&!sel){const [a,b]=[...PT.values()],o=host.getBoundingClientRect(),mx=(a[0]+b[0])/2-o.left,my=(a[1]+b[1])/2-o.top;
   pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,z:Z,wx:(mx-pan)/Z,wy:(my-panY)/Z,o};dx0=null;}
  else if(PT.size===1)dx0=[ev.clientX,pan,ev.clientY,panY];});
addEventListener("pointermove",ev=>{if(PT.has(ev.pointerId))PT.set(ev.pointerId,[ev.clientX,ev.clientY]);
  if(pinch&&PT.size>=2){const [a,b]=[...PT.values()],mx=(a[0]+b[0])/2-pinch.o.left,my=(a[1]+b[1])/2-pinch.o.top;
   Z=clamp(pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d,zMin(),2.5);if(Math.abs(Z-1)<.03)Z=1;panY=my-pinch.wy*Z;moved=1;hideHint();setPan(mx-pinch.wx*Z,false);return;}
  if(!dx0)return;const d=ev.clientX-dx0[0],dy=Z>1?ev.clientY-dx0[2]:0;if(Math.abs(d)>8||Math.abs(dy)>8){moved=1;hideHint();}if(moved){if(Z>1)panY=dx0[3]+dy;setPan(dx0[1]+d,false);}});
["pointerup","pointercancel"].forEach(n=>addEventListener(n,ev=>{PT.delete(ev.pointerId);if(pinch&&PT.size<2){pinch=null;host.style.touchAction=Z>1?"none":"";} // zoomed in, one finger moves the map instead of the page
  dx0=null;if(moved)setTimeout(()=>{moved=0;},60);}));
host.addEventListener("touchmove",ev=>{if(panMode&&ev.touches.length>1)ev.preventDefault();},{passive:false}); // two fingers zoom the map, not the page
["gesturestart","gesturechange"].forEach(n=>host.addEventListener(n,ev=>{if(panMode)ev.preventDefault();}));
host.addEventListener("focusin",ev=>{host.scrollLeft=0;host.scrollTop=0;const t=ev.target.closest&&ev.target.closest(".m-town");if(t&&panMode){const q=T[t.dataset.t];if(q&&(q.x*Z+pan<40||q.x*Z+pan>VW-40))setPan(VW/2-q.x*Z,true);}});
host.addEventListener("scroll",()=>{host.scrollLeft=0;host.scrollTop=0;});
let rz=0;const onSize=()=>{if(!document.body.classList.contains("look-map"))return;clearTimeout(rz);
  if(pending&&host.offsetWidth&&host.offsetHeight){paint();return;} // back from another tab: draw at once
  rz=setTimeout(()=>{if(!document.body.classList.contains("look-map"))return;const de=document.documentElement;document.body.style.setProperty("--mapw",de.clientWidth+"px");mapTop();
  if(pending||sizeNow()!==sizeKey)paint();},150);};
addEventListener("resize",onSize);if(window.ResizeObserver)new ResizeObserver(onSize).observe(host);
if(window.IntersectionObserver)new IntersectionObserver(es=>{visible=es[es.length-1].isIntersecting;kick();},{rootMargin:"80px"}).observe(host);
document.addEventListener("visibilitychange",kick);
new MutationObserver(kick).observe(document.body,{attributes:true,attributeFilter:["class"]});
try{matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",kick);}catch(e){}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(ready&&T.ba.lb&&T.ba.lb.offsetWidth!==probeW){force=true;sizeKey="";paint();}}); // the labels changed width when the text font arrived: fit them once more

window.DMVMap={render:paint,audit:()=>({lines:LN.map(([c,ks])=>({name:Object.keys(MC).find(k=>MC[k]===c),stations:ks.filter(stop)})),towns:Object.fromEntries(Object.keys(ON).filter(k=>T[k]).map(k=>[k,T[k].nm])),named:Object.fromEntries(Object.keys(ST).filter(k=>ST[k][0]).map(k=>[k,ST[k][0]])),noStation:Object.fromEntries(Object.keys(T).filter(k=>!ON[k]).map(k=>[k,T[k].nm]))}),stats:()=>({day,size:[VW,VH,RW,RH],rainOn,playing,night,total:EV.length,onMap:EV.length-OUT,outside:OUT,outsideTowns:EV.filter(e=>!e.k).map(e=>townOf(e.it)),picks:PICKS.map(e=>[e.it.t,e.k?T[e.k].nm:null]),hour,cap:CAP(),up:UP.map(e=>[e.it.t,e.k?T[e.k].nm:null,+e.sc.toFixed(2)]),rain:rainState,sun,towns:Object.values(T).filter(t=>t.ev.length).map(t=>t.nm+" "+t.ev.length),hidden:Object.values(T).filter(t=>t.el&&(t.el.hidden||t.lb.hidden)).map(t=>t.nm)})};
paint();
})();
