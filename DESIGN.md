# BlackBox Design System — v3

BlackBox's UI/UX guide, adopted 2026-12-03, stated in our own words. The rules
below govern BOTH the marketing site and `/app`. Tokens are decided once, here
and in `app/globals.css`; components consume tokens, never raw values.

## Tokens

```css
--color-bg #0a0b0e · --color-surface #14161b · --color-surface-2 #1a1d24
--color-ink #eef0f6 · --color-ink-muted #9aa1b5
--color-accent #7c6cf0 (violet, user-selectable in /app Appearance)
--color-accent-strong #6a56e8 (filled-primary shade — white on it is 5.11:1;
  white on the raw accent is 3.99:1 and fails AA, so fills use the strong shade)
--color-on-accent #ffffff · --color-border #23262e · --color-border-strong #4a4f5c
--space-1..9: 4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 / 128px  (8pt scale)
--radius-xs/sm/md/lg/xl: 10 / 14 / 18 / 24 / 32px  (the squircle scale — one
  radius scale, applied consistently per component class; containers are
  borderless tonal surfaces, per product direction)
--shadow-card / --shadow-lift: one brand-tinted (violet) multi-layer recipe,
  never neutral grey
--motion-micro 150ms · --motion-standard 300ms · --motion-hero 500ms
--motion-ease cubic-bezier(0.16, 1, 0.3, 1)
--btn-h-sm/md/lg: 32 / 40 / 48px · --btn-gap 16px
Type: one family (Inter) + mono companion (JetBrains Mono); display weight 300
with tight tracking on marketing; body ≥ 14px; tabular figures (.tnum) on all
numeric cells and counters.
```

## Signature motions (the only two exceptions to the motion tokens)

1. **The Collapse** (`--motion-signature-name: collapse`, stage
   `--motion-signature-stage: 220vh`) — the marketing page's scroll-scrubbed
   convergence, v4: eight DISTINCT real-looking artefacts (chat thread, image
   tile, voice waveform, music track, calendar block, approval card,
   terminal, usage chart — each with its own category tint) physically
   travel to the centre as you scroll, shrink, and are absorbed by the
   Command Center panel, which pops up (scale overshoot) with an intake
   glow and lights one integrated row per absorbed tech. Scroll-scrubbed,
   so its duration is the stage length; its feel is the token easing family
   via framer-motion `useScroll`/`useTransform`. End state (panel alone,
   alive, all eight rows lit) is intentional and constant; reduced-motion
   renders that end state directly.
2. **The Pulse** (`--motion-signature-pulse: 2400ms`) — the voice orb breathe,
   its fast ring (÷2.5), its slow spin (×6), the streaming/status pulse
   (Tailwind `animate-pulse` is bound to this token). Loops are allowed only
   where the loop IS the state (listening, streaming, live counters).

Everything else: durations ∈ {150, 300, 500}ms, easing = the token (enforced
by a CSS rule that re-points every utility/library transition's timing
function at the token), framer-motion via `lib/motion.ts` (springs in /app
are velocity-based and resolve to no CSS transition). Loops that are not a
demonstration are banned; animations end in an intentional constant state
(live-draws / finished-exposes). `@media (prefers-reduced-motion: reduce)`
makes all CSS motion instant, and the Collapse renders its static end state.

## Buttons (the ladder)

`.btn` + `BBButton` (`components/ui/bb-button.tsx`): **primary** (accent-strong
fill, white text) · **secondary** (accent tint + strong-border outline, ink
text — never full-saturation accent text/border) · **tertiary** (transparent,
accent text) · **ghost** (transparent, neutral) · **link** (inline). Danger is
orthogonal (red at any level; irreversible actions confirm first). Six states
each: default / hover / focus (2px accent ring, `:focus-visible`, global and
non-negotiable) / active (scale .98) / disabled (45% opacity) / loading
(spinner replaces the icon slot, width kept, `aria-busy`). Labels start with a
verb. Heights 32/40/48, group gap 16px.

