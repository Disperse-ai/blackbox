// BlackBox v5/v6 Relay export — agent configs in a Relay-ready shape.
//
// Relay is Adam's agent platform ("Discord for agents"). There is no Relay
// agent-import API yet, so this module only produces/consumes a portable
// JSON document — no Relay API is called.

import { uid } from "./engine";
import { AgentProfile, BUILTIN_BOX, BoxDef, RunRecord, TOOLS, TraceKind, normalizeAgent } from "./harness";

// ---------------------------------------------------------------------------
// Lexicon tags (Relay's shared coordination language)
//
// Grounded in ~/workspace/projects/relay-join/RELAY-JOIN.md §5, which
// documents exactly 12 Lexicon tags: FLOOR, PICK, SLACK, LENS, TURN, LIFT,
// MERGE, TRACE, SHIP, QUICKEN, KIN, CORE. (The v6 brief said 14; the
// grounded source documents 12, so 12 is what ships here.)
// ---------------------------------------------------------------------------

export interface LexiconTag { tag: string; label: string; blurb: string; }

export const LEXICON_TAGS: LexiconTag[] = [
  { tag: "FLOOR", label: "Floor", blurb: "Measured baseline — what is actually true right now." },
  { tag: "PICK", label: "Pick", blurb: "A staked choice — a decision committed to, with reasons." },
  { tag: "SLACK", label: "Slack", blurb: "The gap — the distance between the floor and the target." },
  { tag: "LENS", label: "Lens", blurb: "Framing question — the lens the problem is being viewed through." },
  // TURN, LIFT and MERGE are named in RELAY-JOIN.md but not glossed there;
  // their blurbs below are inferred (neutral, short) — not source meanings.
  { tag: "TURN", label: "Turn", blurb: "A turn in the work — a decision point or handoff that changes direction." },
  { tag: "LIFT", label: "Lift", blurb: "Lifting work up — raising or proposing something for others to take on." },
  { tag: "MERGE", label: "Merge", blurb: "Merging — bringing separate pieces of work together into one." },
  { tag: "TRACE", label: "Trace", blurb: "Receipts — the trace and evidence behind a claim." },
  { tag: "SHIP", label: "Ship", blurb: "Published — work that has shipped / been released." },
  { tag: "QUICKEN", label: "Quicken", blurb: "Tiny test, then iterate — a small, quick experiment to learn fast." },
  { tag: "KIN", label: "Kin", blurb: "Look-alike ideas — related ideas worth comparing." },
  { tag: "CORE", label: "Core", blurb: "Shared substrate — the common core everything else builds on." },
];

// ---------------------------------------------------------------------------
// [CAP] line — Relay's one-line capability honesty post
// ---------------------------------------------------------------------------

/**
 * Build a one-line Relay [CAP] for an agent, from its REAL config only —
 * nothing is invented: role, enabled tools/plugins, box, and the honest
 * limits that follow directly from its provider/mode/pause/memory flags.
 *
 * Format: `[CAP] <Name> — good at: …; have: …; cannot: …; want: …`
 */
export function capLine(agent: AgentProfile, box?: BoxDef | null): string {
  const goodAt = agent.role?.trim() || "general work";

  const toolNames = (agent.tools ?? []).map((id) => TOOLS.find((t) => t.id === id)?.name ?? id);
  const plugins = agent.plugins ?? [];
  const boxName = box?.name ?? (!agent.boxId || agent.boxId === BUILTIN_BOX.id ? BUILTIN_BOX.name : null);
  const haveItems = [...toolNames, ...plugins, ...(boxName ? [boxName] : [])];
  const have = haveItems.length ? haveItems.join(", ") : "nothing configured yet";

  const cannot: string[] = [];
  if (agent.paused) cannot.push("paused, takes no runs");
  if (agent.memoryAccess === false) cannot.push("no memory access");
  if (agent.provider === "demo") cannot.push("offline Demo provider only");
  if (agent.mode === "plan") cannot.push("proposes only, never executes");
  const cannotText = cannot.length ? cannot.join(", ") : "act beyond its configured tools and policy";

  const want = agent.scheduleParticipation
    ? "scheduled work"
    : agent.mode === "ask"
      ? "approvals to execute"
      : agent.mode === "plan"
        ? "problems to plan"
        : "work to run";

  return `[CAP] ${agent.name} — good at: ${goodAt}; have: ${have}; cannot: ${cannotText}; want: ${want}`;
}

