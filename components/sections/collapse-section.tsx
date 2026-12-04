"use client";
import React, { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion, useMotionTemplate, type MotionValue } from "framer-motion";
import { MessageSquare, Image as ImageIcon, Mic, Music, CalendarClock, ShieldCheck, Brain, BarChart3, TerminalSquare, Play, Check } from "lucide-react";

/** SIGNATURE MOTION (DESIGN.md): "The Collapse" v4 — Ramp's mechanic, evolved
 *  past L1. Eight DISTINCT, real-looking artefacts (a chat thread, an image
 *  tile, a voice player, a music track, a calendar block, an approval card, a
 *  terminal, a usage chart) start scattered — each its own app, its own
 *  shape, its own tint. On scroll each one physically TRAVELS to the centre,
 *  shrinks, and is ABSORBED by the Command Center panel, which POPS UP and
 *  lights up one integrated row per absorbed tech. End state: one panel,
 *  alive, holding all of them — constant and intentional.
 *  prefers-reduced-motion → the static merged end state. */

type Tint = { bg: string; fg: string };
const TINTS: Record<string, Tint> = {
  sky: { bg: "rgba(56,189,248,.15)", fg: "#7dd3fc" },
  rose: { bg: "rgba(251,113,133,.15)", fg: "#fda4af" },
  cyan: { bg: "rgba(34,211,238,.15)", fg: "#67e8f9" },
  pink: { bg: "rgba(244,114,182,.15)", fg: "#f9a8d4" },
  amber: { bg: "rgba(251,191,36,.15)", fg: "#fcd34d" },
  violet: { bg: "rgba(124,108,240,.18)", fg: "#a79bfa" },
  emerald: { bg: "rgba(52,211,153,.15)", fg: "#6ee7b7" },
  orange: { bg: "rgba(251,146,60,.16)", fg: "#fdba74" },
};

interface Artefact {
  id: string; label: string; tint: Tint;
  sx: number; sy: number; sr: number; w: number;
  render: () => React.ReactNode;
}

const inp = (p: string) => ({ color: "var(--color-ink-muted)", fontSize: 11, lineHeight: 1.5 } as React.CSSProperties);

