---
name: Flowstate
description: A calm, pinned workbench for personal goals, milestones, tasks, and daily plans.
colors:
  plaster: 'oklch(97.8% 0.004 250)'
  card-stock: 'oklch(94.5% 0.008 90)'
  studio-paper: '#f2f3f1'
  studio-card: '#e7e2d6'
  studio-cyan: '#0e7490'
  studio-tape: '#cbc7b8'
  canvas: 'oklch(99% 0.002 250)'
  canvas-raised: 'oklch(96.5% 0.003 250)'
  graphite: 'oklch(19% 0.02 250)'
  graphite-soft: 'oklch(32% 0.02 250)'
  steel: 'oklch(44% 0.02 250)'
  fog: 'oklch(52% 0.015 250)'
  line: 'oklch(84% 0.01 250)'
  line-soft: 'oklch(90% 0.008 250)'
  cyan: 'oklch(52% 0.12 200)'
  cyan-deep: 'oklch(45% 0.12 200)'
  cyan-wash: 'oklch(92% 0.04 200)'
  cyan-ink: 'oklch(98.5% 0.003 250)'
  cool: 'oklch(58% 0.1 255)'
  moss: 'oklch(52% 0.1 155)'
  ochre: 'oklch(52% 0.12 70)'
  terra: 'oklch(50% 0.16 25)'
typography:
  display:
    fontFamily: 'Archivo, system-ui, sans-serif'
    fontSize: 'clamp(2.9rem, 6vw, 5.25rem)'
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: '-0.055em'
  body:
    fontFamily: 'Archivo, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: '0'
  label:
    fontFamily: 'IBM Plex Mono, ui-monospace, monospace'
    fontSize: '0.8125rem'
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: '0'
rounded:
  sm: '4px'
  md: '6px'
  lg: '12px'
  pill: '999px'
spacing:
  xs: '8px'
  sm: '12px'
  md: '16px'
  lg: '24px'
  xl: '32px'
  2xl: '40px'
  3xl: '64px'
  4xl: '96px'
components:
  button-primary:
    backgroundColor: '{colors.cyan}'
    textColor: '{colors.cyan-ink}'
    typography: '{typography.body}'
    rounded: '{rounded.sm}'
    padding: '0 16px'
    height: '44px'
  button-secondary:
    backgroundColor: 'transparent'
    textColor: '{colors.graphite}'
    typography: '{typography.body}'
    rounded: '{rounded.sm}'
    padding: '0 16px'
    height: '44px'
  text-input:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.graphite}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '10px 16px'
    height: '44px'
  card:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.graphite}'
    typography: '{typography.body}'
    rounded: '{rounded.lg}'
    padding: '24px'
  app-nav:
    backgroundColor: '{colors.studio-paper}'
    textColor: '{colors.graphite-soft}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '0 12px'
    height: '44px'
---

# Design System: Flowstate

## Overview

**Creative North Star: "The Studio Wall"**

Flowstate is a personal execution system for one person's goals, milestones, tasks, and daily plan. The visual language treats the work like a focused studio review: cool plaster ground, graphite ink, card-stock panels, and a single cyan thread that connects the outcome to today. The interface is quiet and legible, with real product captures rather than invented marketing scenes. Density is moderate: enough structure to scan a goal or a day, enough restraint to keep the tool out of the way.

**Key Characteristics:**

- One accent, cyan, used for action and the single thread.
- Real product captures from the signed-in demo, not fabricated mockups.
- Sentence-case labels, measured figures, and no decorative status dots.
- Flat surfaces and hairline rules; depth comes from tonal layering, not glow.
- A Vercel-style left sidebar for the app and a calm pinned wall for the landing.

## Colors

The palette is a warm-neutral plaster ground with graphite ink and one cool cyan anchor. Card stock and raised canvas separate surfaces without adding a second accent.

### Primary

- **Cyan** (`{colors.cyan}`): the only action color. It marks primary buttons, the active sidebar item, the wall thread, and the progress fill. It never becomes a background wash for large areas.
- **Deep Cyan** (`{colors.cyan-deep}`): the pressed state for primary actions.
- **Cyan Ink** (`{colors.cyan-ink}`): near-paper text on cyan.

### Secondary

- **Cool** (`{colors.cool}`): the second series line in trend charts, kept distinct from cyan without becoming a surface accent.

### Neutral

