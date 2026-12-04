// BlackBox v1 engine: pure helpers shared by the /app control plane.
// Everything here runs client-side. No backend, no telemetry.

export type ProviderId = "demo" | "ollama" | "openai" | "anthropic" | "xai" | "openrouter" | "custom";
export type PermissionMode = "plan" | "ask" | "auto";
export type ThreadStatus = "idle" | "working" | "waiting-approval" | "waiting-input" | "done" | "error";
export type ModeId = "chat" | "image" | "voice" | "music";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  tokens?: number;
  model?: string;
  createdAt: number;
  kind?: "chat" | "plan" | "schedule-result";
}

export interface ActionProposal {
  id: string;
  kind: "memory" | "note" | "task" | "summary" | "plugin";
  title: string;
  detail: string;
  payload: string;
  status: "pending" | "approved" | "denied" | "executed";
  createdAt: number;
}

export interface ActivityEvent {
  id: string;
  threadId: string;
  label: string;
  detail?: string;
  at: number;
  kind: "turn" | "action" | "system" | "provider" | "schedule";
}

export interface ChangeEntry {
  id: string;
  threadId: string;
  turnLabel: string;
  summary: string;
  added: string[];
  at: number;
}

export interface Thread {
  id: string;
  agentId?: string;
  title: string;
  provider: ProviderId;
  model: string;
  mode: PermissionMode;
  effort: "low" | "medium" | "high";
  appMode: ModeId;
  status: ThreadStatus;
  messages: ChatMessage[];
  proposals: ActionProposal[];
  createdAt: number;
  updatedAt: number;
}

export interface MemoryItem { id: string; text: string; source: string; at: number; }
export interface NoteItem { id: string; title: string; body: string; at: number; updatedAt: number; }
export interface ScheduledTask {
  id: string; title: string; prompt: string; threadId: string;
  intervalMin: number; dailyTime?: string; enabled: boolean;
  lastRun?: number; nextRun?: number; runs: number;
}
export interface PluginDef { id: string; name: string; description: string; icon: string; }

export const PLUGINS: PluginDef[] = [
  { id: "summarizer", name: "Web Summarizer", description: "Paste text (or a page you copied) and get a tight extractive summary, saved to Workspace on request.", icon: "FileText" },
  { id: "translator", name: "Translator", description: "Translate composer text between 8 languages using your connected model, or demo dictionaries for common phrases.", icon: "Languages" },
  { id: "image-studio", name: "Image Prompt Studio", description: "Build production-grade image prompts; generates via your OpenAI-compatible /images endpoint when configured.", icon: "Image" },
  { id: "voice-studio", name: "Voice Studio", description: "Real browser speech: dictate into the composer and hear replies read aloud (Web Speech API).", icon: "Mic" },
  { id: "prompt-library", name: "Prompt Library", description: "A curated, insertable library of prompts for code, writing, analysis and media.", icon: "Library" },
  { id: "music-studio", name: "Music Studio", description: "Prompt-to-structure: turn an idea into a full song blueprint — sections, tempo, key, arrangement and a generation prompt.", icon: "Music" },
];

export const PROMPT_LIBRARY: { title: string; prompt: string; tag: string }[] = [
  { title: "Explain like I'm senior", prompt: "Explain the following concept precisely, with one concrete example and one common pitfall:", tag: "Learning" },
  { title: "Code review", prompt: "Review this code for correctness, security and simplicity. Lead with the highest-risk issue:", tag: "Code" },
  { title: "Debug systematically", prompt: "Help me debug this. Form hypotheses first, rank them, and tell me the single cheapest test for each:", tag: "Code" },
  { title: "Turn notes into a plan", prompt: "Turn these rough notes into a sequenced plan with owners and deadlines where implied:", tag: "Work" },
  { title: "Write the hard email", prompt: "Draft a direct but kind email about the following situation. Give me two tones: firm and warm:", tag: "Writing" },
  { title: "Image: cinematic portrait", prompt: "Cinematic portrait prompt — subject, lighting, lens, mood, colour grade, negative prompt:", tag: "Media" },
  { title: "Summarize for a decision", prompt: "Summarize the following for a decision-maker: the decision, options, trade-offs, and your recommendation:", tag: "Analysis" },
  { title: "Song concept", prompt: "Develop this song idea into structure, hook, tempo, key and arrangement:", tag: "Media" },
];

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.round(text.trim().split(/\s+/).filter(Boolean).length * 1.33));
}
export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" }) + " " + fmtTime(ts);
}

