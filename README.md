# BlackBox

> **v4 (2026-12-03):** Agents are real now. Create your own agents (Agents → Create an agent), inspect and customise every agent's full setup on the Harness page (prompt, provider/model, budget, temperature, tools, plugins, policy overrides) — and every field actually governs that agent's runs, with the applied config written into each run's trace. The homepage Collapse was rebuilt: eight distinct artefacts (chat, image, voice, music, calendar, approvals, terminal, usage) physically merge into the Command Center on scroll. Friendlier card system v2 (tokenised category tints, one accent), real dropdowns where pill rows crowded, and every section graded against the UI guide in [GRADES.md](GRADES.md). Deploy-ready for Cloudflare Pages (below).

> **v3 (2026-12-03):** The site and app now follow the adopted UI/UX guide end to end — token-driven button ladder (one primary per view), a command headline ("Run every model locally."), a live working demo in the hero instead of a mockup, the scroll-driven Collapse signature animation, and honest proof only: the fabricated stats and testimonials inherited from the original scaffold are gone, replaced by live on-device counters and facts you can count in the source. See DESIGN.md.

**All your AI models. One powerful interface.**

BlackBox is a local AI inference platform: it runs the AI models you have —
chat / language models, image generation, synthetic voices, transcription,
and music models — from a single interface, entirely on your own machine.

> **Status:** Alpha. This repository contains the BlackBox marketing &
> documentation website **and the BlackBox v1 web app at `/app`** (below).
> There are no native installers yet — the app runs entirely in the browser.

## BlackBox v2 — the always-on agent (`/app`)

v2 is a ground-up level-up of the v1 app, driven by Adam's design reset:
flatter, cleaner, faster-feeling — and a real Jarvis-style always-on agent
with a real internal harness, not a chat box with plugins.

### Design system — [DESIGN.md](DESIGN.md)
Token-driven (CSS variables + Tailwind theme), so the whole app re-skins by
changing tokens when Adam's own UI/UX guide lands. Squircles on **every**
container/button/input/modal (large radii + `corner-shape: squircle` where
supported), **no outlines on any container** — separation is flat tonal
layers + one soft shadow — one restrained accent, animated pills with a
sliding spring indicator (framer-motion `layoutId`), a spring-animated
collapsible sidebar (264px ↔ 76px icon rail) with a sliding active pill,
8pt spacing, comfortable/compact density.

### Sign-in (real, local-first)
`/app` is gated. Create an account (name/email/password) or sign in —
credentials are stored **only on this device** in localStorage, passwords
hashed with **SHA-256 + per-user salt** (WebCrypto), never plaintext, never
sent anywhere. There is deliberately **no cloud account and no OAuth** —
for a local-first agent, a fake backend would be a lie. One-click
**Continue as Demo** for instant access. Wrong passwords are rejected with
an honest explanation (no reset email exists, by design). Sign out lives in
the sidebar profile, which also drives the Command Center greeting.

### Pages
Command Center (Jarvis home: time-aware greeting, live clock, presence,
today's brief generated from real app data, quick actions, voice orb) ·
Threads (the control plane) · Agents + Orchestrator (4 editable agent
profiles; give the Orchestrator a goal and it splits it into subtasks and
runs the team in parallel threads) · Approvals Inbox (every pending
approval across threads) · Automations (schedules + Nudges — the agent
proposes schedules from your real usage; Accept actually creates them) ·
Ambient HUD (full-screen clock/orb/status, Esc exits) · Harness · Vault &
Connections · Insights · Memory · Workspace · Browser · Plugins · Image /
Voice / Music studios · Prompt Library · Summarizer · Translator ·
Settings (Profile / Appearance / Providers / Policy / Data — export,
import, erase all data as JSON).

### The harness — `lib/blackbox/harness.ts`
The internal engine, designed to beat T3 Code and Nod at their own games:
- **Event-sourced runs** — every run has an id, a status
  (queued/running/waiting-approval/done/failed/cancelled) and a persisted,
  timestamped step trace (context → budget check → model call → tool
  proposal → policy decision → approval → execution → checkpoint).
- **Run queue** with configurable concurrency; cancel, retry, and
  replay-from-checkpoint (replays into a fresh thread).
- **Policy engine outside the prompt** — an editable trust table
  (action type × Allow/Ask/Block) enforced by the harness before anything
  executes; every decision is traced. Pages and prompts cannot grant
  themselves permission.
- **Budgets** — per-thread + global token budgets checked (and traced)
  before every model call; at the limit the run is blocked, never silently
  truncated. The composer shows a **context preview**: exactly what will be
  sent (system prompt, injected memories, history window) with toggles to
  exclude either — neither T3 nor Nod shows you this per run.
- **Tool registry** — tools are registered with a policy action type and
  handler; approval cards are generated by the harness, not hand-built UI.
- Chat, schedules and the Orchestrator all run **through** the harness, so
  every trace is real.

### Jarvis layer
Presence is global and derived from real harness state (Online / Listening /
Working n runs / Waiting on you n approvals) in the sidebar, Command Center
and HUD. Push-to-talk and a listening toggle use real Web Speech
recognition (with an honest unsupported-browser state); spoken replies via
TTS are a toggle; the voice orb animates from presence state.

### v2 honesty notes
- Schedules and presence run **while the app is open** — stated in the UI.
- Demo provider still labels itself; Ollama/OpenAI paths are real streaming.
- Voice recognition depends on the browser (Chrome/Edge); the HUD is a view,
  not a separate always-on process.

## BlackBox v1 App — `/app`

A real, working control plane for all your AI models, built by studying
[T3 Code](https://t3.codes) (parallel coding-agent threads, approvals,
checkpoints) and [Nod](https://github.com/n8n-io/nod) (an agent with its own
computer, inspectable memory, schedules) — then combining and exceeding both:
T3 is code-only and Nod is a single conversation; BlackBox v1 is
**multi-modal, multi-thread, and multi-model at once**.

**Run it:** `npm run dev` → http://localhost:3000/app — or open `out/app.html`
from a production build. No backend: all state (threads, memory, notes,
tasks, API keys) lives in your browser's local storage. (v2 adds the local
sign-in described above.)

