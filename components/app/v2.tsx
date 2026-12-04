"use client";
// BlackBox v2 views — built entirely on the DESIGN.md token system:
// squircles, flat tonal surfaces, no container outlines, animated pills.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle, ArrowRight, Bot, Brain, CalendarClock, Check, Clock, Cpu, Eye, KeyRound,
  ChevronDown, Copy, Download, Loader2, Lock, Mic, Pause, Play, Plus, RotateCcw, ShieldCheck, Sparkles, Trash2, Upload, Volume2, X, Zap,
} from "lucide-react";
import { createAccount, demoAccount, initials, sessionFor, verifySignIn, type Session } from "@/lib/blackbox/auth";
import { ACTION_TYPES, AGENT_EMOJIS, AGENT_TINTS, BOX_PRESETS, BUILTIN_BOX, TOOLS, agentRuntimeState, boxFromPreset, buildContext, normalizeAgent, type AgentProfile, type AgentTint, type BoxDef, type PolicyDecision } from "@/lib/blackbox/harness";
import { PROVIDER_DEFS, testProvider, type ProviderSettings } from "@/lib/blackbox/providers";
import type { ProviderId } from "@/lib/blackbox/engine";
import { LEXICON_TAGS, askStageForRun, capLine, exportAgentConfig, importAgentConfig, lexiconTagForTraceKind } from "@/lib/blackbox/relay";
import { PLUGINS, fmtDate, fmtTime, uid } from "@/lib/blackbox/engine";

export const SPRING = { type: "spring" as const, stiffness: 500, damping: 40, mass: 0.9 };
export const inputCls2 = "w-full sq-sm surface-2 px-4 py-2.5 text-sm text-[var(--bb-text)] outline-none placeholder:text-[var(--bb-text-3)]";
export const card2 = "sq surface-2 p-5";
export function Meta({ children }: { children: React.ReactNode }) { return <div className="bb-meta mb-2">{children}</div>; }
export function TagChip({ children, title }: { children: React.ReactNode; title?: string }) {
  return <span title={title} className="surface-4 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide" style={{ color: "var(--bb-text-2)" }}>{children}</span>;
}

/* ---------------- Animated pill segmented control ---------------- */
export function SegPills({ id, options, value, onChange, accent = false }: {
  id: string; options: { id: string; label: string }[]; value: string; onChange: (v: string) => void; accent?: boolean;
}) {
  return (
    <div className="surface-3 inline-flex rounded-full p-1" role="tablist">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} role="tab" aria-selected={on} onClick={() => onChange(o.id)}
            className="relative rounded-full px-3.5 py-1.5 text-xs font-semibold outline-none transition-colors"
            style={{ color: on ? (accent ? "#fff" : "var(--bb-text)") : "var(--bb-text-2)" }}>
            {on && <motion.span layoutId={id} transition={SPRING} className="absolute inset-0 rounded-full"
              style={{ background: accent ? "var(--bb-accent)" : "var(--bb-surface-4)", boxShadow: "0 4px 14px rgba(0,0,0,.35)" }} />}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Custom dropdown (token-styled, animated, keyboard accessible) ---------------- */
export interface DropdownOption { value: string; label: string; group?: string; dot?: string; hint?: string; }
export function Dropdown({ value, onChange, options, ariaLabel, className = "", placeholder = "Select…" }: {
  value: string; onChange: (v: string) => void; options: DropdownOption[];
  ariaLabel?: string; className?: string; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sel = options.find((o) => o.value === value);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open ]);
  let lastGroup: string | undefined;
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { if (!open) { e.preventDefault(); setOpen(true); } } }}
        className="surface-3 sq-sm flex w-full items-center gap-2 px-2.5 py-2 text-left text-xs font-medium outline-none transition-colors hover:surface-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--bb-accent)]">
        {sel?.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: sel.dot }} />}
        <span className="min-w-0 flex-1 truncate">{sel ? sel.label : placeholder}</span>
        <ChevronDown size={13} className="shrink-0 transition-transform duration-300" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", color: "var(--bb-text-3)" }} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="listbox" aria-label={ariaLabel}
            initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="bb-dropdown-pop surface-3 sq-md absolute left-0 top-full z-50 mt-1.5 max-h-64 min-w-full overflow-y-auto p-1.5" style={{ width: "max-content", maxWidth: 320 }}>
            {options.map((o) => {
              const head = o.group && o.group !== lastGroup ? o.group : null;
              lastGroup = o.group;
              const on = o.value === value;
              return (
                <React.Fragment key={o.value}>
                  {head && <div className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--bb-text-3)" }}>{head}</div>}
                  <button type="button" role="option" aria-selected={on}
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    className={`sq-sm flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--bb-accent)] ${on ? "surface-4" : "hover:surface-4"}`}>
                    {o.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: o.dot }} />}
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    {o.hint && <span className="shrink-0 text-[10px]" style={{ color: "var(--bb-text-3)" }}>{o.hint}</span>}
                    {on && <Check size={12} className="shrink-0" style={{ color: "var(--bb-accent)" }} />}
                  </button>
                </React.Fragment>
              );
            })}
            {options.length === 0 && <div className="px-2.5 py-2 text-xs" style={{ color: "var(--bb-text-3)" }}>No options</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function providerSettingsFor(state: any, id: string): ProviderSettings {
  const def = PROVIDER_DEFS.find((d) => d.id === id);
  const saved = state?.settings?.providers?.[id];
  if (saved) return { baseUrl: saved.baseUrl ?? def?.baseUrl ?? "", apiKey: saved.apiKey ?? "", models: saved.models ?? [], status: saved.status ?? "Not tested" };
  // legacy fallback (pre-v5 saves)
  if (id === "ollama") return { baseUrl: state?.settings?.ollamaUrl || def?.baseUrl || "", apiKey: "", models: state?.settings?.ollamaModels || [], status: state?.settings?.ollamaStatus || "Not tested" };
  if (id === "openai") return { baseUrl: state?.settings?.openaiUrl || def?.baseUrl || "", apiKey: state?.settings?.openaiKey || "", models: state?.settings?.openaiModels || [], status: state?.settings?.openaiStatus || "Not tested" };
  return { baseUrl: def?.baseUrl || "", apiKey: "", models: def?.models || [], status: "Not tested" };
}
export function statusDot(status?: string): string {
  if (!status) return "#6d7280";
  if (/^connected|ok/i.test(status)) return "#34d399";
  if (/testing/i.test(status)) return "#fbbf24";
  if (/unreachable|fail|error/i.test(status)) return "#f87171";
  return "#6d7280";
}

/* ---------------- Voice orb (presence, driven by real state) ---------------- */
export type OrbState = "idle" | "listening" | "working" | "speaking" | "waiting";
export function Orb({ state, size = 120 }: { state: OrbState; size?: number }) {
  const color = state === "waiting" ? "#fbbf24" : state === "listening" ? "#38bdf8" : "var(--bb-accent)";
  const soft = (pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
  return (
    <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }} aria-label={`Agent state: ${state}`}>
      <div className={`orb-core absolute inset-0 ${state === "listening" || state === "speaking" ? "orb-ring-fast" : "orb-ring"}`} style={{ background: `radial-gradient(circle, ${soft(28)} 0%, transparent 65%)` }} />
      <div className="orb-spin orb-core absolute" style={{ inset: size * 0.08, border: `1.5px dashed ${soft(40)}` }} />
      <div className="orb-ring orb-core absolute" style={{ inset: size * 0.2, background: `radial-gradient(circle at 35% 30%, ${soft(100)}, ${soft(55)} 72%)`, boxShadow: `0 0 ${size * 0.35}px ${soft(30)}` }} />
      <div className="orb-core absolute bg-white/85" style={{ width: size * 0.13, height: size * 0.13, filter: "blur(1px)" }} />
    </div>
  );
}

