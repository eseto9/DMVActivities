---
name: DMV Tonight
description: A hand-checked calendar of things to do around DC, Maryland and Virginia.
colors:
  paper: "#F6F4EF"
  surface: "#FFFFFF"
  ink: "#1D2125"
  muted: "#6A6E73"
  line: "#E5E1D8"
  chip: "#EFECE5"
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
    fontFamily: "Instrument Serif, Georgia, Times New Roman, serif"
    fontSize: "clamp(2.6rem, 7.2vw, 4.8rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "Instrument Serif, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.7rem, 4.4vw, 2.3rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.1
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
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
    textColor: "{colors.paper}"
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

# Design System: DMV Tonight

## Overview

**Creative North Star: "The Evening Planner"**

DMV Tonight looks like a calm, well-kept planner for going out. Each listing has been checked by hand, and the page should feel that way: warm paper, quiet lines, and a single deep green that marks what matters. The serif headlines lend a little evening elegance, while the Inter body keeps times, prices and places easy to scan. Photos of real places do the exciting work, so the chrome around them stays quiet.

Content is dense, but the page should never feel crowded. Cards sit in a loose grid with generous gaps. Category, price and status are carried by small soft tags rather than loud color. Light and dark themes are equal citizens, and every token has a dark-mode pair.

**Key Characteristics:**
- Warm off-white paper with white cards in light mode; near-black blue-grey in dark mode.
- One main accent, Rock Creek Green, used for selection, "Free" and links into actions.
- Harvest Gold is kept for dates and time-sensitive labels.
- Serif for headings, sans for everything you read or tap.
- Soft, tactile cards with rounded corners that lift slightly on hover.
- Real photos, never cropped through text.

## Colors

A warm paper neutral base, with one green accent and a small set of meaning-carrying tints.

### Primary
- **Rock Creek Green** (#2E5B53; dark #8DBDB1): the brand accent. It's used for the italic word in the hero, the Free toggle when on, focus rings, "Make it a date" panels (on its soft tint #E4ECE8) and hover borders on suggestion cards.

### Secondary
- **Harvest Gold** (#946F31; dark #D2AE6E): dates and time labels on Coming up cards, and estimated prices (dashed border on its soft tint #F4EDDF).

### Tertiary
- **Heart Red** (#B5473A): saved/hearted state only.
- **Rain Blue** (#3F6283, soft #E6ECF2): forecast and rain notes.
- **Warn Red** (#9A3F30, soft #F5E6E2): last day, closing and closed states.

### Neutral
- **Paper** (#F6F4EF): page background.
- **Surface** (#FFFFFF): cards, inputs, active tab.
- **Ink** (#1D2125): text and the selected chip fill.
- **Muted** (#6A6E73): secondary text, lede, metadata.
- **Line** (#E5E1D8): hairline borders and dividers.
- **Chip** (#EFECE5): resting fill for tags, price pills and the tab switcher.

### Named Rules
**The One Green Rule.** Rock Creek Green is the only brand color for interaction. New features reuse it instead of adding a new accent.

**The Meaning-Only Tint Rule.** Gold, red and blue tints each carry a single meaning (time, warning/saved, weather). Don't use them as decoration.

**The Paired Theme Rule.** Every new color ships with a dark-mode value in the same `:root` block, set under both `prefers-color-scheme: dark` and `[data-theme="dark"]`.

## Typography

**Display Font:** Instrument Serif (with Georgia, Times New Roman)
**Body Font:** Inter (with ui-sans-serif, system-ui, Segoe UI)

**Character:** A soft, slightly literary serif paired with a neutral, highly legible sans. The serif sets the evening mood, and the sans does the work.

### Hierarchy
- **Display** (400, clamp(2.6rem–4.8rem), 1.02): the hero question only, with one italic word in Rock Creek Green.
- **Headline** (400, clamp(1.7rem–2.3rem), 1): month and section titles in the calendar head.
- **Title** (400 serif, 1.25rem, 1.1): panel titles such as "Make it a date".
- **Body** (400, 15.5px, 1.55): all reading text. Ledes are capped at 36em.
- **Label** (600, 0.7–0.8rem, 0.1–0.14em tracking, uppercase): dates on cards and small section markers.

### Named Rules
**The Serif Is for Headings Rule.** Instrument Serif never appears in buttons, tags, metadata or body copy.

## Layout

The layout is a single column inside a 1200px container. Side gutters are 20px on phones and 40px from 900px up. The top bar is sticky and translucent (86% paper with a 14px blur). Events flow in an auto-fill grid of cards, min 230px wide on desktop with 20px gaps. The Coming up row is a horizontal scroll strip of 196–240px cards that snap. Breakpoints in use: 360, 560, 640, 760 and 900px. At 640px and below, the brand wordmark hides and the tab switcher stretches to fill the bar. The page respects safe-area insets and `prefers-reduced-motion`.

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
- **Style:** pill, Surface fill, 1px Line border, 0.85rem 500 Inter.
- **State:** selected chips invert to an Ink fill with Paper text. The Free toggle keeps a Surface fill and switches to a green border and green text.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** Surface, 1px Line border, overflow clipped.
- **Shadow Strategy:** Lift-on-Touch (see Elevation).
- **Internal Padding:** 14px text inset below a full-bleed 3:2 photo. A heart button sits in a blurred circle at the top right.

### Inputs / Fields
- **Style:** 12px radius, Surface fill, Line border, a 42px left inset for the search icon, and a live result count on the right in green.
- **Focus:** green border plus a 3px soft-green ring.

### Navigation
- **Style:** a segmented tab switcher (Calendar, Restaurants, Any day, Movies) on a Chip-colored track. The active tab is a raised Surface segment with a hairline ring. It sits in the sticky translucent top bar next to the brand mark.

### Price tag (signature)
- A small 6px-radius pill. Neutral Chip fill for a paid price, soft green and bold for **Free**, and soft gold with a dashed border for estimates.

### Tonight picks row (signature)
- The hero's answer to its own question: a serif "Tonight" heading (or "Tomorrow" after 9 PM, with the reason in the muted date line). Below it, the day's top 3 picks as horizontal cards: a 76px rounded photo, then title, town · time, and a price tag. Three across on laptop, stacked on phone. A green underlined "See everything" link selects that day. This row replaces the old "Our picks" block.

### Activity badge
- A decorative cycling illustration (Rock Creek Green disc, gold ring) to the right of the headline and intro. Motion is limited to a slow 60 s ring spin and a 6 s cross-fade. It has a pause button on its corner. It is not interactive and never uses off-palette colors.

### Make it a date panel (signature)
- A soft-green panel with a serif title. Inside are small Surface suggestion cards with a 52px rounded photo, whose border turns green on hover.

## Do's and Don'ts

### Do:
- **Do** use Rock Creek Green (#2E5B53) as the single interaction accent, with its soft tint for fills.
- **Do** give every new color a dark-mode pair in both dark-theme blocks.
- **Do** show real photos at 3:2 that never crop text: fill the frame when the crop is small, otherwise letterbox on a blurred copy.
- **Do** keep cards at a 14px radius with a 1px Line border, lifting 2px on hover.
- **Do** use Harvest Gold only for dates and time-sensitive labels.

### Don't:
- **Don't** use logos or promotional art as card images.
- **Don't** use obelisks, monuments, domes or crescents in any brand or decorative graphic.
- **Don't** put Instrument Serif in buttons, tags or body copy.
- **Don't** add a second interaction accent color.
