# Abis Greens website: UI/UX audit

Date: 30 November 2026
Scope: the Next.js app in `my-premium-site` on the `feat/landing-structure` branch, working copy (uncommitted).
Method: code review of every route, component and stylesheet, plus browser checks at 1366×797 and 375×812 (phone emulation). No code was changed for this audit.

---

## 1. Summary

The site has a strong base: one content file, a clear brand palette taken from the logo, consistent section spacing on the home page and careful honesty about what is and is not booked or ordered. Most problems come from the site having grown as **three separate products**: a brand home page, a 3D table booking page and a carousel ordering page. Each has its own navigation, type and button style.

**Top issues, in order**

| # | Issue | Where | Priority |
|---|---|---|---|
| 1 | Unconfirmed facts and draft copy would go live as if confirmed (phone numbers that differ between sources, draft story and service text, prices from a photo of one menu page, no opening hours) | Everywhere | **Critical** before launch |
| 2 | Two different "table" journeys with confusing names: "Book a table in 3D" (reserve a seat) and "Set your table" (order food) | Home, /book, /order | High |
| 3 | No shared header or footer: /book and /order have no main navigation, no footer and different "back" buttons | /book, /order | High |
| 4 | /order uses a second design language: Titan One and Jost fonts, pastel colours per dish and square outlined buttons, unlike the green/charcoal, Playfair/Inter brand elsewhere | /order | High |
| 5 | Fixed navigation covers section headings after an in-page jump (no scroll offset) | Home | High |
| 6 | Booking form fields use placeholders instead of visible labels | /book | High |

No issue was found that stops a visitor completing a task, so nothing in the code itself is rated Critical. Item 1 is rated Critical because it is a launch blocker.

---

## 2. What exists today

### 2.1 Routes

| Route | File | Purpose | Shared nav | Footer |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | Brand home page: hero, about, services, menu highlights, gallery, contact | Yes (`SiteNav`) | Yes |
| `/book` | `src/app/book/page.tsx` | Walk-through 3D garden, pick a table, prepare a reservation request | No | No |
| `/order` | `src/app/order/page.tsx` | Carousel hero, full menu, "Your table" cart and bill | No | No |
| `/icon.png` | `src/app/icon.png` | Favicon from the logo | – | – |
| 404 | Next.js default | Unstyled default page | No | No |

Global wrappers in `src/app/layout.tsx`: fonts (Inter, Playfair Display), `Preloader` (animated logo on first load) and `SmoothScroll` (Lenis).

### 2.2 Navigation, header and footer

- **`SiteNav`** (home only): floating white pill, three links on each side of a centred logo medallion, shrinks on scroll. On phones: "Menu" text button, logo, "Book" button. Links: About, Services, Menu, Gallery, Order, Contact.
- **/book**: a "← Back to site" pill in the corner of the 3D view. No logo.
- **/order**: square outlined "←" and cart-count buttons in the hero corners, logo centred above.
- **`Footer`** (home only): one line, brand name and services.
- No sidebar exists.

### 2.3 Typography

| Family | Where | Role |
|---|---|---|
| Playfair Display | Home, /book sheet, /order lower sections | Headings (`font-display`) |
| Inter | Everywhere except the /order hero | Body |
| Titan One | /order hero only | Display title, dish name, price |
| Jost | /order hero only | Labels and body in the hero |
| Arial | /book 3D labels ("ABIS GREENS" sign, table numbers drawn on canvas) | Signage |

Five families in total. Size use is mostly Tailwind steps (`text-sm` 31 uses, `text-xs` 11, `text-4xl` 5), plus one-offs: `text-[11px]`, `text-[10px]`, `text-[min(10.5vw,6.5rem)]`. Letter-spacing for eyebrow labels varies: `0.25em`, `0.3em` and `0.42em`.

### 2.4 Colour

Defined as CSS variables in `src/app/globals.css`:

| Token | Value | Use |
|---|---|---|
| `--brand` | `#64bc1f` | Leaf green from the logo: buttons, accents |
| `--brand-light` | `#b1e28c` | Gradient start |
| `--brand-deep` | `#3d7a16` | Green text on white (5.3:1 contrast) |
| `--foreground` | `#232423` | Charcoal from the logo |
| `--background` | `#ffffff` | Page |
| `--surface` | `#f3f9ee` | Alternate sections, cards |
| `--muted` | `#535753` | Secondary text (7.4:1 on white) |

