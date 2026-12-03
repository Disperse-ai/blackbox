import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { BBButton } from "@/components/ui/bb-button";
import { Check } from "lucide-react";

const INCLUDED = [
  "Chat, image, voice and music studios",
  "Parallel threads, each with its own model and permission mode",
  "Memory, workspace notes and schedules — stored on your device",
  "Approval cards for every side-effect (Plan · Ask · Auto)",
  "Ollama and OpenAI-compatible providers, plus the offline Demo provider",
  "Run traces, usage accounting and data export",
];

const FAQS = [
  { q: "What does BlackBox charge?", a: "Nothing. There is no paid tier, no usage meter and no checkout, because there is no BlackBox server and no BlackBox account. This page will change before any of that does." },
  { q: "Do the models cost money?", a: "Local models through Ollama are free. If you connect a paid OpenAI-compatible endpoint, that provider bills you directly at their rates — BlackBox never sees the bill and adds nothing on top." },
  { q: "Is there an enterprise plan?", a: "No. There is one BlackBox and everyone gets all of it. If your team needs something that does not exist yet, open an issue on GitHub and ask for it in the open." },
];

/** Pricing register (§1.4): plain clarity. One plan because one plan is the
 *  truth: free. One primary on the page. */
export default function PricingPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <Navbar />
      <main style={{ padding: "var(--space-8) var(--space-3)" }}>
        <div style={{ maxWidth: 880, margin: "0 auto" }}>
          <h1 style={{ fontSize: "clamp(34px,5vw,52px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0, textAlign: "center" }}>BlackBox is free.</h1>
          <p style={{ color: "var(--color-ink-muted)", fontSize: 17, textAlign: "center", marginTop: "var(--space-3)", lineHeight: 1.6 }}>
            One plan. Everything included. It runs on your machine, so there is nothing to meter and nobody to bill.
          </p>
          <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-xl)", boxShadow: "var(--shadow-lift)", padding: "var(--space-6)", marginTop: "var(--space-6)" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: "var(--space-2)", flexWrap: "wrap" }}>
              <span className="tnum" style={{ fontSize: 52, fontWeight: 700, color: "var(--color-ink)" }}>$0</span>
              <span style={{ color: "var(--color-ink-muted)", fontSize: 15 }}>forever · no card · no account</span>
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: "var(--space-4) 0", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "var(--space-2)" }}>
              {INCLUDED.map((f) => (
                <li key={f} style={{ display: "flex", gap: "var(--space-2)", fontSize: 14.5, color: "var(--color-ink)", lineHeight: 1.55 }}>
                  <Check size={16} style={{ color: "var(--color-accent)", flex: "none", marginTop: 3 }} />{f}
                </li>
              ))}
            </ul>
            <BBButton level="primary" size="lg" href="/app">Launch BlackBox for free</BBButton>
          </div>

          <div style={{ marginTop: "var(--space-7)", display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            {FAQS.map((f) => (
              <div key={f.q}>
                <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--color-ink)", margin: 0 }}>{f.q}</h2>
                <p style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--color-ink-muted)", margin: "var(--space-1) 0 0" }}>{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