/* ---------------- Sign-in ---------------- */
export function AuthScreen({ onSession }: { onSession: (s: Session) => void }) {
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      const r = mode === "create" ? await createAccount(name, email, password) : await verifySignIn(email, password);
      if (r.error || !r.user) { setErr(r.error || "Something went wrong."); return; }
      onSession(sessionFor(r.user));
    } finally { setBusy(false); }
  };
  return (
    <div className="bb-app flex min-h-screen items-center justify-center px-4" style={{ background: "var(--bb-bg)" }}>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="sq-xl surface-1 bb-shadow w-full max-w-[420px] p-8">
        <div className="mb-1 flex items-center gap-3">
          <div className="bb-accent-bg sq-md flex h-11 w-11 items-center justify-center text-lg font-black">B</div>
          <div>
            <div className="text-lg font-bold leading-tight">BlackBox</div>
            <div className="text-xs" style={{ color: "var(--bb-text-2)" }}>Your always-on agent, on your machine.</div>
          </div>
        </div>
        <div className="mb-5 mt-6 flex justify-center"><SegPills id="auth-mode" options={[{ id: "signin", label: "Sign in" }, { id: "create", label: "Create account" }]} value={mode} onChange={(v) => { setMode(v as any); setErr(""); }} /></div>
        <div className="space-y-3">
          {mode === "create" && <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={inputCls2} autoFocus />}
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className={inputCls2} autoFocus={mode === "signin"} onKeyDown={(e) => e.key === "Enter" && submit()} />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" className={inputCls2} onKeyDown={(e) => e.key === "Enter" && submit()} />
        </div>
        {err && <div className="sq-sm mt-3 flex items-start gap-2 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-300"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{err}</div>}
        <motion.button whileTap={{ scale: 0.98 }} onClick={submit} disabled={busy}
          className="bb-accent-bg sq-md mt-5 flex w-full items-center justify-center gap-2 py-3 text-sm font-bold disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
          {mode === "create" ? "Create account & enter" : "Sign in"}
        </motion.button>
        <button onClick={() => onSession(sessionFor(demoAccount()))} className="surface-3 sq-md mt-3 w-full py-3 text-sm font-semibold hover:surface-4">
          Continue as Demo — instant access
        </button>
        <p className="mt-5 flex items-start gap-2 text-[11px] leading-relaxed" style={{ color: "var(--bb-text-3)" }}>
          <ShieldCheck size={13} className="mt-0.5 shrink-0" />
          Local-first sign-in: your account is stored only on this device, password hashed (SHA-256 + salt) — never in plaintext, never sent anywhere. There is no BlackBox cloud account, by design.
        </p>
      </motion.div>
    </div>
  );
}

/* ---------------- Command Center ---------------- */
export function CommandCenter({ user, presence, orbState, brief, quick, nudges, act }: any) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const d = new Date(now);
  const hour = d.getHours();
  const greet = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <div className="flex flex-wrap items-center gap-6">
        <Orb state={orbState} size={104} />
        <div className="min-w-[260px] flex-1">
          <div className="text-[28px] font-semibold leading-tight">{greet}, {user?.name?.split(" ")[0] || "there"}.</div>
          <div className="mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>
            {d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · <span className="tabular-nums">{d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="surface-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full" style={{ background: presence.dot }} />{presence.label}
            </span>
            <span className="text-xs" style={{ color: "var(--bb-text-3)" }}>{presence.detail}</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button onClick={act.listen} className="bb-accent-bg sq-md flex items-center gap-2 px-4 py-2.5 text-sm font-bold"><Mic size={15} />{act.listening ? "Stop listening" : "Push to talk"}</button>
          <button onClick={act.toggleSpeak} className="surface-3 sq-md flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"><Volume2 size={15} />Spoken replies: {act.speak ? "On" : "Off"}</button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className={`${card2} lg:col-span-2`}>
          <Meta>Today&apos;s brief — generated from your real app data</Meta>
          {brief.length === 0 && <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>All quiet. No pending approvals, nothing due, no runs in flight. Ask for something — or schedule a morning brief in Automations.</div>}
          <div className="space-y-2">{brief.map((b: any, i: number) => (
            <button key={i} onClick={b.run} className="surface-3 sq-md flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className="text-base">{b.icon}</span>
              <span className="flex-1 text-sm">{b.text}</span><ArrowRight size={14} style={{ color: "var(--bb-text-3)" }} />
            </button>))}
          </div>
        </div>
        <div className={card2}>
          <Meta>Quick actions</Meta>
          <div className="grid grid-cols-2 gap-2">{quick.map((q: any, i: number) => (
            <button key={i} onClick={q.run} className="surface-3 sq-md px-3 py-3 text-left">
              <div className="text-base">{q.icon}</div><div className="mt-1 text-[13px] font-semibold leading-tight">{q.label}</div>
              <div className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>{q.hint}</div>
            </button>))}
          </div>
        </div>
      </div>
      {nudges}
    </div>
  );
}

/* ---------------- Nudges ---------------- */
export function NudgesPanel({ nudges, onAccept, onDismiss }: any) {
  if (!nudges.length) return null;
  return (
    <div className={`${card2} mt-4`}>
      <Meta>Nudges — your agent noticed patterns (Nod-style, from your real usage)</Meta>
      <div className="space-y-2">{nudges.map((n: any) => (
        <div key={n.id} className="surface-3 sq-md flex flex-wrap items-center gap-3 px-4 py-3">
          <Sparkles size={15} style={{ color: "var(--bb-accent)" }} />
          <div className="min-w-[220px] flex-1 text-sm">{n.text}</div>
          <button onClick={() => onAccept(n)} className="surface-3 sq-sm px-3 py-1.5 text-xs font-bold">Accept — create schedule</button>
          <button onClick={() => onDismiss(n)} className="surface-4 sq-sm px-3 py-1.5 text-xs font-semibold">Dismiss</button>
        </div>))}
      </div>
    </div>
  );
}

/* ---------------- Agent editor (shared: Agents create form + Harness inspector) ---------------- */
export function agentModelsFor(state: any, p: string): string[] {
  if (p === "demo") return ["blackbox-demo-1"];
  const ps = providerSettingsFor(state, p);
  if (ps.models?.length) return ps.models;
  const def = PROVIDER_DEFS.find((d) => d.id === p);
  if (def?.models?.length) return def.models;
  if (p === "ollama") return ["llama3.1", "qwen2.5", "mistral"];
  return ["gpt-4o-mini", "gpt-4o"];
}
export const selectCls = "surface-3 sq-sm px-2.5 py-2 text-xs font-medium outline-none";
export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--bb-text-3)" }}>{children}</div>;
}

