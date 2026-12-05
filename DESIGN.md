---
name: Fitium
description: Gym management app — "Terminal verde": electric green on charcoal, dark by default.
colors:
  primary: "#4ade80"
  primary-dark: "#6ee28f"
  primary-foreground: "#052e16"
  primary-foreground-dark: "#0b1a10"
  primary-edge: "#1f9d4f"
  secondary: "#dcfce7"
  secondary-dark: "#1d3a28"
  secondary-foreground: "#166534"
  secondary-foreground-dark: "#8ff0aa"
  accent: "#e7f6ec"
  accent-dark: "#213328"
  highlight: "#a21caf"
  highlight-dark: "#f472f6"
  background: "#f5f6f3"
  background-dark: "#16181d"
  card: "#ffffff"
  card-dark: "#1f2229"
  popover-dark: "#262a32"
  foreground: "#17191c"
  foreground-dark: "#e8eaed"
  muted: "#eceee9"
  muted-dark: "#2a2e36"
  muted-foreground: "#5c6166"
  muted-foreground-dark: "#9ea3ad"
  border: "#e3e5df"
  border-dark: "#2c3038"
  input: "#868b84"
  input-dark: "#6b717c"
  ring: "#16a34a"
  ring-dark: "#6ee28f"
  destructive: "#c42316"
  destructive-dark: "#ff8a80"
  success: "#126e36"
  success-dark: "#5ee0a0"
  warning: "#b26a00"
  warning-dark: "#f5b84d"
  info: "#1d4ed8"
  info-dark: "#7bb0ff"
typography:
  page-title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  body:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  figure:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
rounded:
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  control-gap: "8px"
  group-gap: "24px"
  page-x: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.xl}"
    height: "40px"
    padding: "0 16px"
  button-primary-touch:
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.xl}"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.full}"
    height: "36px"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.2xl}"
---

# Fitium design system — "Terminal verde"

## Overview

An operating tool for a gym owner who does everything alone, from the front-desk PC and from the phone. The look borrows from HTTPie's terminal world: electric green on charcoal, crisp surfaces, nothing decorative. Dark is the default; light mode is equally finished. Brand lives in precision: one green action per screen, green focus, green active state, everything else neutral.

## Colors

Restrained strategy: tinted neutrals plus one brand green.

- **Primary green** (`#4ade80` light / `#6ee28f` dark) is the solid fill of the single main action. Text on it is near-black green ink, never white. In light mode it carries a 1px `primary-edge` border so its outline reaches 3:1.
- **Secondary green** (soft tint) marks the active nav item, alternative actions and plan badges.
- **Accent** tints icon chips, avatars and the logo.
- **Highlight pink** is a rare detail: at most one per view (a rising figure, a marker). Never a fill.
- **Green is never body text in light mode** (`text-primary` fails contrast on white). Green text uses `accent-foreground`.
- Semantic states (`success`, `warning`, `destructive`, `info`) keep their own hues; every state badge also carries text.

## Typography

System UI stack only: it should feel native to the desktop and phone. Weights 400, 500, 600 (no bold). Figures, dates, money and badges use tabular numerals. Page title 30px semibold, tight tracking; body 14px with relaxed line height.

## Layout

Floating header with the nav, content column `max-w-6xl` with 24px side padding. Mobile-first: the nav scrolls horizontally inside its own row; dialogs and forms stack to one column at 390px.

## Elevation & Depth

Depth by tone, not lines: cards are `card` on `background` with a near-invisible ring (`ring-black/[0.03]`, `ring-white/[0.04]`) and `shadow-sm`. Dialogs and popovers use `shadow-lg`. No colored glows, no hard offset shadows.

## Shapes

`--radius: 0.5rem`. Controls `rounded-xl` (12px), cards and dialogs `rounded-2xl` (16px), nav items, pills, avatars and icon buttons fully round.

## Components

- **Button**: `default` = the green main action (one per view); `secondary` = soft green; `outline` and `ghost` neutral; `destructive` red. 40px tall, 44px on touch screens (`pointer-coarse`). Press moves 1px down; focus shows a green 3px ring.
- **Navigation**: active item is a soft-green pill with semibold text; inactive items are muted text with a neutral hover.
- **SubmitButton** defaults to the green main action and shows a spinner with "Guardando…" while pending.
- **Theme**: `fitium-theme` in localStorage; anything other than `"light"` means dark.

## Do's and Don'ts

- Do keep exactly one solid green element that acts per view.
- Do pair every color state with words or an icon.
- Don't bring back gradients, glow, or neon edges.
- Don't use `text-primary` for text, or pink as a fill.
- Don't hardcode colors; every color is a token in `src/index.css`.
