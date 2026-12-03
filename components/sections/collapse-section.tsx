"use client";
import React, { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from "framer-motion";
import { MessageSquare, Image as ImageIcon, Mic, Music, CalendarClock, ShieldCheck, Brain, Gauge } from "lucide-react";

/** SIGNATURE MOTION (DESIGN.md): "The Collapse" — Ramp's mechanic, BlackBox's
 *  content. Scattered per-model tools converge, as you scroll, into one
 *  command center. Scroll-scrubbed via useScroll; its duration is the stage
 *  length (--motion-signature-stage: 220vh). End state is the product claim
 *  and holds constant. prefers-reduced-motion → static end state. */

interface CardDef {
  icon: React.ReactNode; title: string; body: string;
  sx: number; sy: number; sr: number; // start: scattered
  ex: number; ey: number;             // end: tidy ring around the panel
}

const CARDS: CardDef[] = [
  { icon: <MessageSquare size={14} />, title: "Chat thread", body: "“Draft a reply to Maya Chen about invoice INV-1042…”", sx: -430, sy: -190, sr: -7, ex: -400, ey: -215 },
  { icon: <ImageIcon size={14} />, title: "Image studio", body: "“harbour at dawn, 85mm, soft rim light”", sx: 420, sy: -200, sr: 6, ex: 400, ey: -215 },
  { icon: <Mic size={14} />, title: "Voice session", body: "Morning briefing · 0:42 · spoken aloud", sx: -460, sy: 40, sr: 5, ex: -415, ey: -20 },
  { icon: <Music size={14} />, title: "Music blueprint", body: "Harbour Lights — 104 BPM · A minor", sx: 450, sy: 30, sr: -5, ex: 415, ey: -20 },
  { icon: <CalendarClock size={14} />, title: "Schedule", body: "Weekday briefing · 7:30 AM · on", sx: -420, sy: 190, sr: 4, ex: -400, ey: 175 },
  { icon: <ShieldCheck size={14} />, title: "Approval", body: "Save a memory — waiting for you", sx: 60, sy: -250, sr: -3, ex: 0, ey: -235 },
  { icon: <Brain size={14} />, title: "Memory", body: "“Prefers local models and short answers.”", sx: -40, sy: 250, sr: 3, ex: 0, ey: 225 },
  { icon: <Gauge size={14} />, title: "Usage", body: "48,210 tokens today · $0.00 spent", sx: 430, sy: 185, sr: -6, ex: 400, ey: 175 },
];

function MiniCard({ def, progress, reduced }: { def: CardDef; progress: MotionValue<number>; reduced: boolean }) {
  const x = useTransform(progress, [0, 1], [def.sx, def.ex]);
  const y = useTransform(progress, [0, 1], [def.sy, def.ey]);
  const rotate = useTransform(progress, [0, 1], [def.sr, 0]);
  const opacity = useTransform(progress, [0, 0.55, 1], [1, 0.55, 0.28]);
  const scale = useTransform(progress, [0, 1], [1, 0.82]);
  const style = reduced
    ? { x: def.ex, y: def.ey, opacity: 0.28, scale: 0.82 }
    : { x, y, rotate, opacity, scale };
  return (
    <motion.div style={{ ...style, position: "absolute", left: "50%", top: "50%", width: 218, marginLeft: -109, marginTop: -44, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", padding: "var(--space-2) var(--space-3)", boxShadow: "var(--shadow-card)", zIndex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", color: "var(--color-accent)", fontSize: 12, fontWeight: 700 }}>
        {def.icon}<span style={{ color: "var(--color-ink)" }}>{def.title}</span>
      </div>
      <div style={{ fontSize: 12, color: "var(--color-ink-muted)", marginTop: "var(--space-1)", lineHeight: 1.45 }}>{def.body}</div>
    </motion.div>
  );
}

export function CollapseSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const headAOpacity = useTransform(scrollYProgress, [0, 0.3, 0.48], [1, 1, 0]);
  const headBOpacity = useTransform(scrollYProgress, [0.52, 0.72, 1], [0, 1, 1]);
  const panelOpacity = useTransform(scrollYProgress, [0.42, 0.7, 1], [0, 1, 1]);
  const panelScale = useTransform(scrollYProgress, [0.42, 1], [0.86, 1]);
  const panelY = useTransform(scrollYProgress, [0.42, 1], [28, 0]);
  const linesOpacity = useTransform(scrollYProgress, [0, 0.4, 0.6], [0.5, 0.35, 0]);

  const panelStyle = reduced ? { opacity: 1 } : { opacity: panelOpacity, scale: panelScale, y: panelY };

  return (
    <section aria-label="Every model, one command center" ref={ref} style={{ height: reduced ? "auto" : "var(--motion-signature-stage)", position: "relative" }}>
      <div style={{ position: reduced ? "relative" : "sticky", top: 0, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "var(--space-6) var(--space-3)", overflow: "hidden" }}>
        <div style={{ position: "relative", height: 120, width: "100%", maxWidth: 760, textAlign: "center" }}>
          <motion.div style={{ opacity: reduced ? 0 : headAOpacity, position: "absolute", inset: 0 }}>
            <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Every model in its own tab.</h2>
            <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)" }}>Chat in one app. Images in another. Voice in a third. Nothing shares memory, nothing asks first.</p>
          </motion.div>
          <motion.div style={{ opacity: reduced ? 1 : headBOpacity, position: "absolute", inset: 0 }}>
            <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Now run them all.</h2>
            <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)" }}>One command center — every model, memory, approval and schedule in one place.</p>
          </motion.div>
        </div>

        <div style={{ position: "relative", width: "100%", maxWidth: 1120, height: 560 }}>
          {!reduced && (
            <motion.svg style={{ opacity: linesOpacity, position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0 }} viewBox="0 0 1120 560" fill="none" aria-hidden="true">
              <path d="M120 90 C 400 200, 700 120, 1000 240" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
              <path d="M140 470 C 420 340, 720 460, 990 330" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
              <path d="M560 40 C 520 220, 620 340, 560 520" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
            </motion.svg>
          )}
          {CARDS.map((d) => <MiniCard key={d.title} def={d} progress={scrollYProgress} reduced={reduced} />)}

          <motion.div style={{ ...panelStyle, position: "absolute", left: "50%", top: "50%", width: 400, maxWidth: "88vw", marginLeft: -200, marginTop: -130, background: "var(--color-surface)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-lift)", padding: "var(--space-4)", zIndex: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              <span style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--color-accent)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 13 }}>B</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--color-ink)" }}>Command Center</div>
                <div style={{ fontSize: 12, color: "var(--color-ink-muted)" }}>Always on · listening on this machine only</div>
              </div>
            </div>
            <div style={{ background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", padding: "var(--space-2) var(--space-3)", marginTop: "var(--space-3)", fontSize: 13.5, color: "var(--color-ink)" }}>
              “Brief me on today, then draft the replies.”
            </div>
            {["Checking the calendar — 3 events, first at 9:00 AM ✓", "Reading memory — local models, short answers ✓", "Drafting 2 replies — waiting for your approval"].map((t) => (
              <div key={t} style={{ fontSize: 12.5, color: "var(--color-ink-muted)", marginTop: "var(--space-2)", display: "flex", gap: "var(--space-2)" }}>
                <ShieldCheck size={14} style={{ color: "var(--color-accent)", flex: "none", marginTop: 1 }} />{t}
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
