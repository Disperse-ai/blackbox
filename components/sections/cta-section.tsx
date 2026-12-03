import { BBButton } from "@/components/ui/bb-button";

/** Closing register (§1.4): command again — the SAME command and the SAME
 *  primary CTA as the hero. No new offer, no new words for the same button. */
function CTASection() {
  return (
    <section style={{ padding: "var(--space-8) var(--space-3)" }}>
      <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "center", background: "var(--color-surface)", borderRadius: "var(--radius-xl)", boxShadow: "var(--shadow-lift)", padding: "var(--space-7) var(--space-4)" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Run every model locally.</h2>
        <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-3)", lineHeight: 1.6 }}>
          Free, in your browser, on your machine. Your models, your memory, your call.
        </p>
        <div style={{ display: "flex", gap: "var(--btn-gap)", justifyContent: "center", flexWrap: "wrap", marginTop: "var(--space-5)" }}>
          <BBButton level="primary" size="lg" href="/app">Launch BlackBox for free</BBButton>
          <BBButton level="secondary" size="lg" href="/#live-demo">Try the live demo</BBButton>
        </div>
        <div style={{ marginTop: "var(--space-4)" }}>
          <a href="https://github.com/Disperse-ai/blackbox" target="_blank" rel="noreferrer" className="btn btn-link">Read the source on GitHub →</a>
        </div>
      </div>
    </section>
  );
}

export default CTASection;
