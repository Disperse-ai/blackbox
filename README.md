# BlackBox

**All your AI models. One powerful interface.**

BlackBox is a local AI inference platform: it runs the AI models you have —
chat / language models, image generation, synthetic voices, transcription,
and music models — from a single interface, entirely on your own machine.

> **Status:** Alpha. This repository contains the BlackBox marketing &
> documentation website **and the BlackBox v1 web app at `/app`** (below).
> There are no native installers yet — the app runs entirely in the browser.

## BlackBox v1 App — `/app`

A real, working control plane for all your AI models, built by studying
[T3 Code](https://t3.codes) (parallel coding-agent threads, approvals,
checkpoints) and [Nod](https://github.com/n8n-io/nod) (an agent with its own
computer, inspectable memory, schedules) — then combining and exceeding both:
T3 is code-only and Nod is a single conversation; BlackBox v1 is
**multi-modal, multi-thread, and multi-model at once**.

**Run it:** `npm run dev` → http://localhost:3000/app — or open `out/app.html`
from a production build. No account, no backend: all state (threads, memory,
notes, tasks, API keys) lives in your browser's local storage.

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
