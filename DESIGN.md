# BlackBox Design System — v2

Token-driven. Every visual decision in the `/app` UI resolves to a token in
this file, implemented as CSS variables in `app/globals.css` (`--bb-*`) and
Tailwind theme extensions in `tailwind.config.ts`. When Adam's own UI/UX
guide arrives, re-skinning = changing token values here + in the `:root`
block of `globals.css`. No component should hard-code a surface colour,
radius, or spacing step.

## Principles (learned from the research, see research-shots/LEARNINGS.md)

1. **Tonal separation, never outlines.** Containers have NO border/outline.
   Depth = flat tonal layers + one very soft shadow. (T3 aligns everything on
   a strict grid; Nod groups by whitespace, not boxes.)
2. **Squircles everywhere.** Every container, card, button, input, modal and
   pill uses a large continuous corner. Implemented as `border-radius` from
   the radius scale + `corner-shape: squircle` where the engine supports it
   (Chromium 139+), radius alone as the graceful fallback.
3. **Flat.** Solid tonal surfaces. One restrained brand accent. No glowy
   multi-colour gradients, no glassmorphism, no neon.
4. **8pt spacing, ruthless consistency.** Page padding 24, section gap 24,
   card padding 16/20, row height 40 (comfortable) / 34 (compact), sidebar
   row 36, type never smaller than 11px and only for meta labels.
5. **Motion is information.** Springs (framer-motion, stiffness ~500,
   damping ~40) for the sliding pill indicator, sidebar width, view
   transitions. Nothing bounces for decoration.

## Tokens

### Surfaces (flat tonal layers, dark-first)
| Token | Value | Use |
|---|---|---|
| `--bb-bg` | `#0a0b0e` | app background |
| `--bb-surface-1` | `#121317` | sidebar, top-level panels |
| `--bb-surface-2` | `#191b20` | cards on bg |
| `--bb-surface-3` | `#21242b` | cards on cards, inputs, hover |
| `--bb-surface-4` | `#2b2f38` | active/pressed, selected rows |
| `--bb-accent` | `#7c6cf0` (violet) | THE brand accent (user-selectable in Settings → Appearance) |
| `--bb-accent-ink` | `#ffffff` | text on accent |
| `--bb-text` | `#f2f3f5` | primary text |
| `--bb-text-2` | `#a7abb6` | secondary |
| `--bb-text-3` | `#6d7280` | meta/labels |
| status | emerald `#34d399`, amber `#fbbf24`, sky `#38bdf8`, red `#f87171` | semantic only |

### Radius scale (squircles)
`--bb-r-xs 10px` chips · `--bb-r-sm 14px` small buttons/inputs ·
`--bb-r-md 18px` buttons, rows · `--bb-r-lg 24px` cards ·
`--bb-r-xl 32px` panels, modals, composer · pills are fully round (999px)
for the *track*, with the sliding thumb also 999px.

### Spacing (8pt)
`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48`. Page padding: 24. Card padding:
20 (16 compact). Section gap: 24. Inline gaps: 8/12.

### Type scale
Display 28/34 semibold (Command Center greeting, HUD clock excluded) ·
Title 20/26 semibold · Headline 15/20 semibold · Body 14/20 ·
Small 13/18 · Meta 11/14 medium, uppercase tracking .08em for section labels.
Font: Inter (site default), tabular numerals for clocks/counters.

### Pills & segmented controls
Track: surface-3, fully round, 4px inset padding. Thumb: surface-4 (or accent
for primary mode switches) sliding with `layoutId` spring. Text 12px medium.
Hover: thumb brightens one tonal step. No borders, ever.

### Sidebar spec
Expanded 264px ↔ icon rail 76px, spring-animated width (framer-motion).
Groups: Overview / Work / Studios & Tools / Knowledge / System, labels are
meta-type. Active item: surface-3 squircle pill with a sliding `layoutId`
indicator + accent icon. Top: presence card (orb dot + global agent status).
Bottom: signed-in user (avatar initials on accent, name, sign out).
Thread list lives under Threads nav when expanded, rows 40px, status dot 8px.

### Density
`comfortable` (default) and `compact` — one token set
(`--bb-row`, `--bb-pad`) switched by a class on the app root; Settings →
Appearance controls it. Accent is also a token (violet/blue/cyan/rose).

### Motion
Spring: `{ type: "spring", stiffness: 500, damping: 40, mass: 0.9 }`.
View transition: 160ms fade + 6px rise. Sidebar: spring width. Orb: slow
2.4s breathing scale when listening, faster pulse when working, TTS waveform
bars when speaking — all driven by real presence state, never decorative loops
on content pages (HUD excepted, where ambient motion is the point).

## Hard rules (audited in code)
- No `border-*` on containers in `/app` (focus rings on inputs are an
  accessibility state, not a container outline — they use the accent at 40%).
- No multi-colour gradients in the app shell. The single accent may be used
  as a flat fill.
- Every interactive element is ≥ 32px tall, squircle, and does something real.
