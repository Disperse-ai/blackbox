import { BBButton } from "@/components/ui/bb-button";
import { LiveDemo } from "@/components/sections/live-demo";

/** §1 hero: command headline (A3: 4 words, imperative), one-sentence subhead
 *  (A4: category nouns, no adjectives, one mild turn), verb+outcome+cost CTAs,
 *  and §4: the product itself, live — no screenshot, no mockup. */
function HeroSection() {
  return (
    <section style={{ paddingTop: "var(--space-8)", paddingBottom: "var(--space-7)", paddingLeft: "var(--space-3)", paddingRight: "var(--space-3)" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto", textAlign: "center" }}>
        <h1 style={{ fontSize: "clamp(40px, 6vw, 68px)", fontWeight: 300, letterSpacing: "-0.03em", lineHeight: 1.05, color: "var(--color-ink)", margin: 0 }}>
          Run every model locally.
        </h1>
        <p style={{ fontSize: 19, lineHeight: 1.55, color: "var(--color-ink-muted)", maxWidth: 640, margin: "var(--space-4) auto 0" }}>
          BlackBox runs chat, image, voice and music models — plus memory, approvals and schedules — in one app on your machine.
        </p>
        <div style={{ display: "flex", gap: "var(--btn-gap)", justifyContent: "center", flexWrap: "wrap", marginTop: "var(--space-5)" }}>
          <BBButton level="primary" size="lg" href="/app">Launch BlackBox for free</BBButton>
          <BBButton level="secondary" size="lg" href="#live-demo">Try the live demo</BBButton>
        </div>
        <p style={{ fontSize: 13, color: "var(--color-ink-muted)", marginTop: "var(--space-3)" }}>
          Free. No account, no server, no upload — the demo below is the real engine.
        </p>
        <div style={{ marginTop: "var(--space-6)" }}>
          <LiveDemo />
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
