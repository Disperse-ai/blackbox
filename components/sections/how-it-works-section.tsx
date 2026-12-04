"use client";
import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { BBButton } from "@/components/ui/bb-button";
import { demoResponse, draftProposals, estimateTokens, uid, fmtTime, type Thread, type ChatMessage } from "@/lib/blackbox/engine";
import { BUILTIN_BOX, DEFAULT_AGENTS, DEFAULT_POLICY, actionForProposal, buildContext, effectiveDecision, policyForAgent, traceEvent, type TraceEvent } from "@/lib/blackbox/harness";

const STEPS = [
  { n: "01", title: "Open BlackBox", body: "It runs in your browser, on this machine. Sign in locally — your account never leaves the device." },
  { n: "02", title: "Connect a model", body: "Start Ollama and BlackBox finds your local models, or paste an OpenAI-compatible endpoint. The built-in Demo provider works with neither." },
  { n: "03", title: "Give it work", body: "Chat, brief it by voice, build an image prompt, draft a song. Run threads in parallel, each with its own model and permission mode." },
  { n: "04", title: "Approve and watch", body: "Actions arrive as approval cards. Every run leaves a trace — context, policy, tokens — that you can open and read." },
];

/** The prompt this section runs, live, on every press. It contains a
 *  "remember that …" intent on purpose: draftProposals turns it into a real
 *  action proposal, so the policy gate has something real to decide. */
const LIVE_PROMPT = "Remember that I prefer local models, short answers, and full privacy.";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** §4 live element: press the button and a real miniature run executes in
 *  this page, through the same lib code /app uses — buildContext assembles
 *  and token-counts the context, demoResponse generates the reply (streamed
 *  in chunks), draftProposals drafts the actions, and effectiveDecision +
 *  DEFAULT_POLICY gate them. Every trace row is a traceEvent() produced by
 *  that run, appended as the step happens; the finished trace stays exposed.
 *  Reduced motion: the run completes instantly, trace rendered whole. */