export function AgentEditor({ agent, state, onPatch, onDelete }: {
  agent: AgentProfile; state: any;
  onPatch: (fn: (a: AgentProfile) => AgentProfile) => void;
  onDelete?: () => void;
}) {
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const patch = (fn: (a: AgentProfile) => AgentProfile) => { onPatch(fn); setSavedAt(Date.now()); };
  const tint = AGENT_TINTS[agent.tint || "violet"];
  const models = agentModelsFor(state, agent.provider);
  const toggleIn = (key: "tools" | "plugins", id: string) => patch((a) => {
    const cur = (a[key] as string[]) || [];
    return { ...a, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="sq-md flex h-12 w-12 items-center justify-center text-xl" style={{ background: tint.bg, color: tint.fg }}>{agent.emoji}</div>
        <div className="min-w-[200px] flex-1">
          <div className="text-[15px] font-semibold">{agent.name || "Untitled agent"}{agent.custom && <span className="surface-4 ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">Created by you</span>}</div>
          <div className="text-xs" style={{ color: "var(--bb-text-3)" }}>{savedAt ? `✓ Saved ${new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })} — stored on this device, applies from the next run` : "Every field below is live: it is written into this agent's next run — prompt, budget, policy and tools."}</div>
        </div>
        {onDelete && <button onClick={() => { if (typeof window !== "undefined" && window.confirm(`Delete agent "${agent.name}"? Its threads keep their history but lose the agent setup.`)) onDelete(); }} className="sq-sm px-3 py-2 text-xs font-semibold text-red-300 surface-3">Delete agent</button>}
      </div>

      <div>
        <FieldLabel>Identity</FieldLabel>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <input aria-label="Agent name" value={agent.name} onChange={(e) => patch((a) => ({ ...a, name: e.target.value }))} placeholder="Name — e.g. Scout" className={inputCls2} />
          <input aria-label="Agent role" value={agent.role} onChange={(e) => patch((a) => ({ ...a, role: e.target.value }))} placeholder="Role — what it does" className={inputCls2} />
          <Dropdown ariaLabel="Agent icon" value={agent.emoji} onChange={(v) => patch((a) => ({ ...a, emoji: v }))} options={AGENT_EMOJIS.map((e) => ({ value: e, label: `${e} icon` }))} />
          <Dropdown ariaLabel="Agent colour tint" value={agent.tint || "violet"} onChange={(v) => patch((a) => ({ ...a, tint: v as AgentTint }))} options={(Object.keys(AGENT_TINTS) as AgentTint[]).map((t) => ({ value: t, label: `${AGENT_TINTS[t].label} tint`, dot: AGENT_TINTS[t].fg }))} />
        </div>
      </div>

      <div>
        <FieldLabel>Model — provider, model, effort, temperature</FieldLabel>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Dropdown ariaLabel="Provider" value={agent.provider} onChange={(v) => { const pid = v as AgentProfile["provider"]; patch((a) => ({ ...a, provider: pid, model: agentModelsFor(state, pid)[0] })); }}
            options={PROVIDER_DEFS.map((d) => ({ value: d.id, label: d.name, group: d.id === "demo" ? "Demo (offline) — always available" : `${d.name} — ${providerSettingsFor(state, d.id).status}`, dot: statusDot(providerSettingsFor(state, d.id).status) }))} />
          <Dropdown ariaLabel="Model" value={models.includes(agent.model) ? agent.model : "__custom"} onChange={(v) => { if (v !== "__custom") patch((a) => ({ ...a, model: v })); }}
            options={[...models.map((m) => ({ value: m, label: m })), ...(models.includes(agent.model) ? [] : [{ value: "__custom", label: `${agent.model} (custom)` }])]} />
          <input aria-label="Custom model name" value={agent.model} onChange={(e) => patch((a) => ({ ...a, model: e.target.value }))} placeholder="Model name" className={inputCls2} />
          <Dropdown ariaLabel="Effort" value={agent.effort || "medium"} onChange={(v) => patch((a) => ({ ...a, effort: v as AgentProfile["effort"] }))} options={[{ value: "low", label: "Effort: Low" }, { value: "medium", label: "Effort: Medium" }, { value: "high", label: "Effort: High" }]} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold">Temperature <span className="tabular-nums">{(agent.temperature ?? 0.7).toFixed(1)}</span></span>
          <input aria-label="Temperature" type="range" min={0} max={1} step={0.1} value={agent.temperature ?? 0.7} onChange={(e) => patch((a) => ({ ...a, temperature: Number(e.target.value) }))} className="w-44 accent-[var(--bb-accent)]" />
          <span className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>Sent to real providers (Ollama options / OpenAI temperature). Demo ignores it — honestly.</span>
        </div>
      </div>

      <div>
        <FieldLabel>Box — where this agent runs (Nod-style)</FieldLabel>
        <div className="flex flex-wrap items-center gap-3">
          <Dropdown ariaLabel="Box for this agent" className="min-w-[220px]" value={agent.boxId || "this-browser"} onChange={(v) => patch((a) => ({ ...a, boxId: v }))}
            options={((state.boxes && state.boxes.length ? state.boxes : [BUILTIN_BOX]) as BoxDef[]).map((b) => ({ value: b.id, label: b.name, hint: b.kind, dot: b.kind === "browser" ? "#34d399" : "#38bdf8" }))} />
          <label className="surface-3 sq-md flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium"><input type="checkbox" checked={!!agent.paused} onChange={(e) => patch((a) => ({ ...a, paused: e.target.checked }))} className="accent-[var(--bb-accent)]" /> Paused — the harness refuses new runs for this agent</label>
        </div>
        <div className="mt-1 text-[11px]" style={{ color: "var(--bb-text-3)" }}>Endpoint boxes lend their URL to Ollama / custom providers for this agent&apos;s runs, and every run trace names the box it ran on.</div>
      </div>

      <div>
        <FieldLabel>System prompt — this is what the harness puts in front of every run</FieldLabel>
        <textarea aria-label="System prompt" value={agent.prompt} onChange={(e) => patch((a) => ({ ...a, prompt: e.target.value }))} rows={5} className={`${inputCls2} leading-relaxed`} placeholder="You are…" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel>Default permission mode</FieldLabel>
          <SegPills id={`agent-mode-${agent.id}`} options={[{ id: "plan", label: "Plan" }, { id: "ask", label: "Ask" }, { id: "auto", label: "Auto" }]} value={agent.mode} onChange={(v) => patch((a) => ({ ...a, mode: v as AgentProfile["mode"] }))} />
          <FieldLabel><span className="mt-4 block">Token budget for this agent</span></FieldLabel>
          <input aria-label="Agent token budget" type="number" min={500} step={500} value={agent.budget ?? 20000} onChange={(e) => patch((a) => ({ ...a, budget: Math.max(500, Number(e.target.value) || 20000) }))} className={`${inputCls2} w-36`} />
          <div className="mt-1 text-[11px]" style={{ color: "var(--bb-text-3)" }}>The harness blocks this agent&apos;s runs at this limit (and traces the block).</div>
        </div>
        <div>
          <FieldLabel>Access</FieldLabel>
          <label className="surface-3 sq-md mb-2 flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium"><input type="checkbox" checked={agent.memoryAccess !== false} onChange={(e) => patch((a) => ({ ...a, memoryAccess: e.target.checked }))} className="accent-[var(--bb-accent)]" /> Memory access — inject your approved memories into its context</label>
          <label className="surface-3 sq-md flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium"><input type="checkbox" checked={agent.scheduleParticipation !== false} onChange={(e) => patch((a) => ({ ...a, scheduleParticipation: e.target.checked }))} className="accent-[var(--bb-accent)]" /> Schedules — this agent may be assigned scheduled tasks</label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel>Tools — proposals from disabled tools are suppressed + traced</FieldLabel>
          <div className="space-y-1.5">{TOOLS.map((t) => (
            <label key={t.id} className="surface-3 sq-md flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-[13px]"><input type="checkbox" checked={agent.tools.includes(t.id)} onChange={() => toggleIn("tools", t.id)} className="accent-[var(--bb-accent)]" /><span className="flex-1"><b>{t.name}</b> <span style={{ color: "var(--bb-text-3)" }}>· {t.action}</span></span></label>
          ))}</div>
        </div>
        <div>
          <FieldLabel>Plugins this agent can use</FieldLabel>
          <div className="space-y-1.5">{PLUGINS.map((p) => (
            <label key={p.id} className="surface-3 sq-md flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-[13px]"><input type="checkbox" checked={(agent.plugins || []).includes(p.id)} onChange={() => toggleIn("plugins", p.id)} className="accent-[var(--bb-accent)]" /><span className="flex-1"><b>{p.name}</b></span></label>
          ))}</div>
        </div>
      </div>

      <div>
        <FieldLabel>Policy overrides — win over the global trust table, for this agent only</FieldLabel>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">{ACTION_TYPES.map((a) => (
          <div key={a.id} className="surface-3 sq-md flex items-center gap-2 px-3.5 py-2">
            <span className="flex-1 text-[13px] font-medium">{a.label}</span>
            <Dropdown ariaLabel={`Policy override for ${a.label}`} value={agent.policyOverrides?.[a.id] || "inherit"} onChange={(v) => patch((x) => ({ ...x, policyOverrides: { ...(x.policyOverrides || {}), [a.id]: v === "inherit" ? undefined : v } }))}
              options={[{ value: "inherit", label: "Inherit global" }, { value: "allow", label: "Allow" }, { value: "ask", label: "Ask me" }, { value: "block", label: "Block" }]} />
          </div>
        ))}</div>
      </div>
    </div>
  );
}