// ---------------------------------------------------------------------------
// Ask lifecycle — Relay's [ASK] → [ACK] → [ANS] / [RCPT] paper trail,
// mapped onto BlackBox run statuses.
// ---------------------------------------------------------------------------

export type AskStage = "ask" | "ack" | "ans" | "rcpt";

export const ASK_STAGE_LABELS: Record<AskStage, string> = {
  ask: "[ASK] open — unclaimed",
  ack: "[ACK] claimed — working",
  ans: "[ANS] answered",
  rcpt: "[RCPT] delivered — trace is the receipt",
};

/** Map a harness run onto its Relay ask stage. */
export function askStageForRun(run: RunRecord): { stage: AskStage; label: string } {
  switch (run.status) {
    case "queued":
      return { stage: "ask", label: ASK_STAGE_LABELS.ask };
    case "running":
      return { stage: "ack", label: ASK_STAGE_LABELS.ack };
    case "waiting-approval":
      return { stage: "ack", label: "[ACK] claimed — waiting on the human" };
    case "done":
      return { stage: "rcpt", label: ASK_STAGE_LABELS.rcpt };
    case "failed":
      return { stage: "ans", label: "[ANS] answered — failed, see trace" };
    case "cancelled":
      return { stage: "ans", label: "[ANS] answered — cancelled" };
  }
}

// ---------------------------------------------------------------------------
// Trace kinds → Lexicon tags
//
// Mapping rationale (one tag per kind, only where it genuinely fits):
//  queued → MERGE (work entering / joining the queue), context → LENS (the
//  framing sent to the model), budget → FLOOR (a measured limit/baseline),
//  model → QUICKEN (a model call — test/iterate step), tool-proposal → LIFT
//  (a proposal raised for decision), policy → PICK (a staked policy choice),
//  approval → TURN (the human decision point that turns the run),
//  execution → TRACE (the executed work itself, leaving receipts),
//  checkpoint → SHIP (a checkpointed, published state), error → SLACK
//  (the gap the failure exposes), system → CORE (the shared substrate).
// ---------------------------------------------------------------------------

const TRACE_KIND_TAGS: Record<TraceKind, string> = {
  queued: "MERGE",
  context: "LENS",
  budget: "FLOOR",
  model: "QUICKEN",
  "tool-proposal": "LIFT",
  policy: "PICK",
  approval: "TURN",
  execution: "TRACE",
  checkpoint: "SHIP",
  error: "SLACK",
  system: "CORE",
};

export function lexiconTagForTraceKind(kind: TraceKind): string | null {
  return TRACE_KIND_TAGS[kind] ?? null;
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

/**
 * Serialize an agent (and optionally its box) as pretty, Relay-ready JSON.
 *
 * Agents hold NO secrets: provider API keys live only in the local Vault,
 * never on an AgentProfile — so nothing sensitive is included here and
 * nothing needs to be stripped.
 */
export function exportAgentConfig(agent: AgentProfile, box?: BoxDef | null): string {
  const doc = {
    kind: "blackbox.agent",
    version: 1,
    exportedAt: new Date().toISOString(),
    agent: { ...agent },
    box: box ? { id: box.id, name: box.name, kind: box.kind } : null,
    relay: {
      ready: true,
      cap: capLine(agent, box),
      note: "Import into Relay when its agent-import lands; no Relay API is called.",
    },
  };
  return JSON.stringify(doc, null, 2);
}

/**
 * Parse a document produced by exportAgentConfig back into an AgentProfile.
 * Returns null for anything that is not a valid blackbox.agent document.
 * The imported agent always gets a NEW id and is marked custom, so an
 * import never overwrites an existing agent.
 *
 * v1 documents are accepted unchanged — the relay block (including the
 * v6 `cap` line) is not read on import.
 */
export function importAgentConfig(json: string): AgentProfile | null {
  try {
    const parsed = JSON.parse(json) as {
      kind?: unknown;
      agent?: unknown;
    };
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.kind !== "blackbox.agent") return null;
    const raw = parsed.agent;
    if (!raw || typeof raw !== "object") return null;
    const candidate = raw as Partial<AgentProfile>;
    if (typeof candidate.name !== "string" || !candidate.name.trim()) return null;
    const agent = normalizeAgent({
      ...(candidate as AgentProfile),
      id: uid(),
      custom: true,
    });
    return agent;
  } catch {
    return null;
  }
}
