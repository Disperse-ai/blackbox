# BlackBox

**All your AI models. One powerful interface.**

BlackBox is a local AI inference platform: it runs the AI models you have —
chat / language models, image generation, synthetic voices, transcription,
and music models — from a single interface, entirely on your own machine.

> **Status:** Alpha. This repository currently contains the BlackBox
> marketing & documentation website (the product itself is distributed
> separately — see the download page on the site). There are no public
> installers yet.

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
