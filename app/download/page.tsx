import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { BBButton } from "@/components/ui/bb-button";
import { Apple, AppWindow, Terminal } from "lucide-react";

const PLATFORMS = [
  { icon: AppWindow, name: "Windows", note: "Native installers are not published yet. The web app above is the full product today." },
  { icon: Apple, name: "macOS", note: "Native installers are not published yet. The web app above is the full product today." },
  { icon: Terminal, name: "Linux", note: "Native installers are not published yet. The web app above is the full product today." },
];

/** Honest download page: the product that exists is the web app, so the one
 *  primary launches it. No fake installer buttons, nothing disabled. */
export default function DownloadPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <Navbar />
      <main style={{ padding: "var(--space-8) var(--space-3)" }}>
        <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "center" }}>
          <h1 style={{ fontSize: "clamp(34px,5vw,52px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Launch BlackBox in your browser.</h1>
          <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-3)", lineHeight: 1.6, maxWidth: 620, marginLeft: "auto", marginRight: "auto" }}>
            No installer exists yet — and none is needed. The full app runs as a web app on this device, with your data stored locally in your browser.
          </p>
          <div style={{ display: "flex", gap: "var(--btn-gap)", justifyContent: "center", flexWrap: "wrap", marginTop: "var(--space-5)" }}>
            <BBButton level="primary" size="lg" href="/app">Launch BlackBox for free</BBButton>
            <BBButton level="secondary" size="lg" href="https://github.com/Disperse-ai/blackbox">Follow progress on GitHub</BBButton>
          </div>
          <div style={{ marginTop: "var(--space-3)" }}>
            <a href="/docs/getting-started" className="btn btn-link">Read the quick start →</a>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "var(--space-3)", marginTop: "var(--space-7)", textAlign: "left" }}>
            {PLATFORMS.map((p) => (
              <div key={p.name} style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
                <p.icon size={22} style={{ color: "var(--color-accent)" }} />
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-ink)", margin: "var(--space-2) 0 var(--space-1)" }}>{p.name}</h2>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--color-ink-muted)", margin: 0 }}>{p.note}</p>
              </div>
            ))}
          </div>

          <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", marginTop: "var(--space-4)", textAlign: "left", boxShadow: "var(--shadow-card)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-ink)", margin: 0 }}>Running local models</h2>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: "var(--color-ink-muted)", margin: "var(--space-2) 0 0" }}>
              Install Ollama on this machine, pull a model (for example <code style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>ollama pull llama3.2</code>), then open BlackBox — it detects your local models automatically. Small models run well on <span className="tnum">8 GB</span> of RAM; larger ones prefer <span className="tnum">16 GB</span> or more.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
