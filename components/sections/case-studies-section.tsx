import { PLUGINS } from "@/lib/blackbox/engine";
import { getAllDocSlugs } from "@/lib/docs";

/** §5 PROOF, honestly. The v1/v2 pages carried invented stats and invented
 *  named testimonials ("500+ models", "2,500+ users", people who do not
 *  exist). Deleted. What remains is countable in the source code — every
 *  number below is computed from the code or links to where you can count
 *  it yourself. The live counters in the hero cover the "moving" proof. */
function CaseStudiesSection() {
  const docCount = new Set(getAllDocSlugs()).size;
  const facts = [
    { n: "3", label: "Model providers wired into the app", detail: "Demo (offline, built in), Ollama (local), and any OpenAI-compatible endpoint.", href: "https://github.com/Disperse-ai/blackbox/blob/main/lib/blackbox/engine.ts", link: "Count them in engine.ts" },
    { n: String(PLUGINS.length), label: "Plugins bundled in the app", detail: PLUGINS.map((p) => p.name).join(" · ") + ".", href: "https://github.com/Disperse-ai/blackbox/blob/main/lib/blackbox/engine.ts", link: "Read the plugin list" },
    { n: String(docCount), label: "Guides in the documentation", detail: "Every guide is real, written for this app, and readable on this site.", href: "/docs", link: "Read the guides" },
    { n: "0", label: "Servers, accounts or telemetry", detail: "BlackBox runs in your browser and stores its data in your browser. There is no BlackBox backend to send anything to.", href: "https://github.com/Disperse-ai/blackbox", link: "Verify it in the source" },
  ];
  return (
    <section aria-label="Proof" style={{ padding: "var(--space-8) var(--space-3)" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <h2 style={{ fontSize: "clamp(28px,4vw,40px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Count what ships.</h2>
        <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)", maxWidth: 640, lineHeight: 1.6 }}>
          No user counts, no star ratings, no testimonials — BlackBox is new and will not pretend otherwise. Here is what can be checked today.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: "var(--space-3)", marginTop: "var(--space-5)" }}>
          {facts.map((f) => (
            <div key={f.label} className="lift" style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
              <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-accent)", background: "rgba(124,108,240,.14)", borderRadius: 999, padding: "3px 9px" }}>Countable in source</span>
              <div className="tnum" style={{ fontSize: 40, fontWeight: 700, color: "var(--color-ink)" }}>{f.n}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--color-ink)", marginTop: "var(--space-1)" }}>{f.label}</div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--color-ink-muted)", margin: "var(--space-1) 0 var(--space-2)" }}>{f.detail}</p>
              <a href={f.href} className="btn btn-link" {...(f.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{f.link} →</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CaseStudiesSection;