/* ---------------- Agents + Orchestrator ---------------- */
export function AgentsView({ state, setState, orchestrate, goThread, showToast, onInspect }: any) {
  const [goal, setGoal] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<AgentProfile>(() => normalizeAgent({ id: "draft", name: "", role: "", emoji: "⚡", provider: "demo", model: "blackbox-demo-1", mode: "ask", tools: ["save-memory", "create-note"], prompt: "", custom: true, boxId: "this-browser" } as AgentProfile));
  const agents = state.agents || [];
  const patch = (id: string, fn: (a: any) => any) => setState((s: any) => ({ ...s, agents: s.agents.map((a: any) => a.id === id ? fn(a) : a) }));
  const createAgent = () => {
    if (!draft.name.trim() || !draft.prompt.trim()) { showToast?.("Give your agent a name and a system prompt first"); return; }
    const a = normalizeAgent({ ...draft, id: uid(), name: draft.name.trim(), role: draft.role.trim() || "Custom agent", custom: true });
    setState((s: any) => ({ ...s, agents: [...s.agents, a] }));
    setCreating(false);
    showToast?.(`Agent created: ${a.name} — brief it, or inspect its setup in Harness`);
    setDraft(normalizeAgent({ id: "draft", name: "", role: "", emoji: "⚡", provider: "demo", model: "blackbox-demo-1", mode: "ask", tools: ["save-memory", "create-note"], prompt: "", custom: true, boxId: "this-browser" } as AgentProfile));
  };
  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <h2 className="text-xl font-semibold">Agents</h2>
      <p className="mb-5 mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>Specialists you can brief directly, or hand a whole goal to the Orchestrator. Profiles are real: provider, model, mode, tools, budget and prompt all take effect in their runs — and every run&apos;s trace shows the exact setup it used.</p>
      <div className={`${card2} mb-4`}>
        <Meta>Orchestrator — one goal in, a team on it</Meta>
        <div className="flex flex-wrap gap-2">
          <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. Launch a landing page for my local-models meetup" className={`${inputCls2} min-w-[240px] flex-1`} onKeyDown={(e) => e.key === "Enter" && goal.trim() && orchestrate(goal)} />
          <button disabled={!goal.trim()} onClick={() => { orchestrate(goal); setGoal(""); }} className="bb-accent-bg sq-md flex items-center gap-2 px-4 py-2.5 text-sm font-bold disabled:opacity-40"><Bot size={15} /> Run the team</button>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--bb-text-3)" }}>The Orchestrator splits the goal into research / plan / creative / coordination subtasks, opens a thread per agent, and runs them through the harness in parallel (up to your concurrency limit). Watch them in Threads or Harness.</p>
      </div>

      <div className="mb-4 flex items-center gap-3">
        <h3 className="text-[15px] font-semibold">Your agents ({agents.length})</h3>
        <button onClick={() => setCreating((v) => !v)} className="surface-3 sq-md ml-auto flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"><Plus size={13} /> {creating ? "Close creator" : "Create an agent"}</button>
      </div>
      {creating && (
        <div className={`${card2} mb-4`}>
          <Meta>Create an agent — it saves the moment you create it, and runs with exactly this setup</Meta>
          <AgentEditor agent={draft} state={state} onPatch={(fn) => setDraft((d) => fn(d))} />
          <button onClick={createAgent} className="surface-4 sq-md mt-5 w-full py-3 text-sm font-bold">Create agent — save it to your team</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {agents.map((a: any) => {
          const tint = AGENT_TINTS[(a.tint || "violet") as AgentTint];
          const runCount = (state.runs || []).filter((r: any) => r.agentId === a.id).length;
          return (
          <div key={a.id} className={`${card2} transition-shadow duration-300 hover:shadow-[var(--shadow-lift)]`}>
            <div className="flex items-center gap-3">
              <div className="sq-md flex h-11 w-11 items-center justify-center text-lg" style={{ background: tint.bg, color: tint.fg }}>{a.emoji}</div>
              <div className="flex-1"><div className="text-[15px] font-semibold">{a.name}{a.custom && <span className="surface-4 ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">Yours</span>}</div><div className="text-xs" style={{ color: "var(--bb-text-2)" }}>{a.role}</div></div>
            </div>
            <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>{a.prompt}</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <span className="surface-3 rounded-full px-2.5 py-1">{a.provider} · {a.model}</span>
              <span className="surface-3 rounded-full px-2.5 py-1 capitalize">{a.mode} mode</span>
              <span className="surface-3 rounded-full px-2.5 py-1">{a.tools.length} tools</span>
              <span className="surface-3 rounded-full px-2.5 py-1 tabular-nums">{runCount} runs</span>
            </div>
            {editId === a.id ? (
              <div className="mt-3 space-y-2">
                <textarea value={a.prompt} onChange={(e) => patch(a.id, (x: any) => ({ ...x, prompt: e.target.value }))} rows={4} className={inputCls2} />
                <div className="flex gap-2">
                  <Dropdown ariaLabel="Permission mode" value={a.mode} onChange={(v) => patch(a.id, (x: any) => ({ ...x, mode: v }))} options={[{ value: "plan", label: "Plan" }, { value: "ask", label: "Ask" }, { value: "auto", label: "Auto" }]} className="w-28" />
                  <button onClick={() => setEditId(null)} className="surface-3 sq-sm px-3 py-1.5 text-xs font-bold">Done — saved</button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => goThread(a)} className="surface-3 sq-sm px-3 py-2 text-xs font-bold">Brief {a.name}</button>
                <button onClick={() => setEditId(a.id)} className="surface-3 sq-sm px-3 py-2 text-xs font-semibold">Edit prompt & mode</button>
                <button onClick={() => onInspect?.(a)} className="surface-3 sq-sm px-3 py-2 text-xs font-semibold">Inspect & customise in Harness</button>
              </div>
            )}
          </div>
          );
        })}
      </div>
      <RelayPanel state={state} setState={setState} showToast={showToast} />
    </div>
  );
}

/* ---------------- Relay-ready panel (groundwork only — no Relay API exists yet) ---------------- */
export function RelayPanel({ state, setState, showToast }: any) {
  const [importText, setImportText] = useState("");
  const agents: AgentProfile[] = state.agents || [];
  const boxes: BoxDef[] = (state.boxes && state.boxes.length ? state.boxes : [BUILTIN_BOX]);
  const doImport = (json: string) => {
    const a = importAgentConfig(json);
    if (!a) { showToast?.("That is not a valid BlackBox agent config"); return; }
    const exists = agents.some((x) => x.id === a.id);
    const na = normalizeAgent({ ...a, id: exists ? uid() : a.id, boxId: a.boxId || "this-browser" });
    setState((s: any) => ({ ...s, agents: [...s.agents, na] }));
    setImportText("");
    showToast?.(`Imported agent: ${na.name}`);
  };
  return (
    <div className={`${card2} mt-4`}>
      <Meta>Relay — ready to enroll: [CAP] lines + export / import agent configs</Meta>
      <p className="mb-3 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>Groundwork only, honestly: there is <b>no Relay API in this app yet</b>, so nothing here connects to Relay and nothing is sent anywhere. Each agent below is <b>ready to enroll</b>: its live [CAP] line is the one-line capability post Relay expects first — copy it when you enroll the agent by hand. What also works today is portable agent config — export an agent as JSON, share the file, import it on another BlackBox. The live Relay connection comes later.</p>
      <FieldLabel>Lexicon tags — how Relay posts are tagged</FieldLabel>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {LEXICON_TAGS.map((t) => (
          <span key={t.tag} title={t.blurb} className="surface-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]"><b>{t.tag}</b><span style={{ color: "var(--bb-text-2)" }}>{t.label}</span><span style={{ color: "var(--bb-text-3)" }}>· {t.blurb}</span></span>
        ))}
      </div>
      <div className="space-y-2">
        {agents.map((a) => {
          const box = boxes.find((b) => b.id === (a.boxId || "this-browser"));
          const cap = capLine(a, box);
          return (
          <div key={a.id} className="surface-3 sq-md px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-[140px] flex-1 text-[13px] font-semibold">{a.emoji} {a.name}{a.paused ? " · paused" : ""}</span>
              <button onClick={() => { const json = exportAgentConfig(a, box); const blob = new Blob([json], { type: "application/json" }); const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = `${a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "agent"}.agent.json`; el.click(); showToast?.(`Exported ${a.name}`); }} className="surface-4 sq-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"><Download size={12} /> Export JSON</button>
              <button onClick={() => { navigator.clipboard?.writeText(exportAgentConfig(a, box)); showToast?.(`Copied ${a.name} config to clipboard`); }} className="surface-4 sq-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"><Copy size={12} /> Copy config</button>
            </div>
            <div className="mt-2 flex flex-wrap items-start gap-2">
              <div className="surface-1 sq-sm min-w-[220px] flex-1 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>{cap}</div>
              <button onClick={() => { navigator.clipboard?.writeText(cap); showToast?.(`Copied ${a.name} [CAP] line`); }} className="surface-4 sq-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"><Copy size={12} /> Copy [CAP]</button>
            </div>
          </div>
          );
        })}
      </div>
      <div className="mt-3">
        <FieldLabel>Import an agent config</FieldLabel>
        <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={3} placeholder='Paste an exported agent JSON here…' className={inputCls2} />
        <div className="mt-2 flex flex-wrap gap-2">
          <button disabled={!importText.trim()} onClick={() => doImport(importText)} className="surface-3 sq-sm flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold disabled:opacity-40"><Upload size={12} /> Import from text</button>
          <label className="surface-3 sq-sm flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-semibold">Import from file<input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then(doImport); e.target.value = ""; }} /></label>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Approvals inbox ---------------- */
export function ApprovalsView({ state, decide }: any) {
  const pending = state.threads.flatMap((t: any) => t.proposals.filter((p: any) => p.status === "pending").map((p: any) => ({ t, p })));
  return (
    <div className="mx-auto max-w-3xl px-6 py-6">
      <h2 className="text-xl font-semibold">Approvals inbox</h2>
      <p className="mb-5 mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>Every action waiting on you, across every thread — the Nod trust contract in one place. Nothing here executes until you say so, and the policy that gated it is in Harness → Policy.</p>
      {pending.length === 0 && <div className={card2}><div className="flex items-center gap-2 text-sm"><Check size={16} className="text-emerald-400" /> Inbox zero. No agent is waiting on you.</div></div>}
      <div className="space-y-3">{pending.map(({ t, p }: any) => (
        <div key={p.id} className={card2}>
          <div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={15} className="text-amber-300" />{p.title}<span className="surface-3 rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ color: "var(--bb-text-2)" }}>{t.title}</span></div>
          <div className="mt-1.5 text-sm" style={{ color: "var(--bb-text-2)" }}>{p.detail}</div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => decide(t, p, "approve")} className="sq-sm bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">Approve & execute</button>
            <button onClick={() => decide(t, p, "deny")} className="surface-3 sq-sm px-3.5 py-2 text-xs font-semibold text-red-300">Deny</button>
          </div>
        </div>))}
      </div>
    </div>
  );
}

