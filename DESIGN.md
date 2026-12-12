# Pipix — design system

Based on the MotionSites **Sparkform** layout (free prompt, used 2026-12-12): orange hero, a huge display
word stacked in colour layers, an object standing in front of it, side words that slide in as you scroll,
and a white marquee band. Everything else (wordmark, illustrations, copy) is Pipix's own; no MotionSites
asset, font or text is used.

## Palette (`:root` in `assets/site.css`)

| Token | Hex | Use |
|---|---|---|
| `--orange` | `#EC612C` | hero ground, brand bands, big display type on light grounds |
| `--orange-deep` | `#B23F12` | links and small orange text (5.4:1 on cream) |
| `--lime` | `#90EE90` | Social media + content, wordmark layer |
| `--sky` | `#89CFF0` | Branding + design, wordmark back layer |
| `--sun` | `#FFD23F` | Video + photo shoots, highlights |
| `--ink` | `#1A120B` | text, buttons, borders, footer ground |
| `--cream` | `#FFF4E8` | page ground |
| `--white` | `#FFFFFF` | marquee band, cards on cream |
| `--muted` | `#5A4A3E` | secondary text on cream (7.8:1) |

Contrast (WCAG): ink on every colour ≥ 5.5:1. White on orange is 3.3:1, so white is only used for
large type (hero h1, wordmark); small text on orange is ink. Never violet.

## Type (Google Fonts, `display=swap`)

- **Bagel Fat One** — the wordmark, h1 and h2. Chunky and round; letter-spacing 0.
- **Bricolage Grotesque** (variable 400–800) — body, h3, buttons, labels.

Scale: wordmark `clamp(6rem, 25vw, 22rem)` · h1 `clamp(2rem, 4.4vw, 3.9rem)` · h2 `clamp(2.1rem, 5vw, 4.25rem)`
· h3 `clamp(1.25rem, 1.8vw, 1.6rem)` · body 17px/1.65 · small 15px. Headings line-height 1.05–1.1.

## Space, shape, depth

- 8px grid: `--s1` 8 … `--s16` 128. Section padding `clamp(72px, 10vw, 128px)`. Content max 1240px.
- Radius: cards 28px, buttons pill.
- "Sticker" depth: 2px ink border + solid ink offset shadow (`0 6px 0 var(--ink)`). No blur glows, no
  gradients on text.

## Motion

- Hero: wordmark layers drop in on load; side words slide in from the edges as the 120vh hero scrolls
  (desktop); stickers float on slow loops; the phone plays a CSS "reel".
- Sections fade/rise once via IntersectionObserver, on phones too (lighter distance).
- Buttons step up 2px on hover and press down on click; cards lift 2px.
- Durations 0.4–0.9s, one easing `cubic-bezier(.2,.8,.2,1)`, stagger 90ms.
- `prefers-reduced-motion`: everything rests, nothing hidden.
- Phones (`innerWidth < 900`): no scroll-linked hero, smaller stickers, same content.

## Components

Header (logo + "Start a project" + Menu) · full-screen menu with service tiles · hero · marquee ·
service cards (one colour each) · steps · FAQ (`<details>`) · CTA band · enquiry form · footer (ink).
