---
name: Flyer & Fork DMV
description: A hand-checked calendar of things to do around DC, Maryland and Virginia.
colors:
  stone: "#F1F4F2"
  surface: "#FFFFFF"
  ink: "#1D2125"
  muted: "#5F6368"
  line: "#DCE3DF"
  chip: "#E5EBE8"
  rock-creek-green: "#2E5B53"
  rock-creek-green-soft: "#E4ECE8"
  harvest-gold: "#946F31"
  harvest-gold-soft: "#F4EDDF"
  heart-red: "#B5473A"
  rain-blue: "#3F6283"
  rain-blue-soft: "#E6ECF2"
  warn-red: "#9A3F30"
  warn-red-soft: "#F5E6E2"
  on-accent: "#FFFFFF"
  night-paper: "#111416"
  night-surface: "#181C1F"
  night-ink: "#ECE9E2"
  night-rock-creek-green: "#8DBDB1"
  night-harvest-gold: "#D2AE6E"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 6.6vw, 4.4rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, sans-serif"
    fontSize: "clamp(1.6rem, 4vw, 2.1rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, Public Sans, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.55
  logo:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "21px"
    fontWeight: 400
  label:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.7rem"
    fontWeight: 600
    letterSpacing: "0.1em"
rounded:
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  pill: "999px"
  round: "50%"
spacing:
  gutter-phone: "20px"
  gutter-desktop: "40px"
  grid-gap: "20px"
  card-pad: "14px"
  container: "1200px"
components:
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stone}"
    rounded: "{rounded.pill}"
  chip-free-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.rock-creek-green}"
    rounded: "{rounded.pill}"
  tab-switcher:
    backgroundColor: "{colors.chip}"
    textColor: "{colors.muted}"
    rounded: "{rounded.lg}"
    padding: "3px"
  tab-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "7px 16px"
  event-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
  price-tag:
    backgroundColor: "{colors.chip}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  price-tag-free:
    backgroundColor: "{colors.rock-creek-green-soft}"
    textColor: "{colors.rock-creek-green}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  icon-button-round:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.round}"
    size: "38px"
  search-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 110px 12px 42px"
---

# Design System: Flyer & Fork DMV

## Overview

**Creative North Star: "The Evening Planner"**

Flyer & Fork DMV looks like a calm, well-kept planner for going out. Each listing has been checked by hand, and the page should feel that way: cool stone, quiet lines, and a single deep green that marks what matters. Bold Bricolage Grotesque headlines give it a confident, local voice, while Public Sans (designed by the US government in DC) keeps times, prices and places easy to scan. Photos of real places do the exciting work, so the chrome around them stays quiet.

Content is dense, but the page should never feel crowded. Cards sit in a loose grid with generous gaps. Category, price and status are carried by small soft tags rather than loud color. Light and dark themes are equal citizens, and every token has a dark-mode pair.

**Key Characteristics:**
- Cool stone (a pale grey-green drawn from Rock Creek Green) with white cards in light mode; near-black blue-grey in dark mode.
- One main accent, Rock Creek Green, used for selection, "Free" and links into actions.
- Harvest Gold is kept for dates and time-sensitive labels.
- Heavy upright grotesque for headings, Public Sans for everything you read or tap. No italics.
- Soft, tactile cards with rounded corners that lift slightly on hover.
- Real photos, never cropped through text.

## Colors

A cool stone neutral base, with one green accent and a small set of meaning-carrying tints.

