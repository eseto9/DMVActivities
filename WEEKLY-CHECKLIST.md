# Nightly update checklist

What the automatic update does for DMV Tonight (formerly Date Nights in the DMV). It runs **every night at 9 PM** (since Dec 9, 2026; was midnight) and every run is pushed **before 7 AM** the next morning. It only runs if there's enough usage left to finish (weekly **88% or below**, 5-hour window **50% or below**); above 75% weekly it does a light night (everything under "Every night", no deep focus). It ends by committing and pushing to GitHub and texting you a summary.

**Is the page full?** Each night starts by counting what's on the site and comparing it with minimums: 50+ events on each of the next 7 days (4+ family, 7+ fitness across the week), a minimum per area, 100+ restaurants opening soon and 30+ opened in the last 30 days, 35+ deals on every weekday, 150+ menu drops out now. Anything below its minimum gets an extra helper that night, aimed only at that gap. It also tracks the backlog (restaurants missing a real price, events with estimated prices, entries without a photo) and works it down every night.

**Every night:** home-area event sweep (Rockville & Bethesda, Tysons & Fairfax), a re-check of every event in the next 7 days in all areas, restaurant openings/closings and the "opening date not confirmed" re-check, all-you-can-eat search, expired deals and new chain promos, new menu drops, the local news accounts on X (Twitter), and at least 15 restaurant prices, 5 estimated event prices and every missing photo.