- **Plaster** (`{colors.plaster}`): page ground.
- **Card Stock** (`{colors.card-stock}`): sidebar and footer ground.
- **Studio Paper** (`{colors.studio-paper}`): the landing wall, auth shell, and app page ground.
- **Studio Card** (`{colors.studio-card}`): the pinned auth intro and app panels; the landing's card stock.
- **Studio Cyan** (`{colors.studio-cyan}`): the landing's exact cyan for pins and wall accents.
- **Canvas** (`{colors.canvas}`): raised surfaces and inputs.
- **Canvas Raised** (`{colors.canvas-raised}`): quieter containers and list panels.
- **Graphite** (`{colors.graphite}`): primary text and brand marks.
- **Graphite Soft** (`{colors.graphite-soft}`): secondary navigation text.
- **Steel** (`{colors.steel}`): body copy.
- **Fog** (`{colors.fog}`): metadata and measured labels.
- **Line** (`{colors.line}`): hairline rules and borders.
- **Line Soft** (`{colors.line-soft}`): inner dividers.

### Status

- **Moss** (`{colors.moss}`): success and complete states.
- **Ochre** (`{colors.ochre}`): medium priority and warning states.
- **Terra** (`{colors.terra}`): high priority and errors.

### Named Rules

**The One Cyan Rule.** Cyan appears on actions, the active route, the thread, and progress. It never decorates a large surface or a second accent.

## Typography

**App Display/Body Font:** Archivo, variable, with system-ui fallback.
**App Label/Mono Font:** IBM Plex Mono 400/500/600, with ui-monospace fallback.
**Landing Display:** Archivo, variable, with system-ui fallback.
**Landing Accent:** Instrument Serif italic, used once.
**Landing Label/Mono:** IBM Plex Mono 400/500/600, with ui-monospace fallback.

**Character:** The product pairs Archivo with IBM Plex Mono: a strong-weight sans for headlines and a legible mono for measurements and small labels. The landing adds Instrument Serif italic for one phrase.

### Hierarchy

- **Landing display** (Archivo 800, clamp from 2.9rem to 5.25rem, 0.9 line-height, -0.055em tracking): the landing headline and wordmark.
- **Landing accent** (Instrument Serif italic 400, one phrase): the word "daily plan." only.
- **Landing label** (IBM Plex Mono 400/500/600, 0.8125rem, 1.4 line-height): measurements, counts, dates, and wall labels.
- **App display** (Archivo 800, 2.7rem, 1.02 line-height, -0.03em tracking): page titles.
- **App title** (600, 1.35rem, 1.25 line-height): card and panel headings.
- **App body** (400, 1rem, 1.55 line-height, 65-75ch measures): running prose and form copy.
- **App label** (400 IBM Plex Mono, 0.8125rem, 1.4 line-height): measurements, counts, and metadata.

### Named Rules

**The Two-Face Rule.** The product uses Archivo for display and body, and IBM Plex Mono for labels and measurements. Instrument Serif italic appears once, on the landing's "daily plan." accent. No face serves both roles.
**The One-Italic Rule.** Instrument Serif italic appears once, on the landing's "daily plan." accent. The app has no italic display.
**The Three-Weights Rule.** Use 400, 600, and 800 across the product. No fifth weight, no pseudo-bold.

## Layout

The product uses a 1280px capped container with 32px gutters. The app shell is a 280px fixed sidebar beside a fluid main column, with a 1400px main cap. The landing hero is a 16:10 paper stage: topbar, left headline and actions, a rotated pinned goal card with tape and progress, a far-right milestone stack, a bottom today strip, a cyan thread, and a dark Next bar. At 16/10 aspect or wider the stage fills the viewport; below 15/10 or 768px wide it reflows into a poster stack.

Below 1088px, the app sidebar becomes a 280px drawer and a sticky mobile bar appears. The landing reflows from the stage into stacked paper sections, then one column below 640px, where form grids and landing actions stack full-width. The shell uses 100svh for app heights and 100svh-aware page padding; no horizontal scroll is allowed from 320px to 1920px.

### Named Rules

**The Capture Wall Rule.** Real product captures carry the landing's proof. Do not replace them with a drawn dashboard or invented metrics.

## Elevation & Depth

The app is flat by default. Surfaces are separated by tonal shifts and 1px rules, not by colored shadows. A small offset shadow is allowed on app panels, goal cards, pinned captures, and the mobile menu; it is structural, not atmospheric. The landing stage adds one ambient radial light and a shared paper grain; those are lighting and material, not colored gradient washes. No glows, halos, blurred orbs, or secondary gradient washes.

