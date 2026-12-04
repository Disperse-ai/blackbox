# GRADES.md — BlackBox graded against its own UI guide, v6

Grades use the team's shorthand: **L1** = static or non-compliant, **L2** =
compliant but static, or one real flaw, **L3** = live, honest, token-consistent.
**L4** (added in v5, per Adam's "level 4 everything" bar) = guide-exemplary:
live, honest, token-consistent AND animated on the motion tokens, with the
interaction itself demonstrating the feature. "Before" in the v5 table is the
v4 state; "After" is v5, graded from the shipped build and the v5 screenshot
set (`blackbox-screenshots/v5/`). No grade without evidence; the evidence is
named.

## v6 changes (2026-12-03) — the "finish it" pass

| Surface | Before | After | What changed / evidence |
|---|---|---|---|
| How-it-works | L2 | **L4** | The labelled replay is gone. "Run it live" executes a real miniature run in the page through the same lib code `/app` uses — `buildContext` (real token counts) → budget gate → `demoResponse` streamed → `draftProposals` → `policyForAgent` + `effectiveDecision` — and renders the actual `TraceEvent`s that run produced, with real timestamps. Copy says exactly what it is: the app's own engine code, Demo provider, on this device. Reduced-motion renders the completed trace at once. Evidence: `v6/01-how-it-works-live.png`. |
| Docs | L2 | **L4** | Body typography is fully tokenised: `.bb-doc` in globals.css (type, spacing, surfaces, tables, code — all `--color-*`/`--space-*`/`--radius-*`), `prose prose-invert` deleted. Search, pagination, TOC and the docs shell/charts are on tokens (the broken dynamic `bg-${color}-500` classes now resolve through the real `AGENT_TINTS` map, icon tile only). All 20 guides + search verified in the build and in tb. Evidence: `v6/02-docs.png`, `v6/03-docs-guide.png`. |
| Boxes | L3 | **L4** | The L3 cap is removed by proof, not by claim: an endpoint box was exercised end-to-end. A local stub agent server (test fixture, not shipped) was added as a Box in the real UI (test → "Reachable"), an agent (BoxRunner, Ollama) was assigned to it, and its run streamed the stub's reply into the thread; the Harness trace names the box (`Box: Stub Box — http://127.0.0.1:8799`) and the stub's own request log shows the run's `POST /api/chat` — evidence on both sides. Box presets added: Ollama, Rift (Adam's local inference runtime — URL editable, the port is the user's), Agent server. Evidence: `v6/04-box-added.png`, `v6/05-box-tested.png`, `v6/07-box-run-reply.png`, `v6/08-harness-trace-box.png`. |
| Agents — Relay-ready | L3 | **L3** | Now Relay-shaped, from Relay's actual protocol (hartmantexas/relay): per-agent live `[CAP]` line generated from its real config (good at / have / cannot / want) with copy button, the 12 documented Lexicon tags as chips with meanings, and Harness runs annotated with the ask lifecycle (ask → [ACK] → [ANS] → [RCPT]) plus a Lexicon tag per trace event. Still L3, honestly: nothing enrolls yet — a live connection needs enrollment on the Relay side, and the copy in the app says so. Evidence: `v6/09-relay-cap.png`, `v6/08-harness-trace-box.png`. |
| Subscriptions | L3 | **L3** | Unchanged grade, stronger footing: the "signed-in local agent as a Box" path the cards describe is the same path the Boxes proof exercised end-to-end. Consumption of a consumer subscription from a web app remains impossible by the providers' design; the app still says so instead of faking a sign-in. |
| App shell remnants (Threads/Studios/Workspace/Library in `app/app/page.tsx`, `components/app/markdown.tsx`) | L2–L3 | **L3** | Token sweep completed: `slate-*` classes 93 → 0 in `app/app/page.tsx` and 12 → 0 in `markdown.tsx`; the blue→purple gradient second-accent system (logo, avatars, five studio primary buttons, usage bar) replaced by the one accent / tonal surfaces. Semantic status hues (red/amber/emerald/cyan dots) kept deliberately — status is not category colour. Presentation only; no behaviour changed. |

Open gaps after v6, carried honestly: Relay enrollment is the remaining
step for a live Relay connection and it happens on the Relay side (an
owner-side Accept), not in this app; no paid-provider live stream has been
exercised (no API keys on this machine — the paths are real and the Ollama
failure in v5 proved the test path is not simulated); the M1 five-second
test still needs five humans.

## v5 changes (2026-12-03)

| Surface | Before | After | What changed / evidence |
|---|---|---|---|
| App sidebar | L2 | **L4** | ~14 flat nav items compacted into animated clusters — Command / Work / Create / Inspect + a bottom Vault/Library/Settings cluster — with per-cluster expand/collapse on the motion tokens, open state persisted, badges kept, icons-rail collapse unchanged. Evidence: `v5/02-command-sidebar.png`. |
| Dropdowns (app-wide) | L1 | **L4** | Every native `<select>` (15) replaced by one token-styled animated Dropdown: squircle trigger, rotating chevron, motion-token popover with the shared lift shadow, group labels, status dots, Escape/outside-click close, focus ring. Grep-verified: 0 native selects remain in the /app UI. Evidence: thread header + Harness inspector in `v5/06`, `v5/07`. |
| Providers / Vault | L2 | **L4** | Seven real providers as cards (Demo labelled offline, Ollama, OpenAI, Anthropic, xAI/Grok, OpenRouter, Custom): Vault-only keys, editable base URLs where meaningful, model chips, and a Test button that shows the REAL result (verified live in tb: "Ollama test failed: could not reach http://localhost:11434 — Failed to fetch" — honest failure on a machine without Ollama). All non-demo providers stream through one real streaming path. Evidence: `v5/03-vault-providers.png`. |
| Subscriptions | — | **L3** | New. Honest cards for ChatGPT, Claude and Grok subscriptions: no fake sign-in buttons (a web app cannot consume a consumer subscription), and the two paths that genuinely work — an API key for the same provider, or a signed-in local agent/CLI added as a Box via the working endpoint form. Capped at L3: the local-endpoint path is wired but only as good as the endpoint the user runs. Evidence: `v5/04-vault-subscriptions-boxes.png`. |
| Boxes | — | **L3** | New (Nod pattern). "This browser" built-in box + user endpoint boxes (add/test/delete, real test results). Per-agent box assignment in the editor; endpoint boxes lend their URL to Ollama/Custom runs; every run trace names its box (verified: "Box: This browser" in a live trace, `v5/08`). Capped at L3 until a second real box class (a remote agent server) is exercised end-to-end. |
| Harness — Runtimes | L3 | **L4** | New Runtimes group: per-agent live runtime state, box, provider/model, token totals, active runs, Pause/Resume (a paused agent's run is refused, traced and toasted — never silently), Cancel per live run. Plus the v4 per-agent inspector, now with Box dropdown + Paused toggle. Evidence: `v5/06-harness-runtimes.png`, `v5/08-harness-trace-box.png`. |
| Agents — Relay-ready | L3 | **L3** | Per-agent config Export (JSON download/copy) and Import (textarea/file, new id assigned) — the local groundwork for Relay. Honest copy: no Relay API exists yet, nothing is sent anywhere. Kept at L3 until Relay import actually lands on the other side. Evidence: `v5/05-agents-relay.png`. |
| Studios | L2 | **L3** | Five studios folded into ONE sidebar item with an in-view animated switcher — same studios, one click, no nav sprawl. |

Open gaps carried honestly: How-it-works is still a labelled replay (L2);
docs body typography still partly legacy (L2); subscription consumption from
a web app remains impossible by the providers' own design — the app says so
instead of faking it; Boxes have exactly one exercised box class so far.

Rules applied (from the internal UI/UX guide, paraphrased in our own words):
one primary action per view · verb-first CTAs with outcome + cost · a live
element beats a static picture · proof numbers must be real · token spacing,
type, radii and motion · one accent at full saturation, on the primary fill
only · category colour only as tonal tints.

## Marketing sections

| Section | Before | After | What changed / evidence |
|---|---|---|---|
| Nav | L3 | L3 | Unchanged; zero filled buttons, one link-level CTA. |
| Hero | L3 | L3 | Unchanged; the hero is the live product. Known flaw kept on record: hero + LiveDemo stack two action clusters into the first screenfuls. |
| LiveDemo | L3 | L3 | Unchanged; real engine, real local counters. Honest limit: it demos the shell, not a connected model. |
| **Collapse** | L2 | **L3** | Rebuilt. Eight distinct, real-looking artefacts (chat thread, image tile, voice waveform player, music track with progress, calendar block, approval card with buttons, terminal, usage chart) now physically travel to the centre, shrink and are absorbed; the Command Center pops up and lights one integrated row per absorbed tech, in the artefact's own tint. v3's flaws fixed: no invented in-panel statistics, and items merge INTO the panel instead of fading in a ring beside it. Signature easing + intake glow; reduced-motion gets the static merged state. Evidence: `collapse-01…05` frames + `collapse-merge-scroll.mp4`. |
| Benefits / Features | L2 | L3 | Was pure tell: six static cards. Now card-system v2 — per-category tonal tint on the icon tile, hover lift with the brand-tinted shadow, and a verb-led tertiary link per card into the matching guide or studio, so the section demonstrates a path instead of only describing one. |
| How-it-works | L2 | L2 | Honesty fix: the replayed trace no longer invents a token count and is now labelled a replay of real event shapes, not a live run. Still a re-enactment — wiring it to the real engine is the remaining step to L3. |
| Proof (case studies) | L3 | L3 | Numbers still computed from source; cards gained the lift + a "Countable in source" chip. Persuasion is still existence-proof, not outcome-proof — that needs real users, not design. |
| FAQ | L2 | L3 | Answers unchanged (they were honest); items are now squircle cards on the token surface, and the section no longer dead-ends — it closes with a tertiary path into the app. |
| Pricing | L3 | L3 | Unchanged. "$0" is a price, not a promise about forever; the plan is free today and the page says what exists today. |
| Download | L2 | L3 | Fixed a real bug found in grading: the quick-start link pointed at a non-existent slug (`/docs/getting-started` → 404 on Pages); now `/docs/quick-start`. No fake installers, one primary. |
| Docs | L1 | L2 | Was still on the old design system (stock buttons, a purple radial-gradient backdrop, off-token spacing). Now: backdrop gradient deleted, token background/ink, guide spacing rhythm, stock button import removed. Remaining to L3: the doc body typography components still carry some legacy classes. |
| Closing CTA | L3 | L3 | Unchanged; repeats the hero's exact offer, invents nothing new. |
| Footer | L3 | L3 | Unchanged. |

## App views (`/app`)

| View | Before | After | What changed / evidence |
|---|---|---|---|
| Auth | L3 | L3 | Regression-tested in v4: create account → sign out → wrong password rejected with an honest error → correct password signs in. |
| Command Center | L2 | L3 | Quick-action tiles now use the category-tint system (icon tile per category); brief and nudges are computed from real usage (runs, tokens, memories) — visible in the v4 capture with live counts. |
| Threads | L2 | L3 | Two cramped selects became one grouped provider/model dropdown (provider headers + connection status dots) plus an agent selector; thread rows gained a real actions menu (Open / Duplicate / Clear proposals / Delete) instead of a hover-only trash icon. |
| **Agents** | L1 | **L3** | Was the biggest gap in the product: no way to create an agent at all. Now: full create form (the same editor the Harness uses), tinted agent cards with run counts, quick prompt/mode edit, and a path into the Harness inspector. Verified end-to-end (below). |
| Approvals | L3 | L3 | Verified in v4: an agent's memory proposal was approved from the inbox and executed; trace shows Approved → Tool executed. |
| Automations | L2 | L3 | "Create schedule" was a blue→purple gradient button (a second accent system); now it is the view's single accent primary. Run-now regression-tested: task ran, run record done. |
| HUD | L2 | L2 | Unchanged this pass; ambient overlay, honest presence states. |
| **Harness** | L2 | **L3** | Rebuilt around a per-agent inspector (see below). Grouped layout: Agent inspector → Run controls → Runs & traces (with status + agent filter dropdowns, concurrency as a dropdown) → Tool registry → Policy. |
| Vault | L2 | L2 | Grouping reviewed; content unchanged this pass (budgets also live in Harness run controls now). |
| Insights | L2 | L2 | Unchanged; all figures computed from local state. |
| Memory | L3 | L3 | Verified: the memory Scout proposed and the user approved appears here, deletable. |
| Workspace | L2 | L2 | Unchanged this pass. |
| Browser | L2 | L2 | Unchanged; sandboxed iframe, labelled as such. |
| Plugins | L2 | L3 | Cards rebuilt on card-system v2: category-tinted icon tiles, accent toggle (was a hard-coded purple), verb-led Open actions, hover lift. |
| Studios (Image/Voice/Music) | L2 | L2 | Anatomy aligned with the card system; the studios' internal toolbars still carry some legacy slate classes — noted, not hidden. |
| Library | L2 | L2 | Unchanged this pass. |
| Settings | L2 | L2 | Tabbed layout kept; provider status + key handling regression-checked via the thread header status dots. |

## Card system v2 — principles (and where they came from)

Studied: Duolingo (chunky cards, one loud primary per card, progress made
visible, friendly empty states), Tinder (one bold action row, content-forward
cards, nothing competing with the main action), Headspace (soft tonal colour
per category, calm density), Cash App (restraint: colour means something or
it isn't there). Synthesis, adapted to the guide:

1. **Anatomy is fixed**: tinted icon tile → title → one-line promise →
   verb-led action. Every card in Agents, Plugins, Studios, Command Center
   and the marketing features follows it.
2. **Category colour is a tint, never an action colour.** Eight tokenised
   tints (`AGENT_TINTS` in `lib/blackbox/harness.ts`: violet, sky, rose,
   amber, emerald, cyan, orange, pink) used at ~15% tonal background with a
   readable foreground. The one true accent stays at full saturation on
   primary fills only — friendly does not mean rainbow buttons.
3. **Depth is one brand-tinted shadow** (`.lift` in globals.css): hover
   raises a card 3px with the shared lift shadow, on the standard motion
   token. No per-card shadows, no borders.
4. **Friendliness comes from shape and copy, not toys**: squircle radii,
   emoji/symbol avatars on tint, short human labels ("Brief Scout",
   "Run the team"). Where a draft looked toy-like (saturated multi-colour
   buttons in Automations), it was dialled back to the single accent and
   noted above.

## The Harness agent inspector (v4 centrepiece)

Every agent — bundled or user-created — is inspectable and editable in one
place: name, role, icon, category tint, provider + model (dropdowns),
effort, temperature, system prompt (large editor), default permission mode,
per-agent token budget, memory-access and schedule-participation toggles,
enabled tools (from the registry), enabled plugins, and per-action policy
overrides that beat the global trust table. All of it persists, all of it
shows a saved timestamp, and **all of it is wired into runs**: the harness
writes an "Agent config applied" event into every agent run's trace (prompt
excerpt, tools, plugins, budget, effort, temperature, memory), enforces the
agent's budget in the budget gate, suppresses proposals from disabled tools
(with a trace event and an in-thread harness note), applies policy overrides
in the gate, and sends the agent's system prompt + temperature to real
providers (Ollama/OpenAI). The inspector also shows the agent's own runs,
its token usage, and a live context preview of its next run.

## End-to-end verification (tb, real UI, 2026-12-03)

Created agent **Scout** (release watcher, emerald, custom prompt) from the
Agents create form → persisted → briefed it with "remember that the BlackBox
v2.4 release ships on Friday" → run went `waiting-approval` with Scout's
config in the trace → approved from the Approvals inbox → memory saved, run
done → inspected Scout in Harness → edited budget 20000 → 9000 and extended
the prompt → re-ran → new trace shows `budget 9000` and the budget gate
enforcing 9000 → disabled Scout's Save Memory tool → re-ran a "remember…"
task → proposal suppressed with trace event `Tool NOT enabled for Scout`,
no memory written. Regressions: demo sign-in, account create/sign-in/
wrong-password, schedule create + run-now, orchestrator (4 agent runs),
demo streaming. Screenshots: `blackbox-screenshots/v4/e2e-01…16`.
