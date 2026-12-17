# DESIGN.md – servisbojlera.net homepage (extracted, not redesigned)

Source: computed styles via Playwright (`references/metrics.json`) + theme CSS (`css/style.css`, Genesis "News Pro" 3.2.2).

## Colors
| Token | Value | Use |
|---|---|---|
| page-bg | `rgb(246,245,242)` #f6f5f2 | body |
| surface | `#ffffff` | header, content cards |
| text | `rgb(102,102,102)` #666 | body copy, site title |
| heading | `#000` | h1–h3, nav links |
| link | `rgb(255,0,0)` #f00 | default content links |
| footer-bg / text | `#000` / `#999` | site footer |

## Typography
- Family: **Raleway**, sans-serif (weights 400, 700; Google Fonts, stored locally in `fonts/`, `css/google-fonts.css`).
- Body 16px / 26px, 400, #666.
- Logo/site-title block: 48px / 48px, 700, uppercase (image logo `img/servis-bojlera-bez-beline.png` is used).
- h1 / .entry-title: 36px/36px 700 (mobile 26px/26px). h2: 30/36 700. h3: 24/28.8 700.
- Nav links: 12px/18px, 700, uppercase, #000.
- Footer: 14px / 22.75px, #999.

## Layout & spacing
- Genesis layout: `.site-container` full width; wrap max ~1200px; header/content width 1138px at 1440 viewport.
- Header: white; title-area 300px wide with 40px left padding (desktop); mobile padding `0 0 16px`.
- Nav item padding: desktop `20px 24px`; mobile `15px 20px`, full width.
- Content card inner width 1058px (desktop) → 292px (390 viewport).
- Footer padding: desktop `40px 0`; mobile `24px`.
- Page height: 11292px desktop (1440), 24144px mobile (390). No horizontal overflow.

## Buttons / interactive
- No `.button` / `.wp-block-button` elements found on the homepage; the call button plugin (`wp-call-button`) CSS is included but renders none visibly in snapshot.
- Mobile menu toggle (`.menu-toggle`): 14px uppercase, padding 16px; hidden on desktop (`display:none`), shown ≤1023px with the nav collapsed (`.nav-primary{display:none}` until toggled).
- Desktop nav uses Superfish dropdowns (hoverIntent + superfish JS kept locally).

## Responsive breakpoints (from `style.css`)
- `max-width: 1188px` – container narrows/padding adjustments.
- `max-width: 1023px` – switches to responsive menu, single-column layout, smaller title paddings.
- `max-width: 600px` – mobile: h1 26px, footer padding 24px, stacked columns.
- `-webkit-min-device-pixel-ratio: 1.5` – retina icon sprites.

## Images
`img/Bojler-servis-majstor.jpg`, `Bojler-popravka-brzo.jpg`, `bojler-100.jpg` (+ WP thumbnails), logo PNG, favicon, slider arrow icons.
