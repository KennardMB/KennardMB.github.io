---
name: Kennard Mahib Portfolio
description: Dark macOS Finder desk — browse the machine, not a template
colors:
  desk: "#2c2c2e"
  preview: "#1e1e1e"
  label: "rgba(255, 255, 255, 0.85)"
  secondary: "rgba(255, 255, 255, 0.55)"
  tertiary: "rgba(255, 255, 255, 0.25)"
  separator: "rgba(255, 255, 255, 0.1)"
  tree-line: "#565658"
  accent: "#0a84ff"
  accent-fill: "#0071e3"
  selection: "#0058d0"
  selection-inactive: "rgba(255, 255, 255, 0.1)"
  fill: "rgba(255, 255, 255, 0.1)"
  fill-hover: "rgba(255, 255, 255, 0.15)"
  focus-ring: "rgba(10, 132, 255, 0.5)"
typography:
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"Helvetica Neue\", system-ui, \"Segoe UI\", sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "-0.022em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"Helvetica Neue\", system-ui, \"Segoe UI\", sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.16667
    letterSpacing: "0.009em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"Helvetica Neue\", system-ui, \"Segoe UI\", sans-serif"
    fontSize: "1.75rem"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.024em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"Helvetica Neue\", system-ui, \"Segoe UI\", sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 590
    lineHeight: 1.125rem
rounded:
  row: "0.625rem"
  media: "0.625rem"
  push: "62.4375rem"
  content: "0.85rem"
spacing:
  pane: "clamp(18.75rem, 24vw, 22.5rem)"
  main-pad: "2.25rem 1.75rem 4rem 2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.accent-fill}"
    textColor: "#ffffff"
    rounded: "{rounded.push}"
    padding: "0 0.875rem"
    height: "2rem"
  button-secondary:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    rounded: "{rounded.push}"
    padding: "0 0.875rem"
    height: "2rem"
  tree-row-selected:
    backgroundColor: "{colors.selection}"
    textColor: "#ffffff"
    rounded: "{rounded.row}"
---

# Design System: Kennard Mahib Portfolio

## Overview

**Creative North Star: "Opening his machine"**

The public site is a dark-mode Finder desk, not a marketing landing page and not a costume OS. You open a folder, expand a tree, and read a preview — recognition through browsing. Atmosphere is a quiet MacBook desk: charcoal surfaces, real folder glyph, thin tree lines, SF system type.

Depth comes from tonal panes (desk vs preview) and soft drop-shadows on icons, not glass kits or docks. Motion is purposeful (folder Flip, fold, fade) and respects reduced motion without erasing state.

**Key Characteristics:**
- Dark-only Finder canvas (desk `#2C2C2E`, preview `#1E1E1E`)
- System San Francisco stack; rem-based fluid scale
- `systemBlue` for focus; darker fill blue for AA primary buttons
- Outline tree with SVG branch lines; preview / media / content panes

## Colors

macOS dark semantic colors as CSS variables in `app/globals.css`. One accent family; neutrals carry most of the UI.

### Primary
- **System Blue** (`#0a84ff`): focus rings, selection chrome, intentional accent — not decoration floods.
- **Accent Fill** (`#0071e3`): filled push buttons so white labels meet WCAG AA (~4.7:1).

### Neutral
- **Desk** (`#2c2c2e`): page canvas.
- **Preview** (`#1e1e1e`): detail / story panes.
- **Label / Secondary / Tertiary**: white at 85% / 55% / 25% opacity for hierarchy.
- **Tree line** (`#565658`): opaque branch strokes (avoids stacked translucency).

### Named Rules
**The Focus Accent Rule.** `#0A84FF` is for focus and selection signaling. Filled CTAs use `--accent-fill`, not decorative blue washes.

**The Desk Rule.** Not OLED pure black as the whole page; desk and preview stay distinct.

## Typography

**Display / Body Font:** San Francisco via `-apple-system`, `BlinkMacSystemFont`, SF Pro Text/Display fallbacks. Do not self-host SF Pro.

**Character:** System UI type — weight and opacity carry hierarchy more than size jumps.

### Hierarchy
- **Hero title** (1.5rem open / 1.75rem onboard, weight 400): stack under the folder; the name span inside is weight 590.
- **Content headline** (1.75rem, weight 650): story titles in the content pane.
- **Body** (1.0625rem, line-height 1.35): UI chrome and tree labels.
- **Story copy** (~0.9375rem, line-height ~1.45, secondary color): long reading in content blocks.
- **Meta / kind** (0.75–0.8125rem): preview information rows.

### Named Rules
**The System Face Rule.** No Inter, Geist, or decorative display faces on the public Finder.

## Layout

CSS grid Finder: main outline + optional media/content + preview. Pane width `clamp(18.75rem, 24vw, 22.5rem)`. Below 1023px, columns stack; media becomes a horizontal snap strip. Root `font-size` fluid from 100% at ≤1512px to 135% at 2560px.

## Elevation & Depth

Mostly flat tonal layering. Icon drop-shadows (`filter: drop-shadow`) give folder depth. Media header may use light backdrop blur. No multi-layer card shadows.

## Shapes

Generous row radius (~0.625rem), pill push buttons (full capsule), content hero ~0.85rem. Soft Mac control language — not sharp broadsheet, not oversized AI pills as decoration.

## Components

### Buttons (`.push-button`)
- **Shape:** Capsule (`border-radius: 62.4375rem`), min-height 2rem.
- **Primary:** `--accent-fill` + white; confirm before external new-tab opens.
- **Secondary:** `--fill` + label color.
- **Focus:** `--focus-ring` outline on `:focus-visible`.

### Outline tree
- **Role:** `tree` / `treeitem` with roving tabindex and Finder arrow-key model.
- **Selection:** accent when tree focused; inactive gray when not.
- **Disclosure:** ≥1.5rem hit target; expand/collapse also via ←/→.

### Preview / Media / Content panes
- Preview: sticky detail column with artwork, kind, summary, Information `dl`, actions.
- Media: scrolling figures/videos; lazy images; videos `preload="none"`.
- Content: wide story with hero, headline, optional CTA, text/image blocks.

## Do's and Don'ts

### Do:
- **Do** treat the first viewport as one Finder composition (folder + name onboard).
- **Do** keep desk/preview tokens and the real macOS folder glyph.
- **Do** prefer rem sizing so zoom and fluid root scale stay coherent.

### Don't:
- **Don't** add a dock, desktop wallpaper, Apple menu, or window traffic-lights chrome.
- **Don't** introduce a light theme or purple/black “AI portfolio” palette.
- **Don't** self-host SF Pro or swap the UI to Inter/Geist.
- **Don't** revive separate `/about` or `/work/*` marketing pages — content belongs in the tree.