Utilities: `bg-leaf`, `bg-leaf-button`, `text-leaf`, `.on-dark`, `.leaf-glow`. Outside the system: five pastel background/ink pairs in `FlavourHero.tsx`, and about 60 one-off hex values in the drawn food (`plates.ts`, `heroArt.tsx`, booking `Scene.tsx`), which is reasonable for illustration.

### 2.5 Buttons and controls

At least six button looks are in use:

| Style | Example | Where |
|---|---|---|
| Gradient pill (`bg-leaf-button`) | "Book a table in 3D", "Prepare my request", "Text this order" | Home, /book, /order |
| Outlined pill | "View menu", "Call to order" | Home, /order |
| Solid charcoal pill | "Call" (booking), sticky cart bar | /book, /order |
| Solid ink pill (colour changes per dish) | "Add to table" in the carousel | /order |
| Square outlined icon button | "←", cart count | /order hero |
| Round icon buttons | walk controls, `+` add, `−`/`+` steppers | /book, /order |
| Selectable chips (`aria-pressed`) | menu section tabs, table numbers | /order, /book |

Shapes: `rounded-full` 29 times, plus `rounded-2xl`, `rounded-lg`, `rounded-xl`, `rounded-3xl` and the square buttons.

### 2.6 Forms

- **Booking request** (`ReservationSheet.tsx`): name, mobile, date, time, guests. Native validation (required, 10-digit pattern, guest limit by table). Labels are `aria-label` plus placeholder only; date and time have no visible label at all.
- **Order**: no form; quantities via steppers, then a pre-filled text message or a call.
- Nothing is sent to a server anywhere. Both flows say "Not booked/ordered yet" clearly.

### 2.7 Cards and repeated layouts

Service cards (gradient top edge), gallery figures, menu rows with dotted leaders, order list rows with drawn plate thumbnails, the bill card, the reservation summary card. There are no tables in the data sense.

### 2.8 Spacing

Home sections share `Section.tsx`: `px-6 py-24 md:py-32`, `max-w-6xl`, eyebrow, heading, gradient rule, then `mt-12` content. This is the most consistent part of the site. /order sections use `py-16`; /book has no page padding system (a fixed full-screen layout).

### 2.9 Responsive behaviour

Checked at 375×812 and 1366×797; no sideways scrolling found on any page. Main patterns: stacked columns on phones, side panels from `lg`. /book switches the reservation panel from a right sidebar to a bottom sheet (max 48% of screen height). The /order carousel switches from side columns to a stacked layout.

### 2.10 Styling approach

Tailwind CSS v4 utility classes in components, design tokens and a few custom utilities in `globals.css`, inline `style` for computed transforms and per-dish colours. GSAP + Lenis for scroll motion, CSS transitions for the carousel, React Three Fiber for 3D.

### 2.11 Reusable components already in place

Build on these before creating replacements:

| Component | File | Reuse potential |
|---|---|---|
| `Section` | `sections/Section.tsx` | Standard section frame; could serve /order and /book content blocks |
| `Reveal` | `motion/Reveal.tsx` | Scroll reveal for any block |
| `SiteNav` | `SiteNav.tsx` | Could become the shared header on all routes (needs route-aware links) |
| `Footer` | `sections/Footer.tsx` | Could be shared on all routes once expanded |
| `PlateArt` | `order/PlateArt.tsx` | Dish illustration; already used in three places |
| `content.ts` | `src/content.ts` | Single source for names, phones, menu, links |
| `usePrefersReducedMotion` | `motion/` | Already respected by video, 3D, carousel and preloader |
| `bg-leaf-button` | `globals.css` | Primary button style; missing a matching secondary style |

Not yet extracted: a `Button` component (styles are repeated as class strings), a form `Field` with label, and a shared page header.

---

## 3. Cross-site findings

### 3.1 Navigation and journeys