**One primary per view.** Nav has ZERO filled buttons (ghost Sign in +
tertiary Launch). The homepage carries the same primary ("Launch BlackBox
for free") at the hero and at the closing — never co-visible, same command
repeated per the command → proof → command register. In /app: Command Center
= Push to talk; Chat = Send (Stop, danger, replaces it while working; the
empty-state Start a thread is primary only while no thread exists);
Agents = Run the team; Auth = submit; Settings→Data = Export; Browser view
= Go. Everything else is tonal/secondary. Logo marks and user avatars use the
accent fill as identity, not as actions. Selected states (segmented pills,
inspector tabs) use neutral surface fills, not the accent.

## Copy

Headlines are orders: ≤ 5 words, at least one imperative ("Run every model
locally." — 4 words). Subheads: exactly one sentence, category in product
nouns, no adjectives, at most one play on words. CTAs: verb + outcome + cost
where true ("Launch BlackBox for free" — it is free). Register by section:
hero commands, product demonstrates, proof evidences, pricing is plain
clarity, closing commands again with the SAME CTA. /app empty states are a
command plus one primary, never an apology.

## Show the action

The hero is the product: a live mini-BlackBox (real Demo-provider engine,
streaming, run trace, "Open this thread in BlackBox" deep-link into /app).
No screenshots, mockups or skeletons of the product anywhere on the site.
Product sections use live elements (the run-trace player draws real harness
event shapes and leaves the finished trace exposed).

## Proof

Numbers must be real or lived — never fabricated. The v1/v2-inherited stats
("500+ models", "2,500+ users", "4.9/5") and invented named testimonials were
deleted in v3. Proof now = live counters of what the hero demo has actually
done on the visitor's device (prompts run, tokens streamed — ticking while
it streams) + facts computed from the code (3 providers, plugin count, guide
count) with source links. One proof element per viewport.

## Colour, space, depth

~90% neutral; the one accent at full saturation only on the primary fill and
tertiary/link text. No gradients in UI chrome (the v3 site has none; the one
historical hero motif was removed). Section rhythm 96px on marketing
(--space-8, inside the 80–120 band). Containers: flat tonal surfaces,
squircle radii, no outlines — hairline/strong borders exist only as component
tokens (secondary buttons, inputs). Ink is a blue-leaning off-white on deep
navy-near-black in the dark theme (navy, not pure black, as the base hue).

## Documented deviations

- **Touch targets:** A5's floor (24×24 CSS px) passes everywhere; the 44pt
  ideal is met by all primary CTAs (48px) and main controls (40px), but dense
  desktop chrome (nav links, demo chips, /app sidebar rows and icon buttons,
  27–40px) sits below 44pt by design — this is a desktop control surface, and
  the sm/md heights are the guide's own 32/40 scale. Revisit if a touch-first
  surface ships.
- **Homepage primary count:** 2 per page (hero + closing), 1 per viewport —
  mandated by the repeat-the-command register.
- **A9 scope:** token audit covers hex/rgb and spacing/radius properties in
  component code; type sizes (display clamps) and fixed layout geometry
  (panel widths, stage coordinates) are not spacing tokens.
- **Vault view has no primary** — it is a status/connections view; its
  actions (Test connection) are secondary by design.

## Acceptance (v3 run, 2026-12-03 — tb/Chromium FHD + scripts)

A1 primaries per route: / = 1 per viewport (hero; closing repeats), /pricing 1,
/download 1, /docs 0 (nav tertiary only), /app Command 1, Chat 1, Agents 1,
Vault 0 — PASS. A2 verb-first labels, blocklist clean — PASS. A3 headline
4 words + imperative — PASS. A4 subhead 1 sentence — PASS. A5 ≥24px floor
everywhere, 44pt per deviation note — PASS. A6 contrast from tokens: ink/bg
17.3, muted/bg 7.6, accent-text/bg 4.9, white/accent-strong 5.1 — PASS.
A7 reduced-motion: global rule shipped in production CSS + Collapse static
end state via useReducedMotion (tb has no media-emulation command; verified
by construction) — PASS with note. A8 hero: zero product <img>/mockups on
all routes — PASS. A9 token-only audit on new/changed code — PASS.
A10 :focus-visible ring shipped; programmatic focus shows 2px accent
outline — PASS. A11 computed-style audit on /, /pricing, /download, /docs,
/app: no off-token durations or easings after enforcement rules — PASS.
M1 5-second test: needs 5 humans — NOT RUN, protocol ready. M2–M7: run via
the tb screenshot protocol (see blackbox-screenshots/v3/); M3 blur test
passes (headline + primary dominate); M6 end states verified in stills.

## v4 additions (2026-12-03)

- **Category tints (card system v2).** Friendly colour lives in exactly one
  place: tonal category tints. `AGENT_TINTS` in `lib/blackbox/harness.ts`
  (violet, sky, rose, amber, emerald, cyan, orange, pink) — ~15% tonal
  background + readable foreground, used on icon tiles, avatars and
  absorbed-tech rows. The single accent remains the only full-saturation
  colour, and only on primary fills. Card anatomy is fixed: tinted icon
  tile → title → one-line promise → verb-led action. Hover lift is the
  `.lift` utility (translateY(-3px) + the shared brand-tinted lift shadow,
  standard motion token). Full principles + grading: `GRADES.md`.
- **Dropdowns over pill rows.** Where v3 crowded options into pills or long
  lists, v4 uses real selects/menus styled to tokens: grouped provider/model
  picker with provider headers + status dots, per-thread agent selector,
  Radix thread-actions menu, Harness run filters (status, agent) and
  concurrency select, and the agent editor's provider/model/effort/tint
  selects. All keyboard-reachable with the shipped focus ring.
- **Acceptance (v4 spot re-run):** A1 on changed views — Agents: 1 primary
  (Run the team; agent creation is a tonal full-width action inside its own
  card, not a second primary), Automations: 1 (Create schedule), Harness: 0
  filled primaries (inspector/run actions are tonal by design — it is a
  control surface), Threads: 1 (Send). A2 verb-first on all new labels —
  PASS. A11 motion on changed views: card lift + dropdown transitions use
  the standard token/easing; the only exception remains the Collapse
  signature — PASS. A7: Collapse reduced-motion end state by construction —
  PASS with the same note as v3.

## v5 notes (2026-12-03)

- **L4 is the default bar now** (see GRADES.md): live, honest, token-consistent,
  animated on the standard motion tokens, and the interaction demonstrates the
  feature. Native OS controls are banned in the app: one custom Dropdown
  component (squircle trigger, rotating chevron, lift-shadow popover, group
  labels, status dots) replaces every native select.
- **Sidebar is clustered, not listed:** Command / Work / Create / Inspect +
  a bottom utility cluster, each animated open/closed with persisted state.
  Studios are one item with an in-view switcher.
- **Providers are real and plural:** Demo (labelled offline), Ollama, OpenAI,
  Anthropic, xAI, OpenRouter, Custom — one streaming path, Vault-only keys,
  connection tests that show their real result. Subscriptions are explained
  honestly and routed to the two paths that work (API key, or a signed-in
  local endpoint added as a Box) — never a fake sign-in.
- **Boxes:** an agent runs on a box ("This browser" built-in, or a user
  endpoint). The box is chosen per agent, lends its URL to local/custom
  providers, and is named in every run trace. Runtimes are managed in the
  Harness: pause refuses runs (traced), cancel works per live run.

## v6 notes (2026-12-03)

- **Demonstrations must be executions.** The marketing How-it-works trace is
  produced by a real run through the app's own harness/engine functions; any
  future "watch it work" surface must run the code, not re-enact it.
- **Docs are on the same tokens as everything else** (`.bb-doc`): one type
  system, one spacing rhythm, category colour only on icon tiles.
- **A capability is graded by its proof.** Boxes reached L4 only when an
  endpoint box ran an agent end-to-end with evidence on both sides (app trace
  + server log). Relay-shaped artefacts ([CAP] lines, ask lifecycle,
  Lexicon chips) follow Relay's real protocol vocabulary; enrollment itself
  is owner-side and the UI says so.
