# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Today:** the owner and the friends, family and dates they send links to. The owner uses the site to decide what to do on a given day.
- **Next:** the general DMV public, reached through the Instagram account @dmvactivitiestonight. The owner plans to grow this once the site looks good enough to share widely.
- Visitors use a phone and a laptop about equally. Phone visits often come from an Instagram post or a texted link. Laptop visits are usually for planning ahead.

## Product Purpose

Flyer & Fork DMV answers "What should we do tonight?" for Washington DC, Maryland and Virginia. It is a hand-checked calendar of things to do, with real times, real prices and the forecast, plus restaurant openings and closings, any-day ideas and movies.

A visit succeeds when:
- the visitor finds something worth doing for a chosen day in about a minute;
- they come back each week or follow the Instagram;
- they use the Restaurants tab to keep up with openings and closings.

## Positioning

Flyer & Fork DMV is the complete guide to what's going on in the DMV, not a hand-picked short list (repositioned on 2026-12-01). The goal is every event that can be confirmed: festivals, classes, family and kids' events, races and fitness, games, culture and more. Every listing is still checked each week against the venue's own site or booking flow, with a confirmed date, clock time and price ("Free" counts), and nothing is listed as TBA or sold out. The top three picks and Coming up are highlights within the full list. Each event can suggest a nearby restaurant ("Make it a date"), within about 1.2 miles in DC or about 15 minutes' drive in the suburbs.

## Operating Context

- One static `index.html` (plain HTML/CSS/JS, no build step; on publish, `tools/split-data.js` moves its listings into `data/core.json` and `data/later.json` and its code into `app.js` so visitors load the next 14 days first), hosted on GitHub Pages at https://eseto9.github.io/DMVActivities/ from eseto9/DMVActivities, branch `main`.
- `build-pages.js` (Node, no dependencies) reads the data in `index.html` and writes plain list pages that work without JavaScript: `this-weekend/`, `free/` and one folder per area, plus `sitemap.xml`. `index.html` itself is still edited by hand and has no build step. GitHub runs the script after every push and every morning (`.github/workflows/publish.yml`) and publishes the result; this needs the Pages source set to "GitHub Actions". `manifest.webmanifest`, `sw.js` and the `icon-*.png` files make the site installable; the service worker always tries the network first and only falls back to its saved copy offline.
- A weekly scheduled refresh (Wednesdays) re-checks events and adds new ones. A daily 5 PM task builds an Instagram carousel from the site's data, and the owner posts it by hand.
- Tabs: Calendar, Restaurants, Places (any-day ideas with daily hours; renamed from "Any day" on 2026-12-01), Movies. The Calendar tab has a week strip that shows weather, a Coming up row of events you shouldn't miss, category chips, a Free toggle, an area filter, Our picks, a List/Map toggle, hearts, and direct links (`#e=`, `#a=`, `#r=`).
- Content rules: food festivals, fairs, chef events, trivia and game nights, comedy, non-cooking classes, outdoor winter activities, holiday lights, culture, dated volunteer shifts, and Wizards and Capitals home games. Since 2026-12-01 also family and kids' events, and fitness and wellness (running races, yoga, meditation, cooking classes). Since 2026-12-10 also the top concerts and theatre only (arena and amphitheater headliners, Broadway tours, flagship and holiday productions; category `shows`). Still never alcohol-centric events, drag, smaller concerts and shows, or basketball other than the Wizards.

## Capabilities and Constraints

- The data shape (`ITEMS`, `ANYTIME`, `RESTAURANTS`, `MOVIES`) is also read by the carousel's `extract.js`. Changes to fields, or to the `persist();render();openFromHash();loadWx();` line, must keep it working.
- Photos are real photos of the place or event: no Eventbrite art, no logos. Pictures never crop text.
- The map uses Leaflet 1.9.4 from cdnjs with OpenStreetMap tiles. The forecast comes from Open-Meteo.
- Changes go public only when the owner says "Push" (the weekly task is the one exception).

## Brand Commitments

- The name is **Flyer & Fork DMV** (renamed from DMV Tonight on Dec 9, 2026; earlier "Date nights in the DMV"). "Flyer & Fork" is the brand meant to expand to other cities, and "DMV" marks this city's edition. The domain flyerandfork.com is not bought yet. Wording stays audience-neutral: it's for friends, dates and family, not only couples.
- The brand mark is a fork stabbed into a small stack of flyers (top flyer reads "TONIGHT"), navy #1F2A44 and coral #FF5A4E on cream #FFF6EC. Full logo: `brand/flyer-and-fork-logo.svg`; icon: `favicon.svg` (also the header mark in index.html and `MARK` in build-pages.js). favicon-64, apple-touch-icon, icon-192/512, the maskable icon and og.png are rendered from it.
- Never use obelisks, monuments, domes or crescents in the brand (logo, icons, carousel art). Exception: the pale DC landmark skyline behind the site's hero headline, which the owner approved on 2026-12-01. Never crescents anywhere.
- Voice: plain, direct, local ("What should we do tonight?", "Send a text").

## Evidence on Hand

- Real event, restaurant, any-day and movie data in `index.html`, re-checked weekly.
- The Instagram account @dmvactivitiestonight, with daily carousels in `../DMV Tonight social/carousel/posts/`.
- There are no testimonials, visitor numbers or press. Don't invent any.

## Product Principles

1. **Complete and confirmed.** List everything that can be confirmed with a real time and price; never pad with maybes. Volume is fine when the page helps people sort it (picks, ranking, search, filters).
2. **Answer tonight first.** The fastest path is: open the site, pick a day, see what's worth doing.
3. **Make the plan whole.** Events link to nearby food and to a text you can send, so a find turns into a plan.
4. **Local, not scraped.** Every listing is read on the venue's own site and written up in a local voice; the picks carry the point of view.
5. **Ready to share before scaling.** It should look good enough that a stranger arriving from Instagram trusts it.
