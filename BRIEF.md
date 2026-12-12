# Brief — Pipix Media and Marketing (pipix.in)

Client site built by IVIA. IVIA Suite project: pipix-media-and-marketing-d3ee.

## Business
- Name: Pipix Media and Marketing ("Pipix")
- What: media & marketing agency
- City: Pune, Maharashtra, India (serves brands India-wide)
- Main action: enquiry form ("tell us about your brand")
- Language: English
- No public footprint yet (site parked, no listings found) — see NOTES.md research.

## Pages
- Home, Services hub (`services`), one page per service:
  1. Social media + content (management, reels, content calendars)
  2. Branding + design (logo, identity, creatives)
  3. Video + photo shoots (reels, ad films, product shoots)
- Work (no real work yet: "case studies coming soon", no fake clients), About, Contact, Blog (3 articles), Privacy, 404.
- No city pages.

## Brand
- Logo: none yet → design a playful colourful "pipix" wordmark + palette.
- Tone: colourful, playful, friendly. Plain words.
- Visuals: playful illustrations / generated visuals + licensed stand-in photos.

## Content
- Contacts and socials: [placeholders] until the client sends them (email @pipix.in, WhatsApp, Instagram, LinkedIn, address).
- Testimonials, stats, client logos: none. Never invent any.

## Features
- AI chat assistant (offline KB + shared IVIA Cloudflare Worker; user deploys Worker).
- Floating WhatsApp button (number placeholder).
- Blog: 3 real, useful articles.
- Enquiry form: endpoint placeholder (client creates a free form service, e.g. Formspree, and pastes the form ID); until then it falls back to a prefilled email.
- No admin page.

## Launch
- Hosting: Pipix's own GitHub (they create the account and add IVIA); GitHub Pages + CNAME pipix.in.
- DNS: GoDaddy (ns25/26.domaincontrol.com). Keep Google Workspace MX + SPF records.
- Footer credit: none chosen (user picked Pipix's own GitHub; credit not asked again → default off, ask at hand-off).
- Tracking IDs: none yet (GA4, Pixel, Clarity to be created by client).

## Banned
- Invented stats, clients, reviews, testimonials, prices, timelines or guarantees.
- Never ask for passwords or keys.