/* ---------------- Policy editor ---------------- */
export function PolicyEditor({ policy, setPolicy }: any) {
  return (
    <div className={card2}>
      <Meta>Trust table — policy lives outside the prompt, enforced by the harness</Meta>
      <div className="space-y-2">
        {ACTION_TYPES.map((a) => (
          <div key={a.id} className="surface-3 sq-md flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-[220px] flex-1"><div className="text-sm font-semibold">{a.label}</div><div className="text-xs" style={{ color: "var(--bb-text-3)" }}>{a.blurb}</div></div>
            <SegPills id={`policy-${a.id}`} options={[{ id: "allow", label: "Allow" }, { id: "ask", label: "Ask me" }, { id: "block", label: "Block" }]} value={policy[a.id]} onChange={(v) => setPolicy(a.id, v as PolicyDecision)} />
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--bb-text-3)" }}>Combined with each thread&apos;s Plan/Ask/Auto mode, the stricter rule wins. Every decision is written into the run trace — pages and prompts can never grant themselves permission.</p>
    </div>
  );
}

/* ---------------- Harness ---------------- */
export function HarnessView({ state, setState, cancelRun, retryRun, replayRun, showToast, focusAgentId, onFocusAgent, goThread }: any) {
  const runs = state.runs || [];
  const [sel, setSel] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const agents: AgentProfile[] = (state.agents || []).map(normalizeAgent);
  const selAgentId = focusAgentId && agents.some((a) => a.id === focusAgentId) ? focusAgentId : (agents[0]?.id || null);
  const agent = agents.find((a) => a.id === selAgentId) || null;
  const filteredRuns = runs.filter((r: any) => (statusFilter === "all" || r.status === statusFilter) && (agentFilter === "all" || r.agentId === agentFilter));
  const run = filteredRuns.find((r: any) => r.id === sel) || filteredRuns[0] || runs.find((r: any) => r.id === sel) || runs[0];
  const statusColor: Record<string, string> = { queued: "#a7abb6", running: "#34d399", "waiting-approval": "#fbbf24", done: "#7c6cf0", failed: "#f87171", cancelled: "#6d7280" };
  const agentRuns = agent ? runs.filter((r: any) => r.agentId === agent.id) : [];
  const agentTokens = agentRuns.reduce((a: number, r: any) => a + (r.tokensEst || 0), 0);
  const patchAgent = (id: string, fn: (a: AgentProfile) => AgentProfile) => setState((s: any) => ({ ...s, agents: s.agents.map((a: AgentProfile) => a.id === id ? fn(normalizeAgent(a)) : a) }));
  const agentPreview = agent ? buildContext({ id: "preview", agentId: agent.id, title: `${agent.name} — next run`, provider: agent.provider, model: agent.model, mode: agent.mode, effort: agent.effort || "medium", appMode: "chat", status: "idle", messages: [], proposals: [], createdAt: 0, updatedAt: 0 } as any, state.memories, { includeMemory: true, includeHistory: false }, agent) : null;
  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <h2 className="text-xl font-semibold">Harness</h2>
      <p className="mb-5 mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>The run engine underneath everything: event-sourced traces, a policy gate outside the prompt, budgets checked before every model call, a tool registry that generates approval cards — and now, every agent&apos;s full setup, editable, with proof it took effect in the trace.</p>

      <Meta>Agent inspector — pick an agent, see exactly how it is set up, change anything</Meta>
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className={`${card2} lg:col-span-2`}>
          <Meta>Agents ({agents.length})</Meta>
          <div className="space-y-2">{agents.map((a) => {
            const tint = AGENT_TINTS[a.tint || "violet"];
            const rc = runs.filter((r: any) => r.agentId === a.id).length;
            return (
              <button key={a.id} onClick={() => onFocusAgent?.(a.id)} className={`sq-md flex w-full items-center gap-3 px-3.5 py-3 text-left ${agent?.id === a.id ? "surface-4" : "surface-3"}`}>
                <span className="sq-sm flex h-9 w-9 shrink-0 items-center justify-center text-base" style={{ background: tint.bg, color: tint.fg }}>{a.emoji}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{a.name}{a.custom ? " · yours" : ""}</span><span className="block truncate text-[11px]" style={{ color: "var(--bb-text-3)" }}>{a.role}</span></span>
                <span className="text-[11px] tabular-nums" style={{ color: "var(--bb-text-3)" }}>{rc} runs</span>
              </button>
            );
          })}</div>
          {agent && <button onClick={() => goThread?.(agent)} className="surface-3 sq-md mt-3 w-full py-2.5 text-xs font-bold">Run {agent.name} — open a brief</button>}
        </div>
        <div className={`${card2} lg:col-span-3`}>
          {agent ? <>
            <AgentEditor agent={agent} state={state} onPatch={(fn) => patchAgent(agent.id, fn)} onDelete={agents.length > 1 ? () => { setState((s: any) => ({ ...s, agents: s.agents.filter((a: AgentProfile) => a.id !== agent.id) })); onFocusAgent?.(null); showToast?.(`Deleted agent ${agent.name}`); } : undefined} />
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="surface-3 sq-md px-2 py-3"><div className="text-lg font-bold tabular-nums">{agentRuns.length}</div><div className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>Runs by this agent</div></div>
              <div className="surface-3 sq-md px-2 py-3"><div className="text-lg font-bold tabular-nums">{agentTokens}</div><div className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>Tokens (est.) across its runs</div></div>
              <div className="surface-3 sq-md px-2 py-3"><div className="truncate text-sm font-bold">{agentRuns[0] ? fmtDate(agentRuns[0].createdAt) : "—"}</div><div className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>Latest run</div></div>
            </div>
            {agentPreview && <div className="mt-4">
              <FieldLabel>Context preview — what {agent.name}&apos;s next run sends</FieldLabel>
              <pre className="surface-1 sq-sm max-h-52 overflow-y-auto whitespace-pre-wrap p-3 text-[11px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>{agentPreview.text}</pre>
              <div className="mt-1 text-[11px] tabular-nums" style={{ color: "var(--bb-text-3)" }}>~{agentPreview.totalTokens} tok before your message · memories {agentPreview.memories.length} (agent memory access: {agent.memoryAccess === false ? "off" : "on"})</div>
            </div>}
            {agentRuns.length > 0 && <div className="mt-4">
              <FieldLabel>{agent.name}&apos;s runs — select one to read its trace below</FieldLabel>
              <div className="space-y-1.5">{agentRuns.slice(0, 6).map((r: any) => (
                <button key={r.id} onClick={() => { setSel(r.id); setAgentFilter("all"); setStatusFilter("all"); }} className="surface-3 sq-md flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: statusColor[r.status] }} /><span className="flex-1 truncate font-medium">{r.prompt.slice(0, 60)}</span><span style={{ color: "var(--bb-text-3)" }}>{fmtTime(r.createdAt)}</span></button>
              ))}</div>
            </div>}
          </> : <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>No agents yet — create one in Agents.</div>}
        </div>
      </div>

      <Meta>Runtimes — every agent, its box, its state, pause it here</Meta>
      <div className={`${card2} mb-6`}>
        <div className="space-y-2">
          {agents.map((a) => {
            const rt = agentRuntimeState(a, runs);
            const box = ((state.boxes && state.boxes.length ? state.boxes : [BUILTIN_BOX]) as BoxDef[]).find((b) => b.id === (a.boxId || "this-browser"));
            const live = runs.filter((r: any) => r.agentId === a.id && (r.status === "running" || r.status === "queued"));
            return (
              <div key={a.id} className="surface-3 sq-md flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: a.paused ? "#fbbf24" : rt.status === "running" ? "#34d399" : "#6d7280" }} />
                <div className="min-w-[180px] flex-1">
                  <div className="text-[13px] font-semibold">{a.emoji} {a.name}{a.paused && <span className="surface-4 ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">Paused</span>}</div>
                  <div className="text-[11px]" style={{ color: "var(--bb-text-3)" }}>{box?.name || "This browser"} · {a.provider}/{a.model} · {rt.totalRuns} runs · ~{rt.tokensUsed} tok</div>
                </div>
                <span className="text-xs capitalize" style={{ color: "var(--bb-text-2)" }}>{a.paused ? "paused" : rt.status}</span>
                {live.map((r: any) => (
                  <button key={r.id} onClick={() => cancelRun(r)} className="surface-4 sq-sm px-3 py-1.5 text-xs font-semibold text-red-300">Cancel run {r.id.slice(0, 6)}</button>
                ))}
                {rt.activeRuns > 0 && <span className="text-[11px] tabular-nums" style={{ color: "var(--bb-text-3)" }}>{rt.activeRuns} active</span>}
                <button onClick={() => patchAgent(a.id, (x) => ({ ...x, paused: !x.paused }))} className="surface-4 sq-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold">{a.paused ? <><Play size={12} /> Resume</> : <><Pause size={12} /> Pause</>}</button>
              </div>
            );
          })}
          {agents.length === 0 && <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>No agents yet.</div>}
        </div>
      </div>

      <Meta>Run controls</Meta>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className={`${card2} flex items-center gap-3`} style={{ padding: "12px 16px" }}>
          <span className="text-xs font-semibold">Parallel runs</span>
          <Dropdown ariaLabel="Parallel runs (concurrency)" className="w-32" value={String(state.concurrency || 3)} onChange={(v) => setState((s: any) => ({ ...s, concurrency: Number(v) }))} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} at a time` }))} />
        </div>
        <div className={`${card2} flex items-center gap-3`} style={{ padding: "12px 16px" }}>
          <span className="text-xs font-semibold">Token budget / thread</span>
          <input type="number" value={state.budgets?.perThread || 20000} onChange={(e) => setState((s: any) => ({ ...s, budgets: { ...s.budgets, perThread: Math.max(500, Number(e.target.value) || 20000) } }))} className="surface-3 sq-sm w-24 px-2 py-1.5 text-xs" />
          <span className="text-xs font-semibold">Global</span>
          <input type="number" value={state.budgets?.global || 200000} onChange={(e) => setState((s: any) => ({ ...s, budgets: { ...s.budgets, global: Math.max(1000, Number(e.target.value) || 200000) } }))} className="surface-3 sq-sm w-24 px-2 py-1.5 text-xs" />
        </div>
      </div>

      <Meta>Runs & traces</Meta>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className={`${card2} lg:col-span-2`}>
          <div className="mb-3 flex flex-wrap gap-2">
            <Dropdown ariaLabel="Filter runs by status" className="w-40" value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All statuses" }, ...["queued", "running", "waiting-approval", "done", "failed", "cancelled"].map((x) => ({ value: x, label: x }))]} />
            <Dropdown ariaLabel="Filter runs by agent" className="w-40" value={agentFilter} onChange={setAgentFilter} options={[{ value: "all", label: "All agents" }, ...agents.map((a) => ({ value: a.id, label: a.name }))]} />
          </div>
          {filteredRuns.length === 0 && <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>No runs match. Send a message, run a schedule, or brief an agent — every execution lands here with a full trace.</div>}
          <div className="space-y-2">{filteredRuns.slice(0, 30).map((r: any) => {
            const stage = askStageForRun(r);
            return (
            <button key={r.id} onClick={() => setSel(r.id)} className={`sq-md w-full px-4 py-3 text-left ${run?.id === r.id ? "surface-4" : "surface-3"}`}>
              <div className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: statusColor[r.status] }} />
                <span className="flex-1 truncate text-[13px] font-semibold">{r.prompt.slice(0, 52)}</span>
                <TagChip>{stage.label}</TagChip>
                <span className="text-[11px] capitalize" style={{ color: "var(--bb-text-3)" }}>{r.status}</span></div>
              <div className="mt-1 pl-4 text-[11px]" style={{ color: "var(--bb-text-3)" }}>{r.threadTitle} · {r.provider}/{r.model} · ~{r.tokensEst} tok · {fmtTime(r.createdAt)}</div>
            </button>
            );
          })}
          </div>
        </div>
        <div className={`${card2} lg:col-span-3`}>
          <Meta>{run ? `Trace — ${run.id.slice(0, 8)}` : "Trace"}</Meta>
          {run ? <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {(() => { const stage = askStageForRun(run); return <TagChip>{stage.label}</TagChip>; })()}
              <span className="text-[11px] capitalize" style={{ color: "var(--bb-text-3)" }}>{run.status}</span>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {(run.status === "running" || run.status === "queued") && <button onClick={() => cancelRun(run)} className="surface-3 sq-sm px-3 py-1.5 text-xs font-semibold text-red-300">Cancel run</button>}
              <button onClick={() => retryRun(run)} className="surface-3 sq-sm flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"><RotateCcw size={12} /> Retry</button>
              <button onClick={() => replayRun(run)} className="surface-3 sq-sm flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"><Play size={12} /> Replay from checkpoint</button>
            </div>
            <div className="space-y-2.5">{run.trace.map((e: any) => {
              const tag = lexiconTagForTraceKind(e.kind);
              return (
              <div key={e.id} className="flex gap-3 text-[13px]">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: e.kind === "error" || e.kind === "policy" ? "#fbbf24" : e.kind === "execution" ? "#34d399" : "var(--bb-accent)" }} />
                <div className="min-w-0 flex-1"><span className="font-medium">{e.label}</span>{e.detail && <span style={{ color: "var(--bb-text-2)" }}> — {e.detail}</span>}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums" style={{ color: "var(--bb-text-3)" }}><span>{fmtDate(e.at)}{e.ms ? ` · ${e.ms}ms` : ""} · {e.kind}</span>{tag && <TagChip>{tag}</TagChip>}</div></div>
              </div>
              );
            })}
            </div>
          </> : <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>Select a run.</div>}
        </div>
      </div>
      <div className={`${card2} mt-4`}>
        <Meta>Tool registry — approval cards are generated from these, never hand-built</Meta>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{TOOLS.map((t) => (
          <div key={t.id} className="surface-3 sq-md px-4 py-3"><div className="text-sm font-semibold">{t.name}</div>
            <div className="text-xs" style={{ color: "var(--bb-text-2)" }}>{t.description}</div>
            <div className="mt-1 text-[11px]" style={{ color: "var(--bb-text-3)" }}>Policy action: {t.action} · currently: <b>{state.policy?.[t.action]}</b></div></div>
        ))}</div>
      </div>
      <div className="mt-4"><PolicyEditor policy={state.policy} setPolicy={(a: any, v: any) => setState((s: any) => ({ ...s, policy: { ...s.policy, [a]: v } }))} /></div>
    </div>
  );
}

/* ---------------- Providers (Vault + Settings share this) ---------------- */
export function patchProviderSettings(setState: any, id: string, fn: (ps: ProviderSettings) => ProviderSettings) {
  setState((s: any) => {
    const cur = providerSettingsFor(s, id);
    const next = fn(cur);
    const providers = { ...(s.settings.providers || {}), [id]: next };
    const legacy: any = {};
    if (id === "ollama") { legacy.ollamaUrl = next.baseUrl; legacy.ollamaModels = next.models; legacy.ollamaStatus = next.status; }
    if (id === "openai") { legacy.openaiUrl = next.baseUrl; legacy.openaiKey = next.apiKey; legacy.openaiModels = next.models; legacy.openaiStatus = next.status; }
    return { ...s, settings: { ...s.settings, ...legacy, providers }, testedProvider: s.testedProvider || /connected/i.test(next.status) };
  });
}

export function ProvidersPanel({ state, setState, showToast }: any) {
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, string>>({});
  const test = async (id: string) => {
    const ps = providerSettingsFor(state, id);
    setTesting(id);
    patchProviderSettings(setState, id, (x) => ({ ...x, status: "Testing…" }));
    try {
      const r = await testProvider(id as ProviderId, ps);
      patchProviderSettings(setState, id, (x) => ({ ...x, status: r.message, models: r.models?.length ? r.models : x.models }));
      setResults((m) => ({ ...m, [id]: r.message }));
      showToast?.(r.ok ? `${id}: ${r.message}` : `${id}: ${r.message}`);
    } catch (e) {
      const msg = `Unreachable: ${(e as Error).message}`;
      patchProviderSettings(setState, id, (x) => ({ ...x, status: msg }));
      setResults((m) => ({ ...m, [id]: msg }));
    } finally { setTesting(null); }
  };
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}><KeyRound size={15} className="mt-0.5 shrink-0" />Keys are stored only in this browser and are sent only to that provider&apos;s own endpoint — never to BlackBox, never into a prompt or trace.</p>
      {PROVIDER_DEFS.map((d) => {
        const ps = providerSettingsFor(state, d.id);
        const editableUrl = d.id === "custom" || d.id === "ollama";
        return (
          <div key={d.id} id={`provider-card-${d.id}`} className={card2}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: statusDot(results[d.id] || ps.status) }} />
              <span className="text-[15px] font-semibold">{d.name}</span>
              <span className="surface-3 rounded-full px-2.5 py-0.5 text-[11px] capitalize" style={{ color: "var(--bb-text-2)" }}>{d.kind}</span>
              <span className="ml-auto text-xs" style={{ color: "var(--bb-text-2)" }}>{results[d.id] || ps.status}</span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>{d.note}</p>
            {d.id !== "demo" && (
              <div className="mt-3 space-y-2">
                {editableUrl ? (
                  <input aria-label={`${d.name} base URL`} value={ps.baseUrl} onChange={(e) => patchProviderSettings(setState, d.id, (x) => ({ ...x, baseUrl: e.target.value }))} placeholder={d.baseUrl} className={inputCls2} />
                ) : (
                  <div className="surface-3 sq-sm px-3.5 py-2.5 text-xs" style={{ color: "var(--bb-text-2)" }}>{ps.baseUrl || d.baseUrl}</div>
                )}
                {d.keyLabel && (
                  <input id={`provider-key-${d.id}`} aria-label={`${d.name} ${d.keyLabel}`} type="password" value={ps.apiKey} onChange={(e) => patchProviderSettings(setState, d.id, (x) => ({ ...x, apiKey: e.target.value }))} placeholder={d.keyLabel} className={inputCls2} />
                )}
              </div>
            )}
            {ps.models?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{ps.models.slice(0, 24).map((m: string) => <span key={m} className="surface-3 rounded-full px-2.5 py-1 text-[11px]">{m}</span>)}</div>}
            {d.id !== "demo" && (
              <button disabled={testing === d.id} onClick={() => test(d.id)} className="surface-3 sq-sm mt-3 flex items-center gap-2 px-3.5 py-2 text-xs font-bold disabled:opacity-50">
                {testing === d.id ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />} Test connection
              </button>
            )}
            {d.id === "demo" && <div className="mt-3 text-xs" style={{ color: "var(--bb-text-3)" }}>Always available — no key, no server, $0.</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Subscription cards (honest: no fake OAuth) ---------------- */
const SUBSCRIPTIONS: { name: string; plans: string; providerId: string; cli: string }[] = [
  { name: "ChatGPT", plans: "Plus / Pro", providerId: "openai", cli: "the OpenAI agent / Codex CLI" },
  { name: "Claude", plans: "Pro / Max", providerId: "anthropic", cli: "Claude Code" },
  { name: "Grok", plans: "SuperGrok / X Premium", providerId: "xai", cli: "the xAI agent / CLI" },
];
export function SubscriptionCards({ state, setState, showToast }: any) {
  const [name, setName] = useState(""); const [url, setUrl] = useState("");
  const focusProvider = (id: string) => {
    document.getElementById(`provider-card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => document.getElementById(`provider-key-${id}`)?.focus(), 350);
  };
  const addEndpoint = () => {
    if (!url.trim()) { showToast?.("Paste the local endpoint URL first"); return; }
    const u = url.trim().replace(/\/$/, "");
    const box: BoxDef = { id: uid(), name: name.trim() || u.replace(/^https?:\/\//, ""), kind: "endpoint", url: u, note: "Added from a subscription card — a signed-in local agent/CLI endpoint.", capabilities: ["chat"] };
    setState((s: any) => ({ ...s, boxes: [...(s.boxes || [BUILTIN_BOX]), box] }));
    patchProviderSettings(setState, "custom", (x) => ({ ...x, baseUrl: u }));
    setName(""); setUrl("");
    showToast?.(`Box added: ${box.name} — custom provider now points at it`);
  };
  return (
    <div className="space-y-4">
      {SUBSCRIPTIONS.map((sub) => (
        <div key={sub.name} className={card2}>
          <div className="text-[15px] font-semibold">{sub.name} <span style={{ color: "var(--bb-text-2)" }}>· {sub.plans}</span></div>
          <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>
            Honest limit: a consumer subscription can&apos;t be consumed by a web app directly — there is no sign-in button here because none would work. What <b>does</b> work:
          </p>
          <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>
            <div>(a) Use an API key for the same provider — same models, billed separately from your subscription.</div>
            <div>(b) Run {sub.cli} signed in on your machine and add its local endpoint below as a Box — BlackBox then runs agents on that box.</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => focusProvider(sub.providerId)} className="surface-3 sq-sm px-3.5 py-2 text-xs font-bold">Use an API key instead</button>
            <button onClick={() => document.getElementById("boxes-panel")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="surface-3 sq-sm px-3.5 py-2 text-xs font-semibold">Add its local endpoint as a Box</button>
          </div>
        </div>
      ))}
      <div className={card2}>
        <Meta>Add local endpoint — signed-in agent/CLI on your machine</Meta>
        <div className="flex flex-wrap gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name — e.g. Claude Code box" className={`${inputCls2} min-w-[160px] flex-1`} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="URL — e.g. http://localhost:8080/v1" className={`${inputCls2} min-w-[220px] flex-1`} onKeyDown={(e) => e.key === "Enter" && addEndpoint()} />
          <button onClick={addEndpoint} className="bb-accent-bg sq-md flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold"><Plus size={14} /> Add endpoint</button>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--bb-text-3)" }}>Creates a Box and points the Custom provider at the same URL. The endpoint itself must be running and signed in on your machine — BlackBox cannot sign in for you.</p>
      </div>
    </div>
  );
}