### Shadow Vocabulary

- **Raised** (`0 1px 2px oklch(19% 0.02 250 / 0.08)`): resting capture and small lifted controls.
- **Pinned** (`0 10px 24px -22px oklch(19% 0.02 250 / 0.5)`): pinned captures and the mobile menu.

### Named Rules

**The Flat-By-Default Rule.** Resting app surfaces use borders and tonal fills. Shadow appears on pinned surfaces and floating overlays, never as elevation for its own sake.

## Shapes

Corners are small and functional: 1-2px for pins, tape, and the brand mark; 4px for controls and pills; 6px for compact controls and card faces; 12px for cards and captures. Pills are reserved for status and priority tags. Borders are 1px rules in the line color. Images are cropped to the capture frame with no decorative masks. The wall captures use straight rectangular frames and a small caption plate, not glossy cards.

### Named Rules

**The Quiet Corner Rule.** Radius stays small. A 12px card is the largest corner in the product.

## Components

### Buttons

- **Shape:** 4px radius, 44px height, 16px inline padding.
- **Primary:** cyan fill, cyan-ink text, 600 weight. Hover deepens to deep cyan; active presses down one pixel; disabled is 55% opacity with not-allowed cursor.
- **Secondary:** transparent fill, 1px line border, graphite text. Hover fills canvas. It is never a second filled primary.
- **Quiet:** transparent, no border, graphite-soft text; hover fills canvas. Used for inline actions and back links.
- **Focus:** a 2px cyan focus ring with 2px offset, instant.

### Cards / Containers

- **Shape:** 12px radius, 1px line border, canvas fill. Quiet panes use canvas-raised and 6px radius.
- **Internal padding:** 24px at desktop, 16px on narrow screens.
- **Depth:** flat at rest; a small shadow only on pinned captures.
- **Lists:** task rows use 1px top rules, no card nesting. The daily list panel is canvas-raised and borderless inside its pane.

### Inputs / Fields

- **Style:** 44px height, 10px 16px padding, 1px line-soft border, canvas fill, graphite text.
- **Focus:** cyan border plus a 2px cyan focus ring with 1px offset. Border width does not change.
- **Error / Disabled:** error uses terra text on a terra wash; disabled uses reduced opacity, not-allowed cursor, and the native disabled attribute.

### Navigation

- **App sidebar:** 280px paper-textured column with the shared paper grain, 44px row targets, 6px active radius with a cyan wash and no inset rule. Active label is graphite and 600. New-goal/new-task actions sit under a 13px mono "New" heading. On mobile, the sidebar becomes a fixed 280px drawer with a close control, backdrop, Escape close, and focus return to the menu button.
- **Marketing header:** an 88px plaster bar with the wordmark, four app links, and auth controls. The menu collapses below 896px. It is not sticky.

### Signature Component: The Capture Wall

The landing hero is a 16:10 paper stage. A rotated goal card sits upper right with tape, a three-segment progress fill, "1 of 3 milestones done," and a 30-day deadline. A far-right milestone tab stack carries done, in-progress, and not-started states. A bottom today strip shows a 0/3 count and three sample tasks. A cyan thread connects the card, stack, and strip, and a dark Next bar closes the stage. At 16/10 aspect or wider the stage fills the viewport; below 15/10 or 768px wide it reflows into a poster stack.

Below the stage, a card-stock grain band carries "How the pieces fit." and a four-column ruled board: Goal, Milestone, Task, and Daily plan. Each column opens with a short cyan tick and hairline rules; there are no index numbers. The wall is the landing's proof and never contains invented metrics.

## Do's and Don'ts

### Do:

- **Do** use one solid cyan anchor for action, active state, thread, and progress.
- **Do** show real captures from the signed-in demo, with captions and alt text that name the page.
- **Do** keep prose in 45-75ch and body copy at 16px/1.55.
- **Do** use sentence case, 400/600/800 weights, mono only for measurements, and the single Instrument Serif italic accent on the landing.
- **Do** keep app navigation in the left sidebar and landing navigation in the top bar.

### Don't:

- **Don't** use colored gradient washes, glows, halos, or decorative gradients. The landing stage may carry one ambient light falloff and a shared paper grain.
- **Don't** use pure black or pure white outside the token block.
- **Don't** use eyebrows, tracked caps, decorative status dots, glued arrows, or middle-dot meta.
- **Don't** show a built mock of a running product; use a real capture.
- **Don't** introduce a third typeface into the app or a second filled primary button.
