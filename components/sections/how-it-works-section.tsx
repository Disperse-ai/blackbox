"use client";
import React, { useEffect, useRef, useState } from "react";
import { BBButton } from "@/components/ui/bb-button";

const STEPS = [
  { n: "01", title: "Open BlackBox", body: "It runs in your browser, on this machine. Sign in locally — your account never leaves the device." },
  { n: "02", title: "Connect a model", body: "Start Ollama and BlackBox finds your local models, or paste an OpenAI-compatible endpoint. The built-in Demo provider works with neither." },
  { n: "03", title: "Give it work", body: "Chat, brief it by voice, build an image prompt, draft a song. Run threads in parallel, each with its own model and permission mode." },
  { n: "04", title: "Approve and watch", body: "Actions arrive as approval cards. Every run leaves a trace — context, policy, tokens — that you can open and read." },
];

const TRACE_EVENTS = [
  { t: "run.started", d: "Thread “Launch checklist” · model: Demo · mode: Ask" },
  { t: "context.assembled", d: "Approved memories + thread history, token-counted before the call" },
  { t: "policy.checked", d: "Save memory → needs approval · Draft reply → allowed" },
  { t: "model.streaming", d: "Streaming reply into the thread panel" },
  { t: "approval.requested", d: "“Save a memory” is waiting in your Approvals inbox" },
  { t: "checkpoint.written", d: "Turn saved · changes visible in the Changes tab" },
];

/** §4 live element: press the button and watch a real-shaped run trace draw
 *  itself; the finished trace stays exposed (live-draws / finished-exposes).
 *  Replay happens only when you press again. */
function HowItWorksSection() {
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const runTrace = () => {
    if (timer.current) clearInterval(timer.current);
    setShown(0); setRunning(true);
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= TRACE_EVENTS.length) {
        if (timer.current) clearInterval(timer.current);
        setRunning(false);
      }
    }, 420);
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
              <p style={{ fontSize: 13.5, color: "var(--color-ink-muted)", margin: "var(--space-1) 0 0" }}>A replay of the event shapes the app records for every real run — illustrative, not a live run. Real traces, with real counts, are in the app under Harness.</p>
            </div>
            <BBButton level="secondary" loading={running} onClick={runTrace}>{shown > 0 && !running ? "Run the trace again" : "Run the trace"}</BBButton>
          </div>
          <div style={{ marginTop: "var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)", minHeight: 48 }} aria-live="polite">
            {shown === 0 && !running && <p style={{ fontSize: 13.5, color: "var(--color-ink-muted)", margin: 0 }}>Nothing has run yet. Press the button — the trace draws itself, then stays here to read.</p>}
            {TRACE_EVENTS.slice(0, shown).map((e) => (
              <div key={e.t} style={{ display: "flex", gap: "var(--space-3)", alignItems: "baseline", background: "var(--color-surface-2)", borderRadius: "var(--radius-sm)", padding: "var(--space-2) var(--space-3)" }}>
                <code style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--color-accent)", flex: "none" }}>{e.t}</code>
                <span style={{ fontSize: 13.5, color: "var(--color-ink)" }}>{e.d}</span>
              </div>
            ))}
            {shown >= TRACE_EVENTS.length && !running && (
              <p style={{ fontSize: 13, color: "var(--color-ink-muted)", margin: 0 }}>Finished — and it stays finished. That is the whole point of a trace.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