**Plus one deep focus by night:**
| Night starts (9 PM) | Deep focus |
|---|---|
| Sunday | Events in DC (with Georgetown), Arlington & Alexandria, Prince George's, up to 8 weeks out |
| Monday | Restaurants in every area, every source; 60+ new real prices |
| **Tuesday: full run** | **Full run below**, in place of the normal night: every source on this page, helpers never stop early for time. It runs unless weekly usage is 97% or more, may go past 7 AM, and pushes after each part so nothing is lost if usage runs out; final push by 7:30 PM Wednesday, before the weekly usage reset (8 PM) and the Wednesday 9 PM run |
| Wednesday | Deals (chain and local) and Menu drops (all chains + soda), ready for the weekend |
| Thursday | This weekend: every roundup and creator account (Thursday's weekend roundups are out), then events in Baltimore & Howard, Annapolis, Frederick, Reston & Dulles; Places and Movies |
| Friday | Pictures and prices: every photo not yet reviewed, dead photo links, estimated prices, 60+ restaurant prices |
| Saturday | Looking ahead 2–8 weeks in all nine areas, Eventbrite sweep, every roundup and creator account, Coming up picks |

**It never needs you.** It never stops to ask a question or wait for an approval. If something would need you (a site that asks to be allowed in the browser, a sign-in, a blocked tool), it skips just that item and lists it in its report under "Needed you (skipped)".

## 1. Before anything else
- Check usage; skip the whole run if weekly is above 88% or the 5-hour window is above 50% (a run needs roughly 5–10% weekly and 30–50% of a 5-hour window).
- Pull the latest version from GitHub. Stop if there are unsaved local changes.

## How hours and prices get checked
- Hours and prices come from the venue's own site or its ticket page, not from Google, Yelp or search results.
- If a site blocks the update, it opens the page in a real browser instead of skipping or guessing.
- For prices it goes through the ticket flow like a customer would, picking a date, a time and 2 adults, and reads the price. It stops before any personal details or payment and never buys anything.
- It writes exact prices; "About $X" only when the venue posts no price at all.
- It doesn't call a place closed or not open yet without checking its booking calendar and recent posts.

## 2. Re-check what's already listed
- Re-open every upcoming event's source page and confirm the **date, time and price** still match. Fix anything that changed.
- Remove events that were cancelled, sold out, or are already over. Multi-day runs with some dates left get "Sold out" noted on the price.
- Re-check events with an estimated price ("Est."). Swap in the real price once it's published.
- Re-check 5–8 **Places** tab entries (rotating) for hours and prices. Remove anything that closed.

## 3. Find new events in every area

Every run searches **all nine areas**, going source by source through each area's own local calendars. Your two home areas come first, with at least 4 new events there each week. That source-by-source method is what found the Tysons events that broad searches missed.

| Area | Local sources checked |
|---|---|
| **Rockville & Bethesda** (home) | **The MoCo Show** (checked first: events, weekend roundups, things to do and restaurant openings), City of Rockville and Rockville Town Square calendars, Visit Montgomery, Pike & Rose, Bethesda Urban Partnership, Bethesda Magazine calendar, Montgomery Parks (Brookside, Wheaton, Cabin John, Black Hill, nature centers), Glen Echo Park, Strathmore (non-concert), Kentlands / Downtown Crown / Rio, Gaithersburg and Kensington town events, Silver Spring Downtown, Montgomery County Recreation, Warehouse Cinemas, Eventbrite for Rockville, Bethesda, Gaithersburg and Silver Spring |
| **Tysons & Fairfax** (home) | Capital One Center and Capital One Hall (non-concert), Tysons Corner Center, Tysons Galleria, The Boro, Mosaic District, McLean Community Center, Town of Vienna, Falls Church and Founders Row, Fairfax City, Fairfax County Park Authority (Colvin Run Mill, Riverbend, Green Spring, Hidden Oaks, Huntley Meadows, Frying Pan Farm, Sully, Ellanor C. Lawrence), Meadowlark, Colvin Run dance Meetup, Eventbrite for Tysons, McLean, Vienna, Fairfax and Falls Church |
| **Washington, DC** | washington.org monthly pages, Date Nights DC hub, washington.org events calendar and free-events listing, Washingtonian events calendar, "This Week" and date-idea roundups, Time Out DC, every business district (Downtown, Golden Triangle, Dupont, Capitol Riverfront, Wharf, NoMa, Union Market, Georgetown, Adams Morgan, Capitol Hill, Anacostia, SW), Smithsonian events, NGA Nights, Phillips After 5, Building Museum, Planet Word, Spy Museum adult nights, Arboretum, Botanic Garden, Kenilworth, Rock Creek nature center, DC Public Library, comedy rooms (DC Improv, Comedy Loft, Hotbed, Comedy Clubhouse), food halls, Eventbrite DC. **Georgetown** (its own stop since Dec 7, and a town on the map): Georgetown BID calendar and its seasonal events (GLOW, holiday alleys), The Georgetowner, Washington Harbour, Georgetown Waterfront Park, C&O Canal and Old Stone House programs, Dumbarton Oaks, Tudor Place, Dumbarton House, Georgetown University public events, Shops at Georgetown Park |
| **Arlington & Alexandria** | Arlington Parks and nature centers, Arlington Library, Rosslyn / Clarendon / Ballston / National Landing districts, Village at Shirlington, Arlington Drafthouse comedy, Visit Alexandria, City of Alexandria and its historic museums, Torpedo Factory, Art League, Del Ray Artisans, Mount Vernon, Woodlawn, Workhouse Arts Center, Springfield Town Center, Eventbrite for Arlington and Alexandria |
| **Prince George's** | PG Parks (Watkins, Riversdale, Montpelier Arts, Brentwood Arts Exchange, Clearwater, College Park Aviation Museum, Bladensburg Waterfront), Experience Prince George's, National Harbor and MGM (non-concert), Hyattsville / Gateway Arts District, College Park, Greenbelt, Bowie, Laurel, Patuxent Research Refuge, Eventbrite for Hyattsville, National Harbor and College Park |
| **Reston & Dulles** | Reston Town Center, Reston Association (Walker Nature Center), Reston Community Center, Herndon, Udvar-Hazy evening events, Dulles Expo Center, Sully Historic Site, One Loudoun, Brambleton, Ashburn Ice House, Morven Park, Oatlands, Visit Loudoun, Eventbrite for Reston, Herndon, Chantilly and Ashburn |
| **Baltimore & Howard** | baltimore.org, Waterfront Partnership, Downtown Partnership, neighborhood main streets (Fells Point, Hampden, Mount Vernon, Station North, Highlandtown, Federal Hill), BMA, Walters After Hours, AVAM, Science Center, Aquarium after-hours, food halls (R. House, Mt. Vernon Marketplace, Cross Street, Lexington), Magooby's and Baltimore comedy, Mobtown Ballroom, Baltimore Clayworks / Glassworks, Howard County Rec & Parks, Columbia Association, Merriweather District (non-concert), Ellicott City main street, Eventbrite for Baltimore and Columbia |
| **Annapolis** | Visit Annapolis, Downtown Annapolis Partnership, Annapolis Rec & Parks, Annapolis Town Center, Historic Annapolis houses, Annapolis Maritime Museum, Quiet Waters Park, London Town, Jug Bay, Anne Arundel County parks and library, Rams Head comedy, Maryland Live! comedy, Annapolis Film Festival, Eventbrite Annapolis |
| **Frederick** | Visit Frederick, Downtown Frederick Partnership (First Saturdays), City of Frederick and Frederick County parks (Catoctin, Gambrill, Cunningham Falls maple festival), Civil War Medicine museum, Heritage Frederick, Weinberg Center (non-theatre), Delaplaine Arts Center classes, Frederick Fairgrounds, Sugarloaf Mountain, Eventbrite Frederick |

**Weekly roundups and newsletters** (added Nov 28, 2026):
- **Rockville & Bethesda:** Montgomery Community Media calendar, the County Executive's weekly bulletin, VisArts Rockville classes, AFI Silver special screenings, CulturalDMV
- **Tysons & Fairfax:** Out & About Fairfax (Thursday newsletter), ArtsFairfax calendar, FFXnow events calendar, Prince William Living
- **DC and region:** 51st.news, NBC4 The Weekend Scene, WTOP things to do, 730DC, SZN'D, DMV Side Quests, The DMV List, TOGETHER!, Da MoVies, City Cast DC, Hill Rag, East City Art, The Georgetowner, Washington Informer, Smithsonian Associates, District Fray, Axios DC
- **Arlington & Alexandria:** Arlington Arts bulletin, Old Town Crier
- **Baltimore & Howard:** Baltimore Fishbowl, Baltimore Chronicle, Baltimore Beat, Fulton Flyer
- **Annapolis:** Eye On Annapolis, What's Up? This Weekend
- **Prince George's:** Hyattsville Wire
- **Frederick:** Frederick News-Post 72 Hours

**Local Instagram and TikTok creators** get checked every week for events, places and restaurant openings:
- **Your picks:** @kateo.dc, @clockoutdc, @yourdcbestie
- **DC events and date ideas:** @notboredindc (and its newsletter), @dcnowevents, @dcfrolics, @highvibedc, @thedistrictnative, @explorewithishaa, @boredgyal_ayo on TikTok, and Talia Cadet's monthly DMV Event Guide
- **New restaurants:** @brbdrooling, @dasseats, @bethesdaeats, @pike.and.rozay
- **Tysons, Fairfax and NoVA:** The Fairfax Girl site, @northernvirginiamag, Fun in Fairfax VA
- **Baltimore and day trips:** @baltimorecity.events, @itssummerssomewhere, @wechoseadventures

**Every night: the accounts you follow** (you asked on Dec 9, 2026: "they update about DMV news daily"). The nightly refresh opens each one's recent posts (the last ~3 days) in the built-in browser: @aprilshappyeats, @dcfamilyfinds, @urnovafoodie, @bringemoutdc, @thedmvlist, @happilyeverexploring, @dcspot, @yourdcbestie, @clockoutdc, @washingtonbucketlist, @snackolator, @nomtastickim, @nova_nomz, @cityemprise, @thosehungrytwins, @dmvsidequests, @dcnowevents, @snackwire, @dmvfreeevents. Posts are leads: each event, opening or menu drop is confirmed on the venue's or chain's own site before it goes in. Leads it couldn't confirm are listed in the report.

**Who you follow on Instagram:** on the Tuesday full run it opens the list of accounts @dmvactivitiestonight follows and picks up any that post DMV activities, restaurant news or new snacks and menu items at chains. New ones join the lists above (or the Menu drops sources) and their recent posts get checked. It only reads the list; it never follows, likes or messages anyone. If Instagram asks for a sign-in, it skips this and says so in the report.

**Every night: local news accounts on X (Twitter)** (you asked on Dec 9, 2026, after ARLnow posted "Wagamama closes after two years in Clarendon" there first). Local outlets often post openings, closings and events on X before their sites' roundups catch up. The nightly refresh opens each profile's posts from the last ~2 days in the built-in browser (x.com/<handle>), home areas first:
- **Rockville & Bethesda:** @TheMoCoShow, @BethesdaRow (Robert Dyer), @MontgomeryParks
- **Tysons, Fairfax and NoVA:** @ffxnow, @NorthernVAMag, @LoudounNow
- **Arlington & Alexandria:** @ARLnowDOTcom, @AlexandriaNow
- **DC and region:** @PoPville, @Eater_DC, @washingtonian, @wcp, @districtfray, @washingtondc (Visit Washington DC), @WTOP, @WBJonline (Washington Business Journal)
- **Prince George's:** @HyattsvilleWire, @pgparks
- **Baltimore & Howard:** @BaltimoreBanner, @Baltimoremag, @HowardCountyMD
- **Annapolis:** @eyeonannapolis, @capgaznews
- **Menu drops and sodas (national chains):** @snackolator, @markie_devo, @fastfoodpost, @foodbeast, @QSRmagazine. These break new menu items, limited-time flavors and new sodas days before the chains' own pages; each drop is confirmed on the chain's or brand's site and only kept if it's sold in the DMV
- **Food deals:** @Hip2Save, @slickdeals and @DealNews (food and restaurant deals only, everything else skipped), @dchappyhours (food specials only; drink-only happy hours stay out, as with every deal). Each deal is confirmed on the restaurant's or chain's own site or app page with its price and dates before it goes on the Deals page
- **Frederick:** no active local account found on Dec 9, 2026 (the Frederick News-Post's X account stopped posting in 2016), so Frederick stays on its websites

What it looks for:
- **Closings:** a restaurant on the site that closed gets removed (or its card marked closed) the same night, once the outlet's article confirms it.
- **Openings and grand openings:** new restaurants and opening dates go to the Restaurants tab; bars, breweries and drink-only spots are skipped, as with every other source.
- **Events, deals and menu drops:** each is a lead, confirmed on the venue's or chain's own site before it goes in.
Sponsored posts, press releases and replies are skipped. It only reads; it never follows, likes, reposts or replies. If X asks for a sign-in or hides the posts, it opens the outlet's own site instead and lists the account under "Needed you (skipped)". Good new local accounts get added here, and ones that go quiet get dropped.

Accounts that go quiet get dropped, and good new ones get added. Their posts are only leads: each pick is confirmed on the venue's own page (date, time, price, real photo) before it goes in, and drink-focused posts are skipped.

**Also checked across the whole region:** tourism sites (Visit Baltimore, Visit Annapolis, Visit Frederick, Visit Fairfax, Visit Montgomery, Visit Alexandria, Stay Arlington, Visit Prince William, Visit Loudoun, Visit Howard County), NOVA Parks, and venue pages for comedy, sports and non-music events: DC Improv, DC Comedy Loft, Hotbed, Magooby's, Rams Head comedy, Capital One Arena, CFG Bank Arena, Capital One Hall, MGM and Live! Casino. For the top concerts and theatre: those venues plus the ones listed under "Top concerts and theatre only".

### New restaurant openings
New restaurants get added as an event on their **opening day**, but only when a specific date is confirmed by the restaurant or a reliable outlet. Each one shows opening-day hours, the menu's price range, and what's notable about it. Sources: Eater DC, Washingtonian, Washington City Paper, PoPville, Bethesda Magazine, MoCo360, FFXnow, ARLnow, ALXnow, Northern Virginia Magazine, Loudoun Now, Washington Business Journal, the Baltimore Banner and Baltimore Magazine, the Capital Gazette and the Frederick News-Post. It also checks the "coming soon" pages at Pike & Rose, Rockville Town Square, The Boro, Mosaic, Capital One Center and One Loudoun. It also searches hyperlocal sources, since many openings only show up there: The MoCo Show, Bethesda Today, Robert Dyer's Bethesda Row blog, Rockville Nights and town Patch pages. It also covers The Connection, Sun Gazette, Fairfax County Times, Falls Church News-Press, Arlington Magazine and Alexandria Living. Plus city business news, mall "new stores" pages, business-district newsletters and local Reddit. Rockville, Bethesda and Tysons are searched hardest. Bars, breweries and fast-food franchises are skipped. Openings that get delayed have their date moved.

### Restaurants tab
The Restaurants tab lists new places in two groups: **Opening soon** (with the expected month, or the exact date once it's announced) and **Just opened** (the last ~6 months). Each card has a **Website** bubble linking to the restaurant's own site (or its Instagram if it has no site). Each week it adds new ones, updates dates, moves places to Just opened once they open, and drops ones older than about six months.

It doesn't lean on The MoCo Show alone: it also checks liquor-license hearing agendas (they list new restaurants weeks early), shopping-center and chain "coming soon" pages, DC, Northern Virginia, Baltimore, Annapolis and Frederick outlets, and Reddit, and any site that blocks automated reading (like Northern Virginia Magazine) is always opened in a real browser instead of skipped. It includes every restaurant, chains and counter-service spots too; only breweries, wineries and bars stay out. It also tracks closings: places announcing a last day show under "Closing soon: last chance", and places that closed in the last ~45 days show under "Recently closed".

**Every week: check "Opening date not confirmed yet".** The site automatically moves an "Opening soon" place into this group at the bottom of the Restaurants tab when its expected date has passed (for example "Expected November" on Dec 1, or a sort date earlier than today). Each weekly update looks up every place in that group and does one of three things: gives it a new date (it moves back up), marks it opened (it moves to Just opened), or removes it if the plan was dropped. The goal is for this group to be empty after each update.

### Restaurant deals
The Restaurants menu has a **Deals** page (#deals) since Dec 7, 2026: chain promos (BOGO, value meals, free-item days, app deals, holiday promos), local restaurants' weekly specials, kids eat free nights and food happy hours. Drink-only happy hours stay out. Every deal is confirmed on the restaurant's or chain's own site with its exact price, days and times. Each run drops deals that ended and re-checks weekly specials that haven't been confirmed in a month; the Thursday run looks for new chain and local deals, Rockville, Bethesda and Tysons first.

### Eventbrite sweep
Eventbrite's search pages get swept for food festivals, festivals, fairs, markets and food tours in DC, Baltimore, Fairfax, Arlington, Alexandria, Columbia, Rockville, Sterling and National Harbor. Each event page is then checked for exact time, price and sold-out status.

### Kinds of events it looks for
- **Most wanted:** food festivals, restaurant weeks, fairs, expos, makers' markets, Wizards and Capitals home games
- **Chef events:** guest-chef dinners, tasting menus, chef collaborations
- **Trivia and game nights:** board-game cafés, escape rooms, murder-mystery dinners
- **Classes and workshops (not cooking):** pottery, glass, candles, flowers, painting, jewelry, couples dance lessons
- **Outdoors in winter:** night and full-moon hikes, ranger walks, eagle watching, stargazing, bonfires, first-day hikes, ice rinks
- **Holiday:** light shows, lightings, boat parades, candlelight house tours
- **Culture:** museum late nights and free days, planetarium nights, art walks, comedy
- **Seasonal:** Lunar New Year, Valentine's, Mardi Gras, St. Patrick's parades, cherry blossom and other spring previews
- **Volunteering:** dated shifts you can do together, like food banks, DC Central Kitchen, park cleanups, Wreaths Across America and MLK Day of Service. Keeps 4–8 on the calendar.
- **Other:** arcades, duckpin, bowling, mini golf, roller skating, outdoor movies, harbor cruises, flower shows, arena shows like Monster Jam

- **Family & kids** (since Dec 1, 2026): holiday kids' events, Santa breakfasts, kids' workshops, museum family days, nature-center and library family programs, noon-year countdowns, family skate nights. Category `family`.
- **Fitness & wellness** (since Dec 1, 2026): running races and fun runs, polar plunges, yoga and meditation events, cooking classes, climbing intro nights. Category `fitness` (cooking classes go in `class`).

The site is now the complete DMV guide, so the goal is coverage: every event that meets the standard below, not a short list.

### Top concerts and theatre only (since Dec 10, 2026)
Only the big names, not every show. Category `shows` (the "Concerts & theatre" chip). Keep about 10 concerts and 10 theatre runs listed at a time; when there are more, keep the ones with the biggest crowds.
- **Concerts:** headliners at the big rooms only: Capital One Arena, Nationals Park, Northwest Stadium, Audi Field, Jiffy Lube Live, Merriweather Post Pavilion, The Anthem, EagleBank Arena, CFG Bank Arena, Pier Six Pavilion, Wolf Trap's Filene Center, and the NSO's big holiday and pops nights at the Kennedy Center. Skip club and bar shows, tribute acts and open mics.
- **Theatre:** Broadway tours at the Kennedy Center Opera House, the National Theatre and the Hippodrome; the main-stage productions at Arena Stage, Shakespeare Theatre, Signature, Ford's, Folger and Olney; and the big holiday classics (A Christmas Carol, The Washington Ballet's Nutcracker, Washington National Opera). One listing per run, with every show date in `days`.
- Same standard as every event: real dates and times, the price from the ticket page ("From $X"), a real photo, and nothing sold out. Prices come from the official box office or Ticketmaster, never resale sites.

### Never added
- Events where alcohol is the main thing: beer, wine or spirits festivals, bar crawls, brewery or distillery tours, tastings. Drinks mentioned in passing are fine.
- Drag shows
- Live-music concerts and theater, musicals, ballet and opera, **except the top ones below**
- Basketball other than the Wizards

### What every new event needs
- A confirmed **date, clock time and price** (or "Free") from the official or ticketing page. Big events without a published price can go in with a gold "Est." price.
- A **real photo**: never Eventbrite's flyer image. The venue's or organizer's own photo comes first, then a Wikimedia Commons photo of that exact venue or event (never just the neighborhood). Last resort, never a blank tile: the venue's or organizer's own official image (a rendering or a branded social image, like Founders Row's), with `fit:"contain"` so its lettering shows whole. Still never Eventbrite's image (the user, Dec 1, 2026).
- A **crowd estimate**, which sets the sort order.
- A town the page recognizes, so the area filter works.
- An **outdoors** flag if it's mainly outside, so rainy days can warn about it and move indoor events up.
- A **Sells out** tag only for events that really do sell out or fill up, like timed-entry light shows, candlelight tours, owl prowls and headline comedians.
- A **can't-miss** flag only if it truly is one. The Coming up row holds about 15–25 at a time.

## Every new entry is finished before it goes live
(Rule from Dec 7, 2026.) When the refresh finds something new (an event, restaurant, place or menu drop), it does an in-depth search for that one item before adding it:
- **Photo:** a real photo of the event, venue, restaurant or item, from the organizer's or venue's own pages first.
- **Price:** the exact ticket price, or a real range from the restaurant's own menu (not just $ signs).
- **Description:** written from the venue's own page: what it is, what's included, what's notable.
- **Location:** venue name, full street address, town and map coordinates, in the right area.
- Plus date and time, hours, website and official link.
If something still can't be found after a real search, that one field is left empty (never guessed), the report lists it under "Incomplete entries", and the next runs try again. Each run also goes back to finish up to 15 recent entries that are still missing a photo, price or address.

## 4. Places, Movies and Cheap movie Tuesday
- **Places** (the tab was called "Any day" before Dec 1, 2026): add 2–4 new places each week with confirmed hours, price and a typical-day crowd estimate. Idea sources include the DC Hotspots "DC Date Ideas (A–Z)" pages, Washingtonian's "50 Great Date Ideas" and the Date Nights DC hub.
- **Movies:** rebuild as the top 10 in theaters from last weekend's box office (Box Office Mojo, or The Numbers as backup), plus notable films opening in the next ~10 weeks. Each gets its Wikipedia poster and an estimated date it leaves theaters. Films in theaters show their US box office: last weekend's rank and gross, and the total so far.
- **Cheap movie Tuesday:** once a month, re-check each chain's Tuesday deal and holiday blackouts. That covers LOOK Dine-In, Landmark, Warehouse Cinemas, AMC, Regal, Paragon Founders Row, University Mall, Alamo and Cinemark, with theaters near Rockville, Bethesda and Tysons listed first.

## Map locations
Every new event, place and restaurant gets map coordinates from its street address, using the free U.S. Census address lookup (only public venue addresses are sent). They power "Make it a date: dinner nearby": in DC it only suggests restaurants within about a mile of the event, and in the suburbs only ones within about a 15-minute drive.

## 4b. The event paragraph
- Every new event gets a `why` paragraph, written with the humanizer rules: what it is plus a real case for going, each with its own shape, using only facts from the listing. It replaces the description on the site.
- No dates, weekdays or weather in it; the site adds a live note ("Tonight is its last night", "Rain is likely").

## 5. Photos
- Every event, place and movie needs a photo, with no Eventbrite flyer images.
- Wizards and Capitals games use the opponent's team logo.
- Up to 10 broken images get fixed each week.
- No image is used for two different events unless they are at the same venue (critique, Dec 1, 2026: a sponsor poster was reused on the wrong parade). Posters, flyers, sponsor art and text-heavy images get replaced.
- A wide banner photo with a blank side gets `ifocus:"right"` (or "left") so the card shows the photo part.
- **Every photo shows the real thing** (the user, Dec 7, 2026, after the Dupont Circle holiday market showed a generic fountain photo): the event itself or its exact venue, the place itself, the restaurant or its food, the menu item. Never the neighborhood, a nearby landmark, a skyline, stock art or another event. No real photo found = the venue's official image (letterboxed) or no photo, never a stand-in.
- **Saved copies (since Dec 10, 2026):** keep writing each photo's own address in `img`, exactly as before. After every push, GitHub copies any new photo onto the site (`photos` branch, `tools/save_photos.py`, run by `.github/workflows/photos.yml`), so it keeps showing even if the source site moves or deletes it. Photos it couldn't copy are listed in `failed.json` on the `photos` branch (most are sites that block downloads; a "404" there means the photo link is dead and needs replacing). Open listings and event pages show a "Photo:" credit line; Wikimedia Commons photos get their author and license automatically.
- **Photo check before every push:** `photo_check.py sheets` makes labelled contact sheets of every new or changed photo; each one is looked at, wrong ones are marked `bad` and replaced, then `okrest` records the rest. `photo_check.py status` has to show nothing bad or unreviewed.

## Instagram posts: no repeats
You asked on Dec 11, 2026 ("You shouldn't be recommending the same thing back to back") after the Kris Kringle Procession ran in the Dec 10 "$0 weekend" post and again in the next evening's carousel.
- When picking for a daily carousel or a daily mix post, skip anything already used in any post (carousel, mix or weekly roundup) dated in the last **7 days**, including posts still queued in `ig/`. Same event under a shorter name counts ("Eastport Lights Parade" = "Eastport Yacht Club Lights Parade"). The Sunday weekly roundup lists the whole week, so its picks only block the next **2 days**.
- Pick the next-best new item instead. If a day runs short, use fewer slides rather than a repeat.
- After building posts and before pushing, run `node tools/ig_repeats.js`. It must say "No repeats"; if it lists any, swap those picks and rebuild those posts. GitHub runs the same check after every push to `ig/` and texts the list on Telegram if something slips through (it shows as warnings on the run, not a failed run).

## 6. Check, publish and report
- Keep the calendar covering about 4 months ahead and drop past months.
- Update the "Checked" date in the footer.
- Add a line to the footer saying how many were added, like "December 3, 2026: 14 new events added." (Calendar) and "… 5 new restaurants added." (Restaurants). A script counts them, and older updates stay listed under "Earlier updates".
- Check for garbled accents (like "cafÃ©" instead of "café") and fix them.
- The plain list pages (`this-weekend/`, `free/`, and one folder per area such as `dc/` and `rockville-bethesda/`) and `sitemap.xml` are rebuilt from `index.html` by GitHub itself: the workflow in `.github/workflows/publish.yml` runs `node build-pages.js` after every push to `main` and every morning, then publishes the site. It never commits to the repository, so there is nothing to pull. Running `node build-pages.js` locally is optional and is a quick way to check the data loads; if it stops with an error, fix the data it names before pushing.
- **Page weight:** the same script prints the size of `index.html` and how many finished events are still in `ITEMS`. If it warns that `index.html` is over budget (500 KB gzipped), remove the finished events first. Visitors no longer download `index.html` as it is: when GitHub publishes, `tools/split-data.js` moves the listings into `data/core.json` (the next 14 days of events, plus restaurants, deals, drops, places and movies) and `data/later.json` (everything later), and the code into `app.js`. Keep editing the lists in `index.html` exactly as before; nothing in the nightly work changes.
- Make sure the page loads with no errors, then commit and push to GitHub. It never force-pushes, and it skips the commit if nothing changed.
- Report back with:
  - usage at the start and the end (also logged to usage-log.txt in the task folder)
  - a table of added events
  - what changed or was removed
  - anything skipped and why
  - per-area counts
  - whether the push worked

## Domain name ideas

Checked November 29, 2026 against the .com registry (Verisign RDAP): each name below had **no registration**, so it should be available to buy. That can change any time, so check with a registrar before deciding.

**Top picks**
- **dmvtonight.com**: matches the site's name, DMV Tonight (renamed Nov 30, 2026), and the "What should we do tonight?" headline
- **gotplansdmv.com**: friendly, and works as a question ("Got plans?")
- **datenightsdmv.com**: matches the site's old name, Date Nights in the DMV
- **dmvnightout.com**: clear and easy to say out loud

**Also available**
- dmvnights.com
- tonightindmv.com
- thedmvtonight.com
- nightoutdmv.com
- dmvgoingout.com / goingoutdmv.com
- dmvdatebook.com / datebookdmv.com
- dmvdatelist.com
- dmvdatehq.com
- districtdatenights.com
- capitaldatenights.com
- dmvevenings.com
- dmvweeknight.com
- dmvwhattodo.com
- dmvtogether.com
- dmvoutings.com
- plansdmv.com

**Already taken:** dmvdatenights.com, dmvdatenight.com, dmvweekend.com, dmvplans.com, dmvafterdark.com, whatsupdmv.com.

To use one, buy it at a registrar (for example Cloudflare or Porkbun, usually about $10–12 a year for a .com). Then add a `CNAME` file with the domain to the repo and set the custom domain in the repo's GitHub Pages settings. Also change the four `https://eseto9.github.io/DMVActivities/` addresses at the top of `index.html` (canonical, og:url, og:image and the WebSite tag) to the new domain, so shared links and previews use it.
