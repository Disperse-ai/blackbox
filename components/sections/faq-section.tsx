"use client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

/** Truthful answers only (§5 applies to words too). If a capability needs
 *  your own endpoint, the answer says so. */
const FAQS = [
  { q: "What does BlackBox cost?", a: "Nothing. BlackBox is free: it runs in your browser, and the built-in Demo provider needs no account and no key. If you connect your own model endpoint, that provider's pricing is between you and them — BlackBox never sees a bill and takes no cut." },
  { q: "Which models can I run?", a: "Any model Ollama serves on your machine, and any model behind an OpenAI-compatible chat endpoint. The built-in Demo provider answers offline with local tools — a real extractive summarizer, an image-prompt builder and a song-blueprint builder — so the app is useful before you connect anything." },
  { q: "Does BlackBox generate images, voice and music?", a: "Honestly, by parts. Images: the studio builds production-ready prompts and calls /images/generations when your endpoint supports it. Voice: speech in and out uses your browser's built-in speech recognition and synthesis. Music: the studio produces a full song blueprint and a generation prompt for a music model. BlackBox does not host media models of its own." },
  { q: "Where does my data go?", a: "Nowhere by default. Threads, memory, notes, schedules and settings live in your browser's local storage, and prompts go only to the endpoint you configured — Ollama on your own machine, or the URL you pasted. There is no BlackBox server." },
  { q: "How do approvals work?", a: "Each thread runs in Plan, Ask or Auto mode. Plan only proposes. Ask shows an approval card before any side-effect — saving memory, writing a note, creating a schedule — and nothing happens until you approve it. Auto executes and logs everything to Activity and the Approvals inbox either way." },
  { q: "Is the source available?", a: "Yes — the full source is public on GitHub. Read it, run it, file issues. The plugin system ships with bundled plugins today; the docs describe the architecture they are built on." },
  { q: "What do I need to run local models?", a: "A machine that can run Ollama and the models you pick. Small models (1–3B parameters) run comfortably on 8 GB of RAM; larger models want 16 GB or more and reward a GPU. BlackBox itself is just a web page." },
];

function FAQSection() {
  return (
    <section style={{ padding: "var(--space-8) var(--space-3)" }}>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <h2 style={{ fontSize: "clamp(28px,4vw,40px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0, textAlign: "center" }}>Questions, answered straight.</h2>
        <Accordion type="single" collapsible style={{ marginTop: "var(--space-5)" }}>
          {FAQS.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`} style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "0 var(--space-4)", marginBottom: "var(--space-2)", boxShadow: "var(--shadow-card)", border: "none" }}>
              <AccordionTrigger style={{ fontSize: 16, color: "var(--color-ink)", textAlign: "left" }}>{f.q}</AccordionTrigger>
              <AccordionContent style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--color-ink-muted)" }}>{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p style={{ textAlign: "center", marginTop: "var(--space-4)", fontSize: 15, color: "var(--color-ink-muted)" }}>
          Still curious? <a href="/app" className="btn btn-tertiary" style={{ padding: 0, height: "auto" }}>Launch BlackBox for free</a> and poke at the real thing.
        </p>
      </div>
    </section>
  );
}

export default FAQSection;
