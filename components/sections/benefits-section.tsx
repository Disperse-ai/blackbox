import { MessageSquare, Image as ImageIcon, Mic, Music, Brain, ShieldCheck } from "lucide-react";

const BENEFITS = [
  { icon: MessageSquare, title: "Chat with any model", body: "Run Ollama models on your machine, or point BlackBox at any OpenAI-compatible endpoint. Switch models per thread, mid-conversation.", tint: "rgba(56,189,248,.15)", fg: "#7dd3fc", href: "/docs/building-a-chatbot", link: "Read the chatbot guide" },
  { icon: ImageIcon, title: "Build image prompts", body: "Compose subject, style, lighting, lens and mood into production-ready prompts, and generate through your own endpoint when it supports images.", tint: "rgba(251,113,133,.15)", fg: "#fda4af", href: "/docs/image-generation", link: "Read the image guide" },
  { icon: Mic, title: "Talk to it", body: "Push to talk with your browser's speech recognition, hear replies spoken back, and run a morning briefing hands-free.", tint: "rgba(34,211,238,.15)", fg: "#67e8f9", href: "/docs/voice-interfaces", link: "Read the voice guide" },
  { icon: Music, title: "Draft full songs", body: "Turn an idea into a structured blueprint — verses, chorus, tempo, key — plus a generation prompt for any music model.", tint: "rgba(244,114,182,.15)", fg: "#f9a8d4", href: "/app", link: "Open the Music studio" },
  { icon: Brain, title: "Inspect its memory", body: "Everything BlackBox remembers sits in one list you can read, edit and delete. Nothing is hidden, nothing syncs anywhere.", tint: "rgba(124,108,240,.18)", fg: "#a79bfa", href: "/docs/basic-concepts", link: "Read how memory works" },
  { icon: ShieldCheck, title: "Approve every action", body: "Plan, Ask or Auto per thread. In Ask mode, memory saves, notes and schedules wait for your click before they happen.", tint: "rgba(251,191,36,.15)", fg: "#fcd34d", href: "/docs/basic-concepts", link: "Read how approvals work" },
];

/** Product register (§1.4): demonstrate, don't decorate. One accent, flat
 *  tonal surfaces, squircle radii, token spacing (96px section rhythm). */
function BenefitsSection() {
  return (
    <section id="features" style={{ padding: "var(--space-8) var(--space-3)" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <h2 style={{ fontSize: "clamp(28px,4vw,40px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Every model type. One home.</h2>
        <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)", maxWidth: 620, lineHeight: 1.6 }}>
          Six capabilities share one memory, one approval policy and one history — because they live in one app.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: "var(--space-3)", marginTop: "var(--space-5)" }}>
          {BENEFITS.map((b) => (
            <div key={b.title} className="lift" style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
              <span style={{ width: 44, height: 44, borderRadius: "var(--radius-sm)", background: (b as any).tint, color: (b as any).fg, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <b.icon size={20} />
              </span>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--color-ink)", margin: "var(--space-3) 0 var(--space-1)" }}>{b.title}</h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--color-ink-muted)", margin: 0 }}>{b.body}</p>
              <a href={(b as any).href} className="btn btn-tertiary" style={{ marginTop: "var(--space-3)", padding: 0, height: "auto" }}>{(b as any).link} →</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default BenefitsSection;