const ARTEFACTS: Artefact[] = [
  {
    id: "chat", label: "Chat", tint: TINTS.sky, sx: -460, sy: -215, sr: -7, w: 232,
    render: () => (<>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><span style={{ width: 18, height: 18, borderRadius: "50%", background: TINTS.sky.bg, flex: "none" }} /><div style={{ background: "var(--color-surface)", borderRadius: 10, padding: "5px 8px", fontSize: 11, color: "var(--color-ink)" }}>Draft a reply to Maya Chen about invoice INV-1042</div></div>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-start", marginTop: 6, flexDirection: "row-reverse" }}><span style={{ width: 18, height: 18, borderRadius: "50%", background: "var(--color-accent)", flex: "none" }} /><div style={{ background: "var(--color-surface)", borderRadius: 10, padding: "5px 8px", ...inp("") }}>Done — polite, firm on the 14-day terms. Approve?</div></div>
    </>),
  },
  {
    id: "image", label: "Image studio", tint: TINTS.rose, sx: 450, sy: -225, sr: 6, w: 218,
    render: () => (<>
      <div style={{ height: 74, borderRadius: 12, background: "linear-gradient(135deg,#f59e0b 0%,#ef4444 45%,#7c3aed 100%)", position: "relative" }}><span style={{ position: "absolute", bottom: 6, left: 8, fontSize: 10, color: "#fff", fontWeight: 700 }}>harbour at dawn · 85mm</span></div>
      <div style={{ ...inp(""), marginTop: 6 }}>soft rim light, film grain — 4 variants ready</div>
    </>),
  },
  {
    id: "voice", label: "Voice session", tint: TINTS.cyan, sx: -485, sy: 10, sr: 5, w: 224,
    render: () => (<>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 28, height: 28, borderRadius: "50%", background: TINTS.cyan.bg, color: TINTS.cyan.fg, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}><Play size={12} /></span>
        <div style={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>{[10, 18, 8, 22, 14, 26, 11, 19, 7, 16, 23, 9, 15, 20, 8, 13].map((h, i) => <span key={i} style={{ width: 3, height: h, borderRadius: 2, background: TINTS.cyan.fg, opacity: 0.55 + (i % 3) * 0.2 }} />)}</div>
        <span style={{ fontSize: 11, color: "var(--color-ink-muted)" }} className="tnum">0:42</span>
      </div>
      <div style={{ ...inp(""), marginTop: 6 }}>Morning briefing — spoken aloud, hands free</div>
    </>),
  },
  {
    id: "music", label: "Music blueprint", tint: TINTS.pink, sx: 470, sy: 5, sr: -5, w: 226,
    render: () => (<>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg,#ec4899,#8b5cf6)", flex: "none" }} />
        <div><div style={{ fontSize: 12, fontWeight: 700, color: "var(--color-ink)" }}>Harbour Lights</div><div style={{ ...inp("") }}>104 BPM · A minor · alt-pop</div></div>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: "var(--color-surface)", marginTop: 8 }}><div style={{ width: "62%", height: "100%", borderRadius: 3, background: TINTS.pink.fg }} /></div>
      <div style={{ display: "flex", justifyContent: "space-between", ...inp(""), marginTop: 4 }}><span className="tnum">1:48</span><span className="tnum">2:54</span></div>
    </>),
  },
  {
    id: "schedule", label: "Schedule", tint: TINTS.amber, sx: -450, sy: 205, sr: 4, w: 214,
    render: () => (<>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3 }}>{Array.from({ length: 14 }).map((_, i) => <span key={i} style={{ height: 14, borderRadius: 4, background: i === 9 ? TINTS.amber.fg : "var(--color-surface)", opacity: i === 9 ? 1 : 0.75 }} />)}</div>
      <div style={{ ...inp(""), marginTop: 7 }}>Weekday briefing · 7:30 AM · <b style={{ color: TINTS.amber.fg }}>on</b></div>
    </>),
  },
  {
    id: "approval", label: "Approval", tint: TINTS.violet, sx: 40, sy: -265, sr: -3, w: 228,
    render: () => (<>
      <div style={{ fontSize: 12, color: "var(--color-ink)" }}><b>Save a memory?</b></div>
      <div style={{ ...inp(""), marginTop: 3 }}>“Prefers local models and short answers.”</div>
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <span style={{ background: "var(--color-accent-strong)", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "4px 10px" }}>Approve</span>
        <span style={{ background: "var(--color-surface)", color: "var(--color-ink-muted)", fontSize: 11, fontWeight: 600, borderRadius: 999, padding: "4px 10px" }}>Deny</span>
      </div>
    </>),
  },
  {
    id: "code", label: "Terminal", tint: TINTS.emerald, sx: -50, sy: 262, sr: 3, w: 236,
    render: () => (
      <div style={{ fontFamily: "var(--font-mono, monospace)", fontSize: 10.5, lineHeight: 1.65, background: "#0b0f0c", borderRadius: 10, padding: "7px 9px" }}>
        <div><span style={{ color: "#6ee7b7" }}>$</span> <span style={{ color: "#d1d5db" }}>ollama run llama3.1</span></div>
        <div style={{ color: "#9ca3af" }}>✓ loaded · 8.2s · local only</div>
        <div><span style={{ color: "#6ee7b7" }}>$</span> <span style={{ color: "#d1d5db" }}>bb checkpoint save</span></div>
      </div>
    ),
  },
  {
    id: "usage", label: "Usage", tint: TINTS.orange, sx: 455, sy: 200, sr: -6, w: 212,
    render: () => (<>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 46 }}>{[14, 22, 18, 30, 26, 38, 44].map((h, i) => <span key={i} style={{ flex: 1, height: h, borderRadius: 4, background: i === 6 ? TINTS.orange.fg : "var(--color-surface)", opacity: i === 6 ? 1 : 0.8 }} />)}</div>
      <div style={{ ...inp(""), marginTop: 6 }}>Tokens this week · <b style={{ color: "var(--color-ink)" }}>$0.00 spent</b> — all local</div>
    </>),
  },
];