### What's inside

- **3-panel control plane** — workspaces/threads sidebar with live status
  (working / waiting approval / done), conversation, and an inspector with
  Activity, Changes (per-turn checkpoints), Browser, Workspace, Memory and
  Usage tabs.
- **Providers, per thread** — Ollama (auto-detects `localhost:11434`, lists
  and streams real models), any OpenAI-compatible endpoint (base URL + key in
  Settings, streamed `/chat/completions`), and a clearly-labelled built-in
  **Demo (offline)** provider so the app is fully usable with no server.
- **Parallel threads** — several threads can stream simultaneously, each with
  its own model, permission mode (Plan / Ask / Auto) and effort level.
- **Approvals** — in Ask mode, agent-proposed actions (save a memory, create
  a note, create a scheduled task, summarize & save) appear as
  Approve / Edit / Deny cards and only execute with your OK. Policy lives
  outside the prompt; denied actions are logged.
- **Scheduled tasks** — prompt + interval (or daily), pause/resume, Run now;
  results land in the task's thread. Honest limit: timers run while the app
  is open.
- **Plugins & studios** — Web Summarizer (real local extractive summaries),
  Translator, Image Prompt Studio (calls your `/images/generations` endpoint
  when configured, otherwise delivers the finished prompt), Voice Studio
  (real Web Speech dictation + text-to-speech), Prompt Library, and a Music
  Studio that builds full song blueprints. Chat / Image / Voice / Music modes.
- **Command palette** (Ctrl/⌘ K), keyboard shortcuts, onboarding checklist,
  token usage per thread/provider.

### Honesty notes

- Demo mode never pretends to be a real model — it labels itself.
- The Music Studio builds blueprints/prompts; it does not synthesize audio
  in the browser.
- Scheduled tasks pause when the tab closes. Nothing runs on a BlackBox
  server, because there isn't one.

## Why BlackBox?

- **Local inference** — models run on your hardware, not in someone else's cloud.
- **Full privacy** — prompts, documents, and sessions stay on your machine.
- **One interface for every model type** — chat, image, voice, and music models side by side, instead of a different tool for each.
- **Plugin system** — extend BlackBox with new models, tools, and integrations.
- **Multi-agent workflows** — coordinate several local models, each with a role, on multi-step tasks.

## This repository

A static Next.js site with four sections:

| Route | What it is |
| --- | --- |
| `/` | Landing page — hero, features, how it works, testimonials, FAQ |
| `/pricing` | Community / Pro / Enterprise plans |
| `/download` | Early-access download page (alpha coming soon) + system requirements |
| `/docs` | Documentation, with a page per topic defined in `lib/docs.ts` |
| `/app` | **BlackBox v1 app** — the working product (see above) |

### Tech stack

- [Next.js 13](https://nextjs.org/) (App Router, static export — `output: 'export'`)
- React 18 + TypeScript
- Tailwind CSS + shadcn/ui (Radix UI)
- Framer Motion, lucide-react icons
- Dark theme by default, blue/purple gradient branding

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

> Note: `npm ci` can fail if `package-lock.json` has drifted from
> `package.json`; `npm install` regenerates the lockfile in sync.

## Production build

```bash
npm run build
```

This produces a static export in `out/` (including pre-rendered pages for
every docs slug).

```bash
npm run start   # local preview of a production build
```

## Project structure

```
app/            Routes: home, pricing, download, docs ([[...slug]])
components/
  layout/       Navbar, footer
  sections/     Landing-page sections (hero, benefits, FAQ, CTA, …)
  docs/         Doc content, pagination, table of contents, docs search
  ui/           shadcn/ui primitives + animated text, particle background
lib/docs.ts     Documentation taxonomy — categories, sections, slugs
hooks/          Shared React hooks
```

Docs content lives in `components/docs/doc-content.tsx`, keyed by the slugs
in `lib/docs.ts`. To add a doc page, add its slug to `lib/docs.ts` and a
matching entry to that content map — the route, sidebar, search, and
prev/next pagination pick it up automatically.

## License

Not yet specified — all rights reserved by the project owner for now.

## Deploy to Cloudflare Pages (v4)

BlackBox is a fully static export — the deploy artefact is the `out/`
directory produced by `npm run build`. `wrangler.toml` in the repo root
already points Pages at it (`pages_build_output_dir = "out"`). The export
uses flat `.html` files, which Pages serves at clean URLs natively
(`/pricing` → `pricing.html`), so no redirects file or trailing-slash
config is needed; `public/_headers` adds immutable caching for hashed
assets plus basic security headers.

One-time project creation, then deploy:

```bash
npx wrangler@latest pages project create blackbox --production-branch main   # once only
npm run build
npx wrangler@latest pages deploy out --project-name blackbox --branch main
```

Credentials (never commit these): either `npx wrangler login` (OAuth), or
in CI/automation both of:

- `CLOUDFLARE_API_TOKEN` — a custom API token with the single permission
  **Account → Cloudflare Pages → Edit**, scoped to the account.
- `CLOUDFLARE_ACCOUNT_ID` — the account ID (dashboard URL / Workers & Pages
  overview). Required with token auth: wrangler cannot reliably infer the
  account from a scoped token in non-interactive runs.