### Primary
- **Rock Creek Green** (#2E5B53; dark #8DBDB1): the brand accent. It's used for the word "tonight?" in the hero, the Free toggle when on, focus rings, "Make a night of it" panels (on its soft tint #E4ECE8) and hover borders on suggestion cards.

### Secondary
- **Harvest Gold** (#946F31; dark #D2AE6E): dates and time labels on Coming up cards, and estimated prices (dashed border on its soft tint #F4EDDF).

### Tertiary
- **Heart Red** (#B5473A): saved/hearted state only.
- **Rain Blue** (#3F6283, soft #E6ECF2): forecast and rain notes.
- **Warn Red** (#9A3F30, soft #F5E6E2): last day, closing and closed states.

### Neutral
- **Stone** (#F1F4F2): page background, a pale grey-green from the brand green.
- **Surface** (#FFFFFF): cards, inputs, active tab.
- **Ink** (#1D2125): text and the selected chip fill.
- **Muted** (#5F6368): secondary text, lede, metadata.
- **Line** (#DCE3DF): hairline borders and dividers.
- **Chip** (#E5EBE8): resting fill for tags, price pills and the tab switcher.

### Named Rules
**The One Green Rule.** Rock Creek Green is the only brand color for interaction. New features reuse it instead of adding a new accent.

**The Meaning-Only Tint Rule.** Gold, red and blue tints each carry a single meaning (time, warning/saved, weather). Don't use them as decoration.

**The Paired Theme Rule.** Every new color ships with a dark-mode value in the same `:root` block, set under both `prefers-color-scheme: dark` and `[data-theme="dark"]`.

## Typography

**Display Font:** Bricolage Grotesque (with Public Sans)
**Body Font:** Public Sans (with ui-sans-serif, system-ui, Segoe UI)
**Logo lettering:** Instrument Serif, only inside the calendar-page brand mark.

**Character:** A heavy, slightly quirky grotesque for a confident going-out voice, paired with a sturdy civic sans that does the work.

### Hierarchy
- **Display** (800, clamp(2.5rem–4.4rem), 0.98, -0.035em): the hero question only, with "tonight?" in Rock Creek Green, upright.
- **Headline** (400, clamp(1.7rem–2.3rem), 1): month and section titles in the calendar head.
- **Title** (700 display, 1.15rem, 1.1): panel and section-preview titles such as "Make a night of it" and "Newest openings". Card titles in lists use Public Sans 600.
- **Body** (400, 15.5px, 1.55): all reading text. Ledes are capped at 36em.
- **Label** (600, 0.7–0.8rem, 0.1–0.14em tracking, uppercase): dates on cards and small section markers.

### Named Rules
**The Display Is for Headings Rule.** Bricolage Grotesque never appears in buttons, tags, metadata or body copy.

**The Upright Rule.** No italic display type; emphasis comes from color or weight.

## Layout

The layout is a single column inside a 1200px container. Side gutters are 20px on phones and 40px from 900px up. The top bar is sticky and translucent (86% stone with a 14px blur). Events flow in an auto-fill grid of cards, min 230px wide on desktop with 20px gaps. The Coming up row is a horizontal scroll strip of 196–240px cards that snap. Breakpoints in use: 360, 560, 640, 760 and 900px. At 640px and below, the brand wordmark hides and the tab switcher stretches to fill the bar. The page respects safe-area insets and `prefers-reduced-motion`.

## Elevation & Depth

The system is mostly flat, with light ambient shadows that respond to interaction. At rest, cards rely on a 1px Line border. Hovering lifts a card 2px and gives it the large shadow. The translucent blurred top bar and the glass calendar head add depth through blur rather than shadow.

### Shadow Vocabulary
- **Ambient** (`0 1px 2px rgba(20,24,28,.04), 0 6px 20px -10px rgba(20,24,28,.12)`): subtle resting lift where needed.
- **Lifted** (`0 2px 4px rgba(20,24,28,.04), 0 18px 40px -18px rgba(20,24,28,.22)`): card hover.
- Dark mode uses the same shapes in pure black at .3/.5/.7.

### Named Rules
**The Lift-on-Touch Rule.** Surfaces rest on borders. A shadow appears only as a response to hover or focus, paired with a 2px rise.

## Shapes

Gently rounded throughout, and the radius grows with the size of the element:
- tags: 6px;
- small controls and thumbnails: 8–10px;
- inputs, panels and the tab switcher: 12px;
- cards: 14px.

Filter chips are full pills, and navigation arrows and the heart button are circles. Photos inside cards fill edge to edge at 3:2, with their corners clipped by the card.

## Components

### Buttons
- **Shape:** circular icon buttons (38px) for prev/next, rounded 11px squares (40px) for the Instagram link.
- **Default:** Surface fill, Line border, Ink icon.
- **Hover / Focus:** the border darkens to Ink, or turns Rock Creek Green on the Instagram link with its soft tint. Disabled buttons drop to 30% opacity.

### Chips
- **Style:** pill, Surface fill, 1px Line border, 0.85rem 500 Public Sans.
- **State:** selected chips invert to an Ink fill with Stone text. The Free toggle keeps a Surface fill and switches to a green border and green text.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** Surface, 1px Line border, overflow clipped.
- **Shadow Strategy:** Lift-on-Touch (see Elevation).
- **Internal Padding:** 14px text inset below a full-bleed 3:2 photo. A heart button sits in a blurred circle at the top right.

### Inputs / Fields
- **Style:** 12px radius, Surface fill, Line border, a 42px left inset for the search icon, and a live result count on the right in green.
- **Focus:** green border plus a 3px soft-green ring.

### Navigation
- **Style:** a segmented tab switcher (Calendar, Restaurants, Places, Movies) on a Chip-colored track. The active tab is a raised Surface segment with a hairline ring. It sits in the sticky translucent top bar next to the brand mark.

### Price tag (signature)
- A small 6px-radius pill. Neutral Chip fill for a paid price, soft green and bold for **Free**, and soft gold with a dashed border for estimates.

### Tonight picks row (signature)
- The hero's answer to its own question. A Tonight / This weekend switch (Tonight becomes Tomorrow after 9 PM) with the muted date beside it; no separate heading. Below it, the day's top 3 picks as horizontal cards: a 76px rounded photo, then title, town · time, and a price tag. Three across on laptop, stacked on phone. A green underlined "See everything" link selects that day. This row replaces the old "Our picks" block.

### Activity badge
- A decorative cycling illustration (Rock Creek Green disc, gold ring) to the right of the headline: activities on Calendar, food on Restaurants. No caption. It is the only element in the hero that changes on its own (60 s ring spin, 6 s cross-fade); the footer "Pause animations" link stops it. Not interactive, never off-palette.

### DC skyline (signature)
- A very pale, full-bleed DC skyline behind the hero headline and intro (faded out at the top, ending just above the filters): Georgetown rowhouses, Key Bridge arches, the Smithsonian Castle, the Lincoln Memorial, the Washington Monument with its two red aircraft lights, the Capitol, the Old Post Office clock tower, the Jefferson Memorial, Nationals Park lights and the National Cathedral towers. Fills use the --sk-b tokens, pale enough that text over it keeps full contrast. After sunset in DC (computed from the date) some windows, the stadium lamps and the clock face glow warm, and the Monument lights turn red. No animation. This skyline is the one approved exception to the no-domes/obelisks rule (user, 2026-12-01).

### Motion
- Follows the animate skill (Emil Kowalski): curve tokens --ease-out cubic-bezier(0.23,1,0.32,1), --ease-in-out cubic-bezier(0.77,0,0.175,1), --ease-drawer cubic-bezier(0.32,0.72,0,1); no one-off curves, no ease-in, no transition:all. UI motion stays under 300 ms: tab/picks swap 220 ms (cards staggered 45 ms), open card 250 ms, buttons press to scale(.97) over 160 ms, heart menu 200 ms from its corner, month calendar 250 ms with its backdrop, toast and back pill 400 ms ease from the bottom. Hover lifts only on a real mouse ((hover:hover) and (pointer:fine)). Reduce-motion keeps opacity fades only; the footer "Pause animations" stops everything.

### Make a night of it panel (signature)
- A soft-green panel with a display-face title. Inside are small Surface suggestion cards with a 52px rounded photo, whose border turns green on hover.

## Do's and Don'ts

### Do:
- **Do** use Rock Creek Green (#2E5B53) as the single interaction accent, with its soft tint for fills.
- **Do** give every new color a dark-mode pair in both dark-theme blocks.
- **Do** show real photos that never crop text: fill the frame when the crop is small; otherwise letterbox (small row thumbnails on a soft blurred copy, large images on a flat tint). Items without a photo get a quiet tinted tile with a small calendar mark, never clip-art.
- **Do** keep cards at a 14px radius with a 1px Line border, lifting 2px on hover.
- **Do** use Harvest Gold only for dates and time-sensitive labels.

### Don't:
- **Don't** use logos or promotional art as card images.
- **Don't** use obelisks, monuments, domes or crescents in the brand mark, icons, badge art or any other decorative graphic. The one exception is the DC skyline behind the hero (user, 2026-12-01). Never crescents anywhere.
- **Don't** put the display face in buttons, tags or body copy, and don't set any heading in italics.
- **Don't** go back to a cream or beige page background.
- **Don't** add a second interaction accent color.

## Map look (the default since Dec 6, 2026)

Everything above describes the classic look (`?look=classic`), which stays exactly as it is. The map look (`body.look-map`) has its own daytime theme. Its values live once, in the `body.look-map{...}` variable block in index.html; phone.js keeps only phone sizes. Four rules apply at every width:

- **Layers.** Page `--bg` #E7ECD4 (sage), lines `--line` #D2D5B8, cards cream-white `--surface` #FFFDF5 with **no outline**, resting on the shadow `--phlift` (`0 1px 2px rgba(40,50,20,.07), 0 8px 18px -10px rgba(40,50,20,.3)`); on a mouse, hover gives the larger lift shadow. Switch tracks are `--phtrack` #D6DCC0.
- **Photo fill.** A photo that can't fill its frame sits on a blurred copy of itself (`photoFill` in phone.js), never on blank bars. Open items show the photo whole.
- **Colour jobs.** Navy (`--ink` #0E1A30) = switched on, selected, links (`--blossom` and `--river` are set to navy). Brick #A33C26 = the brand word and the tab you are on. Green #2D6A3E = Free and Top pick only.
- **Two control shapes.** Every segmented switch is a full-pill `--phtrack` track with a navy selected pill. Every single-button control is one chip: full pill, `--surface` fill, 1px `--line` border (44px tall on phones).

The Calendar map (`#mapHero`, map.js) keeps the colours it was drawn with: `#mapHero` pins `--bg` #F3F5E4, `--line` #DDD2B0 and `--blossom`/`--river` #2D6A3E, so the theme never reaches it.

**Headlines (map look).** No round sticker (the activity badge) on any tab. Menu drops, Places, Movies and Saved share one headline ("Your saved **plans**": only the last word in brick): Caprasimo at the same size, left edge and top spacing (40px under the bar on desktop and tablet), one subtitle line (shorter map-look wording in `HERO[v][3]`, no "DMV Tonight." prefix), and the first row 42px under the subtitle. The Restaurants panel's headline is the same size. The pale skyline stays behind them.

On phones, Places, Movies and Saved show only the compact headline (no subtitle, sticker or skyline), with the filters, list or empty-state card right under it.

**Badges (map look).** A card shows at most one filled badge, chosen in this order: Top pick (green); then urgency (Last day / Today only, Closes Sunday / Closes in N days; pink); then Often sells out (pink); then New (amber). The others in that set stay hidden, as before; a date (Thru, New Dec 2, Until Dec 12) shows as plain text when none of them applies. The price tag is plain text on the meta line: price in ink 600, Free in green 700 with no background, an estimate as plain text starting "Est.". Items on the meta line are separated by a middle dot that never starts a line. Nothing under 12px. Open items keep the fuller set.

**Footer (map look).** Three labelled groups (small uppercase muted labels): **Browse by area** (the area links), **About** (the tab's note, Send us an event, the Instagram line, All updates) and **Display** (Pause animations, the look switch). From 1180px the area links sit on one row; narrower, they wrap. On desktop and tablet About and Display sit side by side with their last lines on one baseline, so All updates, Pause animations and the look switch read as one line. Phones stack the groups. The Calendar leaves out the footer's Instagram line, since the Follow card is right above. The classic look keeps its old footer.

**Phone tabs (map look).** Every tab opens with its headline. On Restaurants and Menu drops the New restaurants / Menu drops switch sits right under the headline. Places has one row: the area picker plus a Filters chip. Free only and the kinds of place sit in the Filters sheet (Clear all / Show places), and an active filter shows on the chip as "Filters � N", filled navy.