/** Extractive summarizer: score sentences by word frequency. Real, offline. */
export function summarizeText(text: string, maxSentences = 3): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
  if (sentences.length <= maxSentences) return clean;
  const freq = new Map<string, number>();
  clean.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).forEach((w) => {
    if (w.length > 3) freq.set(w, (freq.get(w) || 0) + 1);
  });
  const scored = sentences.map((s, i) => ({
    s: s.trim(), i,
    score: s.toLowerCase().split(/\s+/).reduce((acc, w) => acc + (freq.get(w.replace(/[^a-z0-9]/g, "")) || 0), 0),
  }));
  return scored.sort((a, b) => b.score - a.score).slice(0, maxSentences).sort((a, b) => a.i - b.i).map((x) => x.s).join(" ");
}

export function buildImagePrompt(f: { subject: string; style: string; lighting: string; lens: string; mood: string; extras: string }): string {
  const parts = [f.subject, f.style, f.lighting, f.lens, f.mood, f.extras].map((x) => x.trim()).filter(Boolean);
  return parts.join(", ") + "\n\nNegative prompt: blurry, low-res, deformed hands, extra fingers, watermark, text artifacts, oversaturated";
}

export function buildSongBlueprint(f: { idea: string; genre: string; mood: string; tempo: string; keySig: string; vocal: string }): string {
  const bpm = f.tempo || "92";
  return [
    `# ${f.idea || "Untitled"} — Song Blueprint`,
    ``,
    `**Genre:** ${f.genre}  ·  **Mood:** ${f.mood}  ·  **Tempo:** ${bpm} BPM  ·  **Key:** ${f.keySig}  ·  **Vocal:** ${f.vocal}`,
    ``,
    `## Structure`,
    `1. **Intro** (4 bars) — motif from the hook, ${f.mood.toLowerCase()} texture, no drums`,
    `2. **Verse 1** (16 bars) — story setup, sparse arrangement, vocal front`,
    `3. **Pre-Chorus** (8 bars) — rising harmony, drums enter, tension up`,
    `4. **Chorus** (16 bars) — the hook: "${f.idea}" — full arrangement, widest stereo moment`,
    `5. **Verse 2** (16 bars) — new detail, add counter-melody`,
    `6. **Chorus** (16 bars) — add harmonies + octave lift`,
    `7. **Bridge** (8 bars) — strip to piano/vocal, key change tease to ${f.keySig}`,
    `8. **Final Chorus** (16 bars) — everything, ad-libs, gang vocal on the last line`,
    `9. **Outro** (4 bars) — motif alone, resolve`,
    ``,
    `## Generation prompt (for a music model)`,
    `${f.genre}, ${f.mood}, ${bpm} BPM, key of ${f.keySig}, ${f.vocal.toLowerCase()} vocal, hook about "${f.idea}", verse–pre–chorus structure, modern production, memorable topline melody`,
  ].join("\n");
}