/* ---------------- Boxes ---------------- */
export function BoxesPanel({ state, setState, showToast }: any) {
  const boxes: BoxDef[] = (state.boxes && state.boxes.length ? state.boxes : [BUILTIN_BOX]);
  const [name, setName] = useState(""); const [url, setUrl] = useState("");
  const [presetId, setPresetId] = useState("custom");
  const [note, setNote] = useState("");
  const [results, setResults] = useState<Record<string, string>>({});
  const [testing, setTesting] = useState<string | null>(null);
  const preset = BOX_PRESETS.find((x) => x.id === presetId);
  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = BOX_PRESETS.find((x) => x.id === id);
    if (p) { setName(p.name); setUrl(p.defaultUrl); setNote(p.note); }
    else { setNote(""); }
  };
  const add = () => {
    if (!url.trim()) { showToast?.("Give the box an endpoint URL"); return; }
    const u = url.trim().replace(/\/$/, "");
    const box: BoxDef = preset
      ? boxFromPreset(preset, u, name.trim() || undefined)
      : { id: uid(), name: name.trim() || u.replace(/^https?:\/\//, ""), kind: "endpoint", url: u, note: note.trim() || "Custom endpoint box.", capabilities: ["chat"] };
    setState((s: any) => ({ ...s, boxes: [...(s.boxes || [BUILTIN_BOX]), box] }));
    setName(""); setUrl(""); setPresetId("custom"); setNote("");
    showToast?.(`Box added: ${box.name}`);
  };
  const test = async (b: BoxDef) => {
    if (b.kind === "browser" || !b.url) { setResults((m) => ({ ...m, [b.id]: "This browser — always available, nothing to test." })); return; }
    setTesting(b.id);
    try {
      const looksOllama = /11434|ollama/i.test(b.url) || /ollama/i.test(b.name);
      const res = await fetch(looksOllama ? `${b.url}/api/tags` : `${b.url}/`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let extra = "";
      if (looksOllama) { try { const j = await res.json(); extra = ` — ${(j.models || []).length} model(s)`; } catch { /* reachable is enough */ } }
      setResults((m) => ({ ...m, [b.id]: `Reachable${extra} (${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})` }));
    } catch (e) { setResults((m) => ({ ...m, [b.id]: `Unreachable: ${(e as Error).message}` })); }
    finally { setTesting(null); }
  };
  return (
    <div id="boxes-panel" className={card2}>
      <Meta>Boxes — pick where each agent runs</Meta>
      <div className="space-y-2">
        {boxes.map((b) => (
          <div key={b.id} className="surface-3 sq-md flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: results[b.id]?.startsWith("Unreachable") ? "#f87171" : results[b.id] ? "#34d399" : b.kind === "browser" ? "#34d399" : "#6d7280" }} />
            <div className="min-w-[200px] flex-1">
              <div className="text-[13px] font-semibold">{b.name} <span className="surface-4 ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">{b.kind}</span></div>
              <div className="truncate text-[11px]" style={{ color: "var(--bb-text-3)" }}>{b.url || "Runs in this tab"} · {(b.capabilities || []).join(", ") || "chat"}{b.note ? ` · ${b.note}` : ""}</div>
              {results[b.id] && <div className="mt-0.5 text-[11px]" style={{ color: "var(--bb-text-2)" }}>{results[b.id]}</div>}
            </div>
            <button disabled={testing === b.id} onClick={() => test(b)} className="surface-4 sq-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-50">{testing === b.id ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />} Test</button>
            {b.id !== BUILTIN_BOX.id && <button onClick={() => setState((s: any) => ({ ...s, boxes: (s.boxes || []).filter((x: BoxDef) => x.id !== b.id) }))} className="surface-4 sq-sm px-3 py-1.5 text-xs font-semibold text-red-300">Delete</button>}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Dropdown ariaLabel="Box preset" className="min-w-[170px]" value={presetId} onChange={applyPreset}
          options={[{ value: "custom", label: "Custom URL" }, ...BOX_PRESETS.map((x) => ({ value: x.id, label: x.name, hint: x.kind }))]} />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Box name — e.g. Studio Ollama" className={`${inputCls2} min-w-[160px] flex-1`} />
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={preset ? preset.urlHint || preset.defaultUrl : "Endpoint URL — e.g. http://localhost:11434"} className={`${inputCls2} min-w-[220px] flex-1`} onKeyDown={(e) => e.key === "Enter" && add()} />
        <button onClick={add} className="surface-3 sq-md flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold"><Plus size={14} /> Add endpoint box</button>
      </div>
      <p className="mt-2 text-xs" style={{ color: "var(--bb-text-3)" }}>{preset ? `${preset.note} ${preset.urlHint ? `URL hint: ${preset.urlHint}. ` : ""}Capabilities: ${(preset.capabilities || []).join(", ") || "chat"}. The URL stays editable — set the port your box actually listens on (Rift's is yours to choose).` : "Custom endpoint box — any reachable URL. Pick a preset above to prefill name, URL and note."}</p>
    </div>
  );
}

/* ---------------- Vault & Connections ---------------- */
export function VaultView({ state, setState, showToast }: any) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-6">
      <h2 className="text-xl font-semibold">Vault & Connections</h2>
      <p className="mb-5 mt-1 flex items-start gap-2 text-sm" style={{ color: "var(--bb-text-2)" }}><KeyRound size={15} className="mt-0.5 shrink-0" />Credentials live in this browser&apos;s local storage, are shown masked in traces (never at all), and are never placed in a prompt, trace, or context preview. The model never sees your keys — only your own endpoint receives them, when you connect it.</p>
      <Meta>Providers — connect a model</Meta>
      <ProvidersPanel state={state} setState={setState} showToast={showToast} />
      <div className="mt-6"><Meta>Subscriptions — what actually works</Meta></div>
      <SubscriptionCards state={state} setState={setState} showToast={showToast} />
      <div className="mt-6"><BoxesPanel state={state} setState={setState} showToast={showToast} /></div>
      <div className={`${card2} mt-4`}>
        <Meta>Budgets (Nod spending pattern, for tokens)</Meta>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">Per thread <input type="number" value={state.budgets?.perThread || 20000} onChange={(e) => setState((s: any) => ({ ...s, budgets: { ...s.budgets, perThread: Number(e.target.value) || 20000 } }))} className="surface-3 sq-sm w-28 px-2 py-1.5 text-xs" /></label>
          <label className="flex items-center gap-2">Global <input type="number" value={state.budgets?.global || 200000} onChange={(e) => setState((s: any) => ({ ...s, budgets: { ...s.budgets, global: Number(e.target.value) || 200000 } }))} className="surface-3 sq-sm w-28 px-2 py-1.5 text-xs" /></label>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--bb-text-3)" }}>The harness checks budgets before every model call and writes the decision into the run trace. At the limit: the run is blocked, traced, and you are told — never silently truncated.</p>
      </div>
    </div>
  );
}

/* ---------------- Insights ---------------- */
export function InsightsView({ state, usage }: any) {
  const perProvider = Array.from(new Set(["demo", ...PROVIDER_DEFS.map((d) => d.id), ...usage.perThread.map((t: any) => t.provider)])).map((p) => ({ p, tok: usage.perThread.filter((t: any) => t.provider === p).reduce((a: number, t: any) => a + t.tok, 0) }));
  const maxP = Math.max(1, ...perProvider.map((x) => x.tok));
  const budgetPct = Math.min(100, Math.round((usage.total / Math.max(1, state.budgets?.global || 200000)) * 100));
  const runsByStatus = useMemo(() => { const m: Record<string, number> = {}; (state.runs || []).forEach((r: any) => { m[r.status] = (m[r.status] || 0) + 1; }); return m; }, [state.runs]);
  const bar = (v: number, max: number) => <div className="surface-3 mt-1.5 h-2.5 overflow-hidden rounded-full"><motion.div initial={{ width: 0 }} animate={{ width: `${max ? Math.max(3, Math.round((v / max) * 100)) : 0}%` }} transition={SPRING} className="h-full rounded-full" style={{ background: "var(--bb-accent)" }} /></div>;
  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <h2 className="text-xl font-semibold">Insights</h2>
      <p className="mb-5 mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>What your agent actually did — T3&apos;s usage accounting meets Nod&apos;s budget story.</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[["Tokens in", usage.inT], ["Tokens out", usage.outT], ["Messages", usage.msgs], ["Runs", (state.runs || []).length]].map(([l, v]: any) => (
          <div key={l} className={`${card2} text-center`}><div className="text-2xl font-bold tabular-nums">{v}</div><div className="bb-meta mt-1">{l}</div></div>
        ))}
      </div>
      <div className={`${card2} mt-4`}>
        <Meta>Global budget — {usage.total} of {state.budgets?.global || 200000} tokens ({budgetPct}%)</Meta>
        {bar(usage.total, state.budgets?.global || 200000)}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><Meta>By provider</Meta>{perProvider.map(({ p, tok }) => <div key={p} className="mb-2"><div className="flex justify-between text-xs"><span className="capitalize">{p}</span><span style={{ color: "var(--bb-text-3)" }}>{tok} tok</span></div>{bar(tok, maxP)}</div>)}</div>
          <div><Meta>Runs by status</Meta>{Object.entries(runsByStatus).length === 0 && <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>No runs yet.</div>}{Object.entries(runsByStatus).map(([k, v]) => <div key={k} className="mb-1.5 flex justify-between text-[13px]"><span className="capitalize">{k}</span><span className="tabular-nums">{v as number}</span></div>)}</div>
        </div>
      </div>
      <div className={`${card2} mt-4`}><Meta>By thread</Meta>
        {usage.perThread.length === 0 && <div className="text-sm" style={{ color: "var(--bb-text-2)" }}>No usage yet.</div>}
        {usage.perThread.map((t: any, i: number) => <div key={i} className="mb-2"><div className="flex justify-between text-xs"><span className="max-w-[300px] truncate">{t.title}</span><span style={{ color: "var(--bb-text-3)" }}>{t.tok} tok · {t.provider}</span></div>{bar(t.tok, Math.max(1, ...usage.perThread.map((x: any) => x.tok)))}</div>)}
        <p className="mt-3 text-[11px]" style={{ color: "var(--bb-text-3)" }}>Token counts are local estimates (words × 1.33) unless a provider reports them. Demo mode costs $0, always.</p>
      </div>
    </div>
  );
}