function HowItWorksSection() {
  const reduced = useReducedMotion() ?? false;
  const [trace, setTrace] = useState<TraceEvent[]>([]);
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const cancelled = useRef(false);

  useEffect(() => () => { cancelled.current = true; }, []);

  const runLive = async () => {
    if (running) return;
    cancelled.current = false;
    setTrace([]); setOutput(""); setSummary(null); setRunning(true);
    const pace = reduced ? 0 : 380; // pause between traced steps so the run reads as it happens

    // The same agent /app would run this thread under: Operator, from lib.
    const agent = DEFAULT_AGENTS.find((a) => a.id === "operator") ?? DEFAULT_AGENTS[0];
    const now = Date.now();
    const thread: Thread = {
      id: uid(), agentId: agent.id, title: LIVE_PROMPT.slice(0, 42),
      provider: "demo", model: agent.model, mode: agent.mode, effort: agent.effort || "medium",
      appMode: "chat", status: "working", messages: [], proposals: [],
      createdAt: now, updatedAt: now,
    };
    const push = (e: TraceEvent) => setTrace((t) => [...t, e]);

    // 1 — Run record opens, box named (mirrors app/app/page.tsx send()).
    push(traceEvent("queued", "Run queued", `${thread.provider}/${thread.model}`));
    await sleep(pace); if (cancelled.current) return;
    push(traceEvent("system", `Box: ${BUILTIN_BOX.name}`, "Runs in this browser"));
    await sleep(pace); if (cancelled.current) return;

    // 2 — Context assembled and token-counted by the harness, before the call.
    const ctx = buildContext(thread, [], { includeMemory: true, includeHistory: true }, agent);
    push(traceEvent("context", "Context assembled", `${ctx.memories.length} memories · ${ctx.historyMessages} history msgs · ~${ctx.totalTokens} tok`));
    await sleep(pace); if (cancelled.current) return;
    push(traceEvent("system", `Agent config applied: ${agent.name}`, `tools [${agent.tools.join(", ") || "none"}] · budget ${agent.budget ?? 20000} tok · effort ${agent.effort || "medium"} · memory ${agent.memoryAccess === false ? "off" : "on"}`));
    await sleep(pace); if (cancelled.current) return;

    // 3 — Budget gate, checked and traced before any model call.
    const threadTokens = thread.messages.reduce((a, m) => a + (m.tokens || estimateTokens(m.content)), 0);
    const perThreadLimit = agent.budget ? Math.min(20000, agent.budget) : 20000;
    const overBudget = threadTokens + ctx.totalTokens > perThreadLimit;
    push(traceEvent("budget", "Budget check", `thread ~${threadTokens}/${perThreadLimit} tok (agent ${agent.name} budget ${agent.budget ?? 20000})`));
    await sleep(pace); if (cancelled.current) return;
    if (overBudget) {
      push(traceEvent("error", "Run BLOCKED by budget", "Per-thread budget exceeded — nothing was sent to the model"));
      setSummary("Run blocked by the budget gate. The trace above is the whole story.");
      setRunning(false);
      return;
    }

    // 4 — The Demo provider generates the reply; it streams in chunks.
    const userMsg: ChatMessage = { id: uid(), role: "user", content: LIVE_PROMPT, tokens: estimateTokens(LIVE_PROMPT), createdAt: Date.now(), kind: "chat" };
    const full = demoResponse(LIVE_PROMPT, { effort: thread.effort, mode: thread.mode, appMode: thread.appMode });
    push(traceEvent("model", "Model call started", `${thread.provider}/${thread.model} · Demo provider, on this device`));
    const t0 = Date.now();
    if (reduced) {
      setOutput(full);
    } else {
      let i = 0;
      while (i < full.length) {
        i += 14 + Math.floor(Math.random() * 10);
        if (cancelled.current) return;
        setOutput(full.slice(0, i));
        await sleep(30);
      }
    }
    if (cancelled.current) return;
    const modelMs = Date.now() - t0;
    push(traceEvent("model", "Model call finished", `~${estimateTokens(full)} tok streamed`, modelMs));
    await sleep(pace); if (cancelled.current) return;

    // 5 — Checkpoint: the turn lands in this page's thread, as in the app.
    const assistantMsg: ChatMessage = { id: uid(), role: "assistant", content: full, tokens: estimateTokens(full), model: thread.model, createdAt: Date.now(), kind: "chat" };
    const doneThread: Thread = { ...thread, status: "done", messages: [userMsg, assistantMsg], updatedAt: Date.now() };
    push(traceEvent("checkpoint", "Checkpoint written", "Turn + messages checkpointed in this page's thread"));
    await sleep(pace); if (cancelled.current) return;

    // 6 — Proposals drafted from the prompt's intent, gated by policy.
    const proposals = draftProposals(LIVE_PROMPT, doneThread);
    let anyPending = false;
    for (const p of proposals) {
      const action = actionForProposal(p);
      const pol = policyForAgent(DEFAULT_POLICY, agent, action);
      const decision = effectiveDecision(thread.mode, pol);
      push(traceEvent("tool-proposal", `Tool proposed: ${p.title}`, `${action} · mode=${thread.mode} · policy=${pol} → ${decision}`));
      await sleep(pace); if (cancelled.current) return;
      if (decision === "blocked") {
        push(traceEvent("policy", `Policy BLOCKED: ${p.title}`, `${action} is set to Block in the trust table`));
      } else if (decision === "pending") {
        anyPending = true;
        push(traceEvent("approval", `Approval requested: ${p.title}`, "Waiting on your approval — in the full app this lands in the Approvals inbox; nothing executes from this page"));
      } else if (decision === "execute") {
        push(traceEvent("execution", `Executed: ${p.title}`, "Policy allowed it without asking (Auto mode)"));
      }
      await sleep(pace); if (cancelled.current) return;
    }

    const tokensEst = ctx.totalTokens + estimateTokens(LIVE_PROMPT) + estimateTokens(full);
    setSummary(`Finished — run status: ${anyPending ? "waiting-approval" : "done"} · ~${tokensEst} tokens estimated for this run (context + prompt + reply, counted by estimateTokens).`);
    setRunning(false);
  };

  return (
    <section id="how-it-works" style={{ padding: "var(--space-8) var(--space-3)" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <h2 style={{ fontSize: "clamp(28px,4vw,40px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Start in four steps.</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: "var(--space-3)", marginTop: "var(--space-5)" }}>
          {STEPS.map((s) => (
            <div key={s.n} style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
              <div className="tnum" style={{ fontSize: 13, fontWeight: 700, color: "var(--color-accent)" }}>{s.n}</div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-ink)", margin: "var(--space-2) 0 var(--space-1)" }}>{s.title}</h3>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: "var(--color-ink-muted)", margin: 0 }}>{s.body}</p>
            </div>
          ))}
        </div>

        <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-card)", padding: "var(--space-4)", marginTop: "var(--space-4)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)", flexWrap: "wrap" }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-ink)", margin: 0 }}>Watch a run leave a trace</h3>
              <p style={{ fontSize: 13.5, color: "var(--color-ink-muted)", margin: "var(--space-1) 0 0", maxWidth: 640, lineHeight: 1.6 }}>
                This is a live run, not a recording. It executes the app&apos;s own engine code — <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>buildContext</code>, <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>demoResponse</code>, <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>draftProposals</code> and the harness policy gate from <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>lib/blackbox</code> — with the Demo provider, on this device. The prompt: &ldquo;{LIVE_PROMPT}&rdquo;
              </p>
            </div>
            <BBButton level="secondary" loading={running} onClick={() => { void runLive(); }}>{trace.length > 0 && !running ? "Run it live again" : "Run it live"}</BBButton>
          </div>

          {(running || output) && (
            <div style={{ background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", padding: "var(--space-3)", marginTop: "var(--space-3)", maxHeight: 260, overflowY: "auto" }} aria-label="Streamed reply from the live run">
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-ink-muted)", marginBottom: "var(--space-2)" }}>Reply · Demo provider · streaming on this device</div>
              <pre style={{ whiteSpace: "pre-wrap", fontFamily: "var(--font-sans)", fontSize: 13.5, lineHeight: 1.65, color: "var(--color-ink)", margin: 0 }}>{output || "…"}</pre>
            </div>
          )}

          <div style={{ marginTop: "var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)", minHeight: 48 }} aria-live="polite">
            {trace.length === 0 && !running && <p style={{ fontSize: 13.5, color: "var(--color-ink-muted)", margin: 0 }}>Nothing has run yet. Press the button — a real run executes here and its trace stays here to read.</p>}
            {trace.map((e) => (
              <div key={e.id} style={{ display: "flex", gap: "var(--space-3)", alignItems: "baseline", background: "var(--color-surface-2)", borderRadius: "var(--radius-sm)", padding: "var(--space-2) var(--space-3)" }}>
                <span className="tnum" style={{ fontSize: 12, color: "var(--color-ink-muted)", flex: "none" }}>{fmtTime(e.at)}</span>
                <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--color-accent)", flex: "none" }}>{e.kind}</code>
                <span style={{ fontSize: 13.5, color: "var(--color-ink)" }}>
                  <strong style={{ fontWeight: 600 }}>{e.label}</strong>
                  {e.detail && <span style={{ color: "var(--color-ink-muted)" }}> — {e.detail}</span>}
                  {typeof e.ms === "number" && <span className="tnum" style={{ color: "var(--color-ink-muted)" }}> · {e.ms}ms</span>}
                </span>
              </div>
            ))}
            {summary && !running && (
              <p style={{ fontSize: 13, color: "var(--color-ink-muted)", margin: 0 }}>{summary} Finished — and it stays finished. That is the whole point of a trace.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