/** The Demo (offline) provider's brain: honest, helpful, deterministic-ish. */
export function demoResponse(prompt: string, opts: { effort: string; mode: PermissionMode; appMode: ModeId }): string {
  const p = prompt.trim();
  const lower = p.toLowerCase();
  if (opts.mode === "plan") {
    return [
      `## Plan — no actions taken`,
      ``,
      `You are in **Plan mode**, so I will not execute anything. Here is how I would handle: *"${p.slice(0, 90)}"*`,
      ``,
      `1. **Clarify the goal** — pin down the exact output and deadline.`,
      `2. **Gather context** — pull the relevant notes, memory and workspace files into this thread.`,
      `3. **Draft** — produce a first version in the main panel, checkpointed per turn.`,
      `4. **Propose actions** — saving memory, notes or scheduled follow-ups would appear as approval cards in Ask mode.`,
      `5. **Review & ship** — you approve, I execute, everything lands in Activity + Changes.`,
      ``,
      `Switch to **Ask** or **Auto** in the composer when you want me to actually do it.`,
    ].join("\n");
  }
  if (/summar/i.test(lower) && p.length > 220) {
    const s = summarizeText(p.replace(/^summarize[:\s]*/i, ""), 3);
    return `## Summary\n\n${s}\n\n---\n*Generated locally by the Demo provider's extractive summarizer — no model server was called. Connect Ollama or an OpenAI-compatible endpoint in Settings for abstractive summaries.*`;
  }
  if (/remember|save (this|that) to memory/.test(lower)) {
    return `Got it — I have drafted a **memory action** for you.\n\nIn **Ask** mode it is waiting on the approval card in this thread: approve it and it will appear, fully inspectable and deletable, in the **Memory** tab. In Auto mode I would have saved it instantly.\n\nThis is the Nod lesson, built in from day one: *everything I know about you is visible, editable and erasable — by you.*`;
  }
  if (/schedule|remind|every (day|morning|hour)|watch/.test(lower)) {
    return `I can run that on a schedule. I drafted a **scheduled task action** — approve the card and it will appear under **Schedules**, where you can pause it, edit its interval, or hit **Run now**.\n\nHonest limit: scheduled tasks run while BlackBox is open in your browser. Close the tab and the timer pauses — nothing is secretly running on a server, because there is no BlackBox server. Your data never leaves this machine unless *your* model endpoint does.`;
  }
  if (/image|picture|photo|draw/.test(lower) && opts.appMode === "image") {
    return `## Image Prompt Studio\n\nHere is a production-ready prompt built from your idea:\n\n> ${buildImagePrompt({ subject: p, style: "cinematic composition, ultra-detailed", lighting: "soft directional light with gentle rim light", lens: "shot on 85mm, shallow depth of field", mood: "quiet, confident mood", extras: "natural skin texture, subtle film grain" })}\n\nIf you configure an OpenAI-compatible endpoint with image support in **Settings**, the Image studio will call \`/images/generations\` directly. Until then, the finished prompt above is the deliverable — copy it into any image model.`;
  }
  if (/song|music|lyrics|track/.test(lower) || opts.appMode === "music") {
    return buildSongBlueprint({ idea: p.replace(/^(write|make|create)( a)? (song|track)[^:]*[:\-]?\s*/i, "") || p, genre: "Alt-pop / electronic", mood: "Wistful but driving", tempo: "104", keySig: "A minor", vocal: "Close-mic, intimate" }) + `\n\n---\n*Built by the Music Studio plugin locally. Paste the generation prompt into any music model, or open the Music studio for the full builder.*`;
  }
  if (/code|function|bug|typescript|python|debug/.test(lower)) {
    return `Here is a structured way at that — and remember, unlike a code-only tool, this same thread can also hold the *product* context around the code.\n\n\`\`\`ts\n// BlackBox pattern: checkpoint every turn, approve every side-effect\nasync function runTurn(thread, input) {\n  const plan = await model.plan(input, { effort: "${opts.effort}" });\n  const draft = await model.stream(plan);      // streamed into this panel\n  const actions = extractActions(draft);       // memory / notes / tasks\n  await approvals.gate(actions, thread.mode);  // Ask · Auto · Plan\n  return checkpoint(thread, draft, actions);   // visible in Changes tab\n}\n\`\`\`\n\n**Why this shape wins:** parallel threads stay isolated, every side-effect is either approved by you or logged, and rolling back is just deleting a checkpoint's changes in the Changes tab.\n\nConnect a real model in Settings and I will write the actual code for *your* prompt instead of this pattern.`;
  }
  const long = opts.effort === "high";
  return [
    `**Demo mode reply** — I am BlackBox's built-in offline provider, so no model server was called. Here is a genuinely useful answer to *"${p.slice(0, 110)}"*:`,
    ``,
    `## The short version`,
    `Treat this as a working thread, not a chat box. You can run several of these in parallel (left sidebar), each with its **own model, permission mode and effort** — that is the T3 Code control-plane idea, but for *every* kind of model, not just coding agents.`,
    ``,
    `## What to try next`,
    `1. Type **"remember that …"** and watch an approval card appear (Ask mode).`,
    `2. Open the **Memory**, **Workspace** and **Usage** tabs in the inspector — everything is real and stored locally in your browser.`,
    `3. Create a **scheduled task** and hit Run now.`,
    long ? `4. Open **Plugins** and build an image prompt or a full song blueprint.\n5. Press **Ctrl/⌘ K** — the command palette jumps anywhere.` : `4. Press **Ctrl/⌘ K** for the command palette.`,
    ``,
    `## Going real`,
    `Open **Settings**: start Ollama (\`ollama serve\`) and I will auto-detect your local models, or paste any OpenAI-compatible base URL + key. The key lives only in this browser's local storage and is only ever sent to the endpoint *you* typed.`,
  ].join("\n");
}

/** Detect action intents in a user message and draft proposals. */
export function draftProposals(text: string, thread: Thread): ActionProposal[] {
  const out: ActionProposal[] = [];
  const lower = text.toLowerCase();
  const now = Date.now();
  const rememberMatch = text.match(/remember(?: that)?[:\s]+(.+)/i);
  if (rememberMatch) out.push({ id: uid(), kind: "memory", title: "Save a memory", detail: rememberMatch[1].trim().slice(0, 160), payload: rememberMatch[1].trim(), status: "pending", createdAt: now });
  if (/schedule|remind me|every morning|daily/.test(lower)) out.push({ id: uid(), kind: "task", title: "Create scheduled task", detail: text.slice(0, 140), payload: text, status: "pending", createdAt: now });
  if (/make a note|note this|save a note/.test(lower)) out.push({ id: uid(), kind: "note", title: "Create workspace note", detail: text.slice(0, 140), payload: text, status: "pending", createdAt: now });
  if (/summarize and save|save (the )?summary/.test(lower)) out.push({ id: uid(), kind: "summary", title: "Summarize & save thread", detail: "Save a summary of this thread to Workspace", payload: thread.id, status: "pending", createdAt: now });
  return out;
}