/* ---------------- Context preview ---------------- */
export function ContextPanel({ preview, opts, setOpts }: any) {
  return (
    <div className="sq surface-2 mb-3 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold"><Eye size={14} /> Context preview — exactly what the next run sends</span>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={opts.includeMemory} onChange={(e) => setOpts({ ...opts, includeMemory: e.target.checked })} /> Memories ({preview.memories.length})</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={opts.includeHistory} onChange={(e) => setOpts({ ...opts, includeHistory: e.target.checked })} /> Thread history ({preview.historyMessages})</label>
        <span className="ml-auto text-xs tabular-nums" style={{ color: "var(--bb-text-3)" }}>~{preview.totalTokens} tok · window meter</span>
      </div>
      <div className="surface-3 mb-2 h-2 overflow-hidden rounded-full"><div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.round((preview.totalTokens / 8000) * 100))}%`, background: "var(--bb-accent)" }} /></div>
      <pre className="surface-1 sq-sm max-h-44 overflow-y-auto whitespace-pre-wrap p-3 text-[11px] leading-relaxed" style={{ color: "var(--bb-text-2)" }}>{preview.text}</pre>
    </div>
  );
}

/* ---------------- HUD ---------------- */
export function HudOverlay({ user, presence, orbState, state, onExit }: any) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const d = new Date(now);
  const nextTask = (state.tasks || []).filter((t: any) => t.enabled && t.nextRun).sort((a: any, b: any) => a.nextRun - b.nextRun)[0];
  const working = (state.threads || []).filter((t: any) => t.status === "working");
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[70] flex flex-col items-center justify-center" style={{ background: "var(--bb-bg)" }}>
      <Orb state={orbState} size={190} />
      <div className="mt-2 text-6xl font-semibold tabular-nums tracking-tight">{d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div>
      <div className="mt-1 text-sm" style={{ color: "var(--bb-text-2)" }}>{d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · {presence.label}</div>
      <div className="mt-8 grid max-w-2xl grid-cols-1 gap-3 px-6 sm:grid-cols-3">
        <div className="sq surface-2 p-4 text-center"><div className="text-xl font-bold tabular-nums">{working.length}</div><div className="bb-meta mt-1">Threads working</div></div>
        <div className="sq surface-2 p-4 text-center"><div className="text-xl font-bold tabular-nums">{(state.threads || []).reduce((a: number, t: any) => a + t.proposals.filter((p: any) => p.status === "pending").length, 0)}</div><div className="bb-meta mt-1">Waiting on you</div></div>
        <div className="sq surface-2 p-4 text-center"><div className="truncate text-sm font-semibold">{nextTask ? nextTask.title : "Nothing scheduled"}</div><div className="bb-meta mt-1">{nextTask ? `Next · ${fmtDate(nextTask.nextRun)}` : "Next schedule"}</div></div>
      </div>
      <div className="mt-6 max-w-md px-6 text-center text-sm" style={{ color: "var(--bb-text-2)" }}>{user?.name ? `${user.name.split(" ")[0]}, I'm here. ` : ""}Schedules run while BlackBox is open — this HUD is the always-on face of the same harness.</div>
      <button onClick={onExit} className="surface-3 sq-md mt-8 px-5 py-2.5 text-sm font-semibold">Exit HUD (Esc)</button>
    </motion.div>
  );
}
