# Qrate inner-page design system

One pattern library for every page after the homepage. It sits on top of the
brand rules in `AGENTS.md` (five colours, Impact Night hero, reduced motion) and
the tokens in `astryx.css`. Styles live in `ds.css`; motion lives in `motion.js`.
New sections use the `ds-` classes below instead of page-specific CSS.

## 1. Principles

1. **Show the work first.** Every page opens with a real photograph or film from
   a Qrate project, large and rounded, never a stock graphic or icon grid.
2. **One rhythm.** Every section uses the same header: a heading on the left and
   a short intro on the right. Only the hero carries a label (the page name).
3. **Dark to light to dark.** Hero on Impact Night, content on Human White,
   one dark "proof" band in the middle, the orange closing band at the end.
4. **Motion explains, it doesn't decorate.** Things arrive in reading order,
   images open like a shutter, and the page reacts to the pointer. Nothing loops
   except the client-logo row.
5. **Every claim has a link.** Cards end in a link to the film, case study or
   publication that proves it.

## 2. Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#09131F` Impact Night | Hero, dark bands, text on light |
| `--orange` | `#FF6B35` Action Orange | Buttons, eyebrow dots, active states, progress bar |
| `--yellow` | `#FEDC50` Hope Yellow | One highlighted word per hero heading, numbers on dark |
| `--slate` | `#4B5058` Collective Slate | Secondary text, borders |
| `--paper` | `#FAF7F5` Human White | Page canvas, text on dark |
| `--ds-radius-lg` | `28px` | Hero media, dark bands |
| `--ds-radius` | `20px` | Cards, media |
| `--ds-gutter` | `clamp(1.25rem, 4vw, 3rem)` | Page side padding |
| `--ds-max` | `1280px` | Content width |
| `--ds-section` | `clamp(5rem, 10vw, 9rem)` | Vertical section padding |

### Type (Geist, one family)

| Role | Size | Weight / tracking |
| --- | --- | --- |
| Display (h1) | `clamp(2.75rem, 7vw, 6.25rem)` | 600, `-0.045em`, line-height 0.98 |
| Section heading (h2) | `clamp(2rem, 4.2vw, 3.75rem)` | 600, `-0.035em` |
| Statement | `clamp(1.75rem, 3.6vw, 3.25rem)` | 500, `-0.03em` |
| Card title (h3) | `clamp(1.25rem, 1.8vw, 1.6rem)` | 600, `-0.02em` |
| Lede | `clamp(1.05rem, 1.35vw, 1.3rem)` | 400, line-height 1.55 |
| Eyebrow | `0.8125rem` | 600, uppercase, `0.08em` |

## 3. Page template

```
ds-hero            eyebrow · h1 (one yellow word) · lede · actions · big media
ds-facts           3–4 short facts taken from the page (no invented numbers)
ds-section         the main offer (features or cards)
ds-section         a list, index or grid that goes deeper
ds-band (dark)     proof, process or a principle
ds-section         FAQ or team, when the page needs it
hq-close           orange closing band with one primary action
```

## 4. Components

| Class | What it is | Motion |
| --- | --- | --- |
| `ds-hero` | Dark hero: copy on top, wide media stage below or beside | Heading words rise in; media opens from a 14% inset; image settles from 1.15× |
| `ds-eyebrow` | Pill label with an orange dot, hero only (`Services`, `Education`) | Fades in with its heading |
| `ds-head` | Section header: h2 on the left, intro on the right | Heading words rise in on scroll |
| `ds-facts` | Row of facts separated by thin rules | Fades up in sequence |
| `ds-feature` | Large image + copy row, alternates sides, chips for what's included | Image opens like a shutter, then drifts (parallax) |
| `ds-index` | Numbered rows; hovering a row shows a floating photo preview | Rows fade up; preview follows the pointer |
| `ds-cards` | Card grid: rounded image, title, copy, arrow link | Cards rise in sequence; image zooms and arrow slides on hover |
| `ds-band` | Rounded dark panel inside the light page | Panel scales from 0.94 as it enters |
| `ds-steps` | Numbered steps joined by a line | The line draws as you scroll |
| `ds-statement` | One large sentence | Words light up from grey to ink as you scroll |
| `ds-checks` | Checklist with orange ticks | Ticks pop in one by one |
| `ds-faq` | Accordion (native `details`) | Panel height animates open and closed |
| `ds-principles` | Four numbered cards on a dark band | Rise in sequence; lift on hover |
| `ds-btn` / `hq-btn` | Pill buttons | Lift on hover, arrow slides, gentle magnetic pull |

## 5. Motion rules (`motion.js`)

- GSAP 3 + ScrollTrigger, vendored in `/vendor`. Lenis smooths wheel scrolling.
- Easing: `power3.out` for arrivals, `power2.inOut` for scrubbed movement.
  Durations 0.6–1.2 s; stagger 0.06–0.12 s.
- Every animation runs once (no replay on scroll back), except scrubbed
  parallax, line drawing and the statement highlight, which follow the scroll.
- Pages move with a short cross-fade between them (View Transitions).
- A 2px orange progress bar at the top shows how far down the page you are.
- `prefers-reduced-motion: reduce` turns all of it off: no smooth scroll, no
  reveals, no parallax; everything is visible immediately.
- If scripts fail, content stays visible: the pre-hide class is removed after
  2.5 seconds whatever happens.
- Homepage and older pages get automatic reveals for headings, cards and images
  without markup changes.

## 6. Writing

Plain, specific sentences. Name the client, the place and the thing made.
No invented statistics: facts in `ds-facts` must be checkable on the site.