const ICONS: Record<string, React.ReactNode> = {
  chat: <MessageSquare size={13} />, image: <ImageIcon size={13} />, voice: <Mic size={13} />, music: <Music size={13} />,
  schedule: <CalendarClock size={13} />, approval: <ShieldCheck size={13} />, code: <TerminalSquare size={13} />, usage: <BarChart3 size={13} />,
};

function ArtefactCard({ def, index, progress, reduced }: { def: Artefact; index: number; progress: MotionValue<number>; reduced: boolean }) {
  const start = 0.06 + index * 0.055;
  const end = start + 0.42;
  const x = useTransform(progress, [0, start, end], [def.sx, def.sx, 0]);
  const y = useTransform(progress, [0, start, end], [def.sy, def.sy, 0]);
  const rotate = useTransform(progress, [0, start, end], [def.sr, def.sr, 0]);
  const scale = useTransform(progress, [start, end], [1, 0.22]);
  const opacity = useTransform(progress, [start, end - 0.1, end], [1, 0.95, 0]);
  const style = reduced
    ? { opacity: 0, x: 0, y: 0, scale: 0.22 }
    : { x, y, rotate, scale, opacity };
  return (
    <motion.div style={{ ...style, position: "absolute", left: "50%", top: "50%", width: def.w, marginLeft: -def.w / 2, marginTop: -52, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", padding: "10px 12px", boxShadow: "var(--shadow-card)", zIndex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: def.tint.fg, fontSize: 11.5, fontWeight: 700, marginBottom: 7 }}>
        {ICONS[def.id]}<span style={{ color: "var(--color-ink)" }}>{def.label}</span>
        <span style={{ marginLeft: "auto", width: 7, height: 7, borderRadius: "50%", background: def.tint.fg }} />
      </div>
      {def.render()}
    </motion.div>
  );
}

function PanelRow({ def, index, progress, reduced }: { def: Artefact; index: number; progress: MotionValue<number>; reduced: boolean }) {
  const at = 0.06 + index * 0.055 + 0.42;
  const opacity = useTransform(progress, [at, at + 0.08], [0.18, 1]);
  const x = useTransform(progress, [at, at + 0.08], [-8, 0]);
  const style = reduced ? { opacity: 1 } : { opacity, x };
  return (
    <motion.div style={{ ...style, display: "flex", alignItems: "center", gap: 8, background: "var(--color-surface-2)", borderRadius: "var(--radius-sm)", padding: "6px 10px", marginTop: 6, fontSize: 12.5, color: "var(--color-ink)" }}>
      <span style={{ color: def.tint.fg, display: "inline-flex" }}>{ICONS[def.id]}</span>
      <span style={{ flex: 1 }}>{def.id === "chat" ? "Chat — thread with Maya, in context" : def.id === "image" ? "Image — harbour at dawn, 4 variants" : def.id === "voice" ? "Voice — briefing spoken at 7:30" : def.id === "music" ? "Music — Harbour Lights blueprint" : def.id === "schedule" ? "Schedule — weekday brief, on" : def.id === "approval" ? "Approval — 1 memory waiting on you" : def.id === "code" ? "Terminal — llama3.1 loaded locally" : "Usage — $0.00, everything local"}</span>
      <Check size={13} style={{ color: def.tint.fg }} />
    </motion.div>
  );
}

export function CollapseSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const headAOpacity = useTransform(scrollYProgress, [0, 0.25, 0.42], [1, 1, 0]);
  const headBOpacity = useTransform(scrollYProgress, [0.44, 0.62, 1], [0, 1, 1]);
  const panelScale = useTransform(scrollYProgress, [0, 0.3, 0.62, 0.8, 1], [0.72, 0.78, 0.94, 1.035, 1]);
  const panelOpacity = useTransform(scrollYProgress, [0, 0.2, 0.45], [0.35, 0.55, 1]);
  const glow = useTransform(scrollYProgress, [0.3, 0.55, 0.75, 1], [0, 0.55, 0.3, 0.14]);
  const shadow = useMotionTemplate`0 24px 70px rgba(106,86,232,${glow}), 0 4px 18px rgba(20,16,50,.45)`;
  const linesOpacity = useTransform(scrollYProgress, [0, 0.35, 0.6], [0.45, 0.3, 0]);

  const panelStyle = reduced ? {} : { scale: panelScale, opacity: panelOpacity, boxShadow: shadow };

  return (
    <section aria-label="Many technologies, one interface" ref={ref} style={{ height: reduced ? "auto" : "var(--motion-signature-stage)", position: "relative" }}>
      <div style={{ position: reduced ? "relative" : "sticky", top: 0, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "var(--space-6) var(--space-3)", overflow: "hidden" }}>
        <div style={{ position: "relative", height: 118, width: "100%", maxWidth: 780, textAlign: "center" }}>
          <motion.div style={{ opacity: reduced ? 0 : headAOpacity, position: "absolute", inset: 0 }}>
            <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Every tech in its own app.</h2>
            <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)" }}>Chat here. Images there. Voice, music, code, calendars — eight tools, eight logins, nothing shared.</p>
          </motion.div>
          <motion.div style={{ opacity: reduced ? 1 : headBOpacity, position: "absolute", inset: 0 }}>
            <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", margin: 0 }}>Now run them all.</h2>
            <p style={{ color: "var(--color-ink-muted)", fontSize: 17, marginTop: "var(--space-2)" }}>One command center — scroll and watch every one of them move in.</p>
          </motion.div>
        </div>

        <div style={{ position: "relative", width: "100%", maxWidth: 1120, height: 620 }}>
          {!reduced && (
            <motion.svg style={{ opacity: linesOpacity, position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0 }} viewBox="0 0 1120 600" fill="none" aria-hidden="true">
              <path d="M110 80 C 400 200, 720 140, 1010 250" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
              <path d="M130 520 C 430 380, 730 500, 1000 360" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
              <path d="M560 30 C 520 240, 620 380, 560 570" stroke="var(--color-border-strong)" strokeDasharray="3 7" />
            </motion.svg>
          )}
          {ARTEFACTS.map((d, i) => <ArtefactCard key={d.id} def={d} index={i} progress={scrollYProgress} reduced={reduced} />)}

          <motion.div style={{ ...panelStyle, position: "absolute", left: "50%", top: "50%", width: 430, maxWidth: "92vw", marginLeft: -215, marginTop: -252, background: "var(--color-surface)", borderRadius: "var(--radius-lg)", boxShadow: reduced ? "var(--shadow-lift)" : undefined, padding: "var(--space-4)", zIndex: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              <span style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--color-accent)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 14 }}>B</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--color-ink)" }}>Command Center</div>
                <div style={{ fontSize: 12, color: "var(--color-ink-muted)" }}>Always on · listening on this machine only</div>
              </div>
              <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--color-ink-muted)", whiteSpace: "nowrap", flex: "none" }}><Brain size={13} style={{ color: "var(--color-accent)", flex: "none" }} /> memory shared</span>
            </div>
            <div style={{ background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", padding: "8px 12px", marginTop: "var(--space-3)", fontSize: 13.5, color: "var(--color-ink)" }}>
              “Brief me on today, then draft the replies.”
            </div>
            {ARTEFACTS.map((d, i) => <PanelRow key={d.id} def={d} index={i} progress={scrollYProgress} reduced={reduced} />)}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