| Finding | Detail | Priority |
|---|---|---|
| Two "table" flows that sound the same | "Book a table in 3D" reserves a seat; "Set your table" and the nav item "Order" order food. A visitor can easily open the wrong one. | High |
| Navigation disappears off the home page | /book and /order have no main nav and no footer, so the only way on is "back". | High |
| Main nav has no "Book" on desktop | Booking is only in the home hero (desktop) and the phone nav. Ordering is in the nav as "Order". | Medium |
| Full reloads between pages | "Order" in `SiteNav` is a plain link, so it reloads the whole app and replays the 2.4 s logo screen. | Medium |
| Phone menu | "Menu" is a 38×20 px text target; the open menu has no Escape key or focus management. | Medium |

### 3.2 Visual consistency

| Finding | Detail | Priority |
|---|---|---|
| Two design languages | /order hero uses Titan One, Jost, pastel colours and square buttons; the rest uses Playfair, Inter, logo green and pill buttons. | High |
| Brand name varies | "Abis Greens" (home) vs "ABIS Green Menu" (/order title). | Medium |
| Too many button looks | Six or more variants and five corner radii (see 2.5). | Medium |
| Eyebrow labels vary | Three letter-spacings, three sizes (10 px, 11 px, `text-xs`). | Low |
| Arial in 3D signage | Only place the system font appears; reads as unbranded. | Low |

### 3.3 Content

| Finding | Detail | Priority |
|---|---|---|
| Unconfirmed facts | Two sources give different phone numbers; prices come from a photo of one menu page; story, service text, gallery captions and ingredient lists are drafts. | **Critical** (launch blocker) |
| No opening hours | Not shown anywhere; booking times are not limited. | High |
| Drawings stand in for food | Hero cloche, carousel, order list and booking scene are illustrations. Gallery photos are tiny originals scaled up and look soft. | Medium |
| Partial menu | 19 items from one menu page; the home page says so, /order does not. | Medium |

### 3.4 Accessibility

| Finding | Detail | Priority |
|---|---|---|
| Placeholder-only form labels | Booking fields; date and time show no label once filled. | High |
| Headings hidden after jumps | Fixed nav covers section headings after anchor links (no `scroll-margin-top`). Seen on phone for "Reserve, order or visit". | High |
| Auto-advancing carousel | Changes every 1.9 s. A pause button exists and it holds on hover/focus of "Add", but the text is hard to read at that pace. | Medium |
| Focus visibility | No custom focus styles; relies on browser defaults, which are faint on green and pastel buttons. | Medium |
| Small targets | Phone "Menu" 38×20 px, bill steppers 32×32 px, contact links 40 px tall. Above the WCAG 2.2 AA minimum (24 px) but below the comfortable 44 px. | Medium |
| Small text | 10–11 px caps labels on /order and /book. | Low |
| Motion | Reduced-motion is respected across video, 3D, reveals, carousel and loader. | Good |
| Alt text | All images have `alt`; decorative ones are empty. | Good |
| Contrast | Brand pairs pass (deep green on white 5.3:1, muted 7.4:1, charcoal on green 6.5:1). | Good |

### 3.5 Performance as UX

| Finding | Detail | Priority |
|---|---|---|
| Fixed 2.4 s logo screen | Shows on every full load and refresh, even when the page is ready. | Medium |
| Heavy /book first load | Blank 3D area for several seconds on first visit in development; only a text loader. | Medium |
| Cart and booking lost on refresh | State lives in memory only. | Medium |

---

## 4. Page by page

### 4.1 Home (`/`)

**Assessment:** the most polished page. Clear brand, consistent section rhythm, strong hero, honest contact section.

| Type | Issue | Priority |
|---|---|---|
| UX | Two hero buttons ("Book a table in 3D", "View menu") but no direct "Order" or "Call"; phone numbers are at the very bottom. | Medium |
| UX | Anchor jumps hide headings under the fixed nav. | High |
| Visual | Hero 3D cloche is generic (not tied to the menu); the video is a generated colour loop. | Medium |
| Visual | Services cards lift on hover but are not clickable (false affordance). Four tall stacked cards on phones. | Low |
| Visual | Gallery photos are soft (very low source resolution). | Medium |
| Content | Footer has only the name: no address, phone, hours or links to Book/Order. | Medium |
| Usability | Phone nav "Menu" target is small. | Medium |

