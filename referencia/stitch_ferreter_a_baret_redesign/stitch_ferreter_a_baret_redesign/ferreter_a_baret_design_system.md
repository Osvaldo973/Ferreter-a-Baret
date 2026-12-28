---
name: "Ferretería Baret — Workshop Cobalt"
description: "Industrial-grade, trustworthy hardware and construction retail design system built on deep cobalt blue, safety amber accents, and crisp off-white surfaces."
---

## Overview

Ferretería Baret's design system balances rugged hardware utility with clean, modern retail clarity. Built for contractors, plumbers, and homeowners in Santo Domingo Este, the interface feels organized, dependable, and fast to scan—replacing generic dark gradients with crisp off-white surfaces, high-contrast architectural cobalt, and unmistakable safety-orange calls to action for offers and quotes.

## Colors

The palette pairs **Workshop Cobalt** (`#00324B` / `#1B4965`) as the primary anchor of trust and technical authority with **Safety Amber** (`#9A4600` / `#FC8634`) reserved for offers, urgent badges, and high-priority actions. Surfaces step cleanly from cool alabaster (`#F7F9FC`) to pure white product cards (`#FFFFFF`) and subtle slate containers (`#ECEEF1`).

```yaml
colors:
  primary: "#00324B"
  on-primary: "#FFFFFF"
  primary-container: "#1B4965"
  on-primary-container: "#E5F2FF"
  secondary: "#9A4600"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFEDE5"
  on-secondary-container: "#532200"
  tertiary: "#452900"
  on-tertiary: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  success: "#146C2E"
  on-success: "#FFFFFF"
  success-container: "#D3F2D9"
  on-success-container: "#0B461C"
  background: "#F7F9FC"
  on-background: "#191C1E"
  surface: "#F7F9FC"
  surface-dim: "#D8DADD"
  surface-bright: "#FFFFFF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F2F4F7"
  surface-container: "#ECEEF1"
  surface-container-high: "#E6E8EB"
  surface-container-highest: "#E0E3E6"
  on-surface: "#191C1E"
  surface-variant: "#DEE3EA"
  on-surface-variant: "#41474D"
  outline: "#72787E"
  outline-variant: "#C1C7CE"
  inverse-surface: "#101E28"
  inverse-on-surface: "#EFF1F4"
  inverse-primary: "#A1CCED"
```

## Typography

**Barlow Condensed** delivers bold, hardware-catalog authority for display and section headlines. **Commissioner** provides crisp, high-legibility humanist sans-serif copy for product names, navigation, and descriptions. **Spline Sans Mono** renders prices, SKUs, and phone numbers with clean tabular alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Barlow Condensed"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Commissioner"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Spline Sans Mono"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The desktop layout uses a **12-column Fixed-Max-Width Grid** (`max-w-7xl` / `1280px`) with `24px` page margins and `24px` column gutters, collapsing cleanly to single-column stacks on mobile. A strict `4px` / `8px` spacing scale separates internal component padding from generous `48px`–`64px` section rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  section-lg: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** paired with **crisp 1px hairline borders** (`outline-variant`) rather than heavy drop shadows. Product cards sit on pure `#FFFFFF` (`surface-container-lowest`) over `#F7F9FC` (`surface`), gaining a subtle cobalt border highlight on hover. Sticky navigation and floating drawers use clean elevation without glassmorphism blur.

## Shapes

**Crisp Industrial** geometry: `8px` radius on product and feature cards, `6px` on buttons and form inputs, `4px` on offer/category badges, and `9999px` on category filter pills and cart count indicators.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and mechanical—never floaty. Button and card hover states respond within `150ms` using `ease-out`, while drawers and modals enter in `220ms` with a crisp deceleration curve. No infinite decorative animations or scroll-blocking opacity traps.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, knowledgeable, and neighborly—like an experienced hardware counter specialist in Santo Domingo Este. Clear Spanish copy without corporate buzzwords.
- **Capitalisation:** Sentence case for headings, descriptions, and buttons; uppercase only for compact `label-sm` category tags (`PLOMERÍA`, `HERRAMIENTAS`, `PINTURAS`, `OFERTA`).
- **Button and action labels:** Concrete action verbs (`Añadir al carrito`, `Ver catálogo`, `Cotizar por WhatsApp`, `Solicitar factura`).
- **Numbers & currency:** Tabular monospace figures with `$` and two decimals (`$99.00`, `$120.00`), plus clear local phone formatting `(809) 598-8068`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