### 4.2 Order (`/order`)

**Assessment:** visually striking hero, working cart and bill, clear "not ordered yet" messaging. Weakest on consistency with the rest of the brand.

| Type | Issue | Priority |
|---|---|---|
| Visual | Different fonts, colours and button shapes from the home page. | High |
| UX | Title "ABIS Green Menu" and page name "Set your table" both differ from the nav label "Order". | Medium |
| UX | Carousel shows 5 dishes; the other 14 are below the fold with no hint of where they are. | Medium |
| Usability | 1.9 s rotation is quick to read; "Add to table" holds it only on hover/focus (not on touch before the tap). | Medium |
| UX | Cart is lost on refresh; no name/address capture before texting. | Medium |
| Visual | Ingredients are short or empty for some dishes ("Spinach" only; Kuchumber Salad has none). | Low |
| Accessibility | 10–11 px caps labels. | Low |

### 4.3 Book (`/book`)

**Assessment:** a memorable experience with a sensible fallback (pick a table by number). Feels detached from the brand and the rest of the site.

| Type | Issue | Priority |
|---|---|---|
| Accessibility | Placeholder-only form labels; date/time unlabelled visually. | High |
| UX | No main navigation or footer; only "← Back to site". | High |
| UX | Floor plan is invented; there is no availability, which a guest may assume. A note says so, in small text. | Medium |
| Usability | First load can be slow with a plain text loader; walking controls need explanation on phones. | Medium |
| Visual | Arial signage and generic table numbers; no logo in the page chrome. | Low |
| Usability | Past times on today's date are accepted. | Low |

### 4.4 Logo loading screen (global)

**Assessment:** on-brand and smooth; respects reduced motion; has a no-JavaScript fail-safe.

| Type | Issue | Priority |
|---|---|---|
| UX | Always waits at least 2.4 s, and replays on every full reload, including the full reload triggered by the nav "Order" link. | Medium |

### 4.5 404 page

**Assessment:** Next.js default; unbranded with no way back except the browser.

| Type | Issue | Priority |
|---|---|---|
| Visual / UX | Unstyled, no link home. | Low |

---

## 5. Recommendations

Ordered by impact for the effort. None of these require changing business logic.

### Before launch (Critical)
1. Confirm with the restaurant: phone numbers, full menu and prices, opening hours, story and service wording, and rights to the logo and photos.

### Next (High)
2. **Rename the journeys** so they cannot be confused, for example "Reserve a table" (/book) and "Order food" (/order), and use the same words in nav, buttons and page titles.
3. **One header and footer on every route**: make `SiteNav` route-aware (in-page anchors on `/`, `/#section` elsewhere) and reuse an expanded `Footer`.
4. **Bring /order into the brand system**: keep the carousel layout and motion, but use Playfair/Inter (or adopt Titan One as a documented display face site-wide), pill buttons, and pastel tints derived from the brand green.
5. Add `scroll-margin-top` to sections for the fixed nav.
6. Give booking fields visible labels (reuse one `Field` component).

### Then (Medium)
7. Extract a `Button` component with primary, secondary and icon variants; settle on one or two corner radii.
8. Add a clear focus-visible style (charcoal or white ring with offset) for green and pastel buttons.
9. Shorten the logo screen to "until ready, maximum ~1.2 s" and show it once per session.
10. Use client-side links between pages so navigation does not reload the app.
11. Keep the cart (and booking draft) in `localStorage`.
12. Replace drawings with real top-down dish photos when available; slow the carousel or pause it on first touch on phones.
13. Expand the footer: address, phones, hours, Book/Order links.

### Polish (Low)
14. One eyebrow label style; minimum 12 px text.
15. Remove hover lift from non-clickable service cards.
16. Branded 404 page.
17. Brand font and logo on the /book signage.

---

## 6. Limits of this audit

- Phone checks used browser emulation, not real devices; touch swipes, 3D performance on low-end phones and the call/text links were not tested.
- No automated accessibility scanner or screen-reader pass was run; findings come from code review and manual checks.
- Content accuracy was not verified with the restaurant.
