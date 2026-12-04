"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
 Activity, BarChart3, Bell, BookOpen, Brain, CalendarClock, Check, ChevronDown, CircleDot,
 Clock, Command, Copy, Cpu, FileText, Globe, Image as ImageIcon, Keyboard, Languages, Library,
 Loader2, Mic, Music, PanelRight, Play, Pause, Plus, Puzzle, RefreshCw, Search, Send, Settings,
 ShieldCheck, Sparkles, Square, Terminal, Trash2, Volume2, X, Zap, ArrowLeft, ExternalLink, Save,
} from "lucide-react";
import Markdown from "@/components/app/markdown";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, LayoutDashboard, Bot, Inbox, Gauge, KeyRound, Monitor, Users, MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AuthScreen, SegPills, Orb, CommandCenter, NudgesPanel, AgentsView, ApprovalsView, HarnessView, VaultView, InsightsView, PolicyEditor, ContextPanel, HudOverlay, SPRING, Dropdown, ProvidersPanel, BoxesPanel, providerSettingsFor, statusDot } from "@/components/app/v2";
import { loadSession, saveSession, initials, type Session } from "@/lib/blackbox/auth";
import { BUILTIN_BOX, DEFAULT_POLICY, DEFAULT_AGENTS, TOOLS, actionForProposal, buildContext, effectiveDecision, normalizeAgent, policyForAgent, splitGoal, traceEvent, type BoxDef, type RunRecord, type PolicyTable, type AgentProfile } from "@/lib/blackbox/harness";
import { PROVIDER_DEFS, defaultProviderSettings, streamChat, testProvider, type ProviderSettings } from "@/lib/blackbox/providers";
import {
 ActionProposal, ActivityEvent, ChangeEntry, ChatMessage, MemoryItem, ModeId, NoteItem,
 PLUGINS, PROMPT_LIBRARY, PermissionMode, ProviderId, ScheduledTask, Thread,
 buildImagePrompt, buildSongBlueprint, demoResponse, draftProposals, estimateTokens,
 fmtDate, fmtTime, summarizeText, uid,
} from "@/lib/blackbox/engine";

const LS_KEY = "blackbox-v1-state-v1";
type View = "command" | "chat" | "agents" | "approvals" | "automations" | "harness" | "vault" | "insights" | "memory" | "workspace" | "browser" | "plugins" | "schedules" | "settings" | "studios" | "image" | "voice" | "music" | "library" | "summarizer" | "translator";
type InspectorTab = "activity" | "changes" | "browser" | "workspace" | "memory" | "usage";

interface SettingsState { ollamaUrl: string; ollamaModels: string[]; ollamaStatus: string; openaiUrl: string; openaiKey: string; openaiModels: string[]; openaiStatus: string; providers: Record<string, ProviderSettings>; }
interface AppState {
 threads: Thread[]; activeId: string | null; memories: MemoryItem[]; notes: NoteItem[];
 tasks: ScheduledTask[]; enabledPlugins: string[]; activity: ActivityEvent[]; changes: ChangeEntry[];
 settings: SettingsState; testedProvider: boolean; boxes: BoxDef[];
 runs: RunRecord[]; policy: PolicyTable; budgets: { perThread: number; global: number };
 agents: AgentProfile[]; concurrency: number; dismissedNudges: string[];
 appearance: { density: "comfortable" | "compact"; accent: string };
 contextOpts: { includeMemory: boolean; includeHistory: boolean };
}
const DEFAULT_SETTINGS: SettingsState = { ollamaUrl: "http://localhost:11434", ollamaModels: [], ollamaStatus: "Not tested", openaiUrl: "https://api.openai.com/v1", openaiKey: "", openaiModels: [], openaiStatus: "Not tested", providers: defaultProviderSettings() };
/** v5 migration: fold any pre-v5 ollama/openai fields into settings.providers, keep the legacy fields synced for older views. */
function migrateSettings(raw: any): SettingsState {
 const providers: Record<string, ProviderSettings> = { ...defaultProviderSettings(), ...((raw && raw.providers) || {}) };
 const base: SettingsState = { ...DEFAULT_SETTINGS, ...(raw || {}), providers };
 if (raw && !raw.providers) {
  if (raw.ollamaUrl || raw.ollamaModels || raw.ollamaStatus) providers.ollama = { baseUrl: raw.ollamaUrl || providers.ollama.baseUrl, apiKey: providers.ollama.apiKey || "", models: raw.ollamaModels || [], status: raw.ollamaStatus || "Not tested" };
  if (raw.openaiUrl || raw.openaiKey || raw.openaiModels || raw.openaiStatus) providers.openai = { baseUrl: raw.openaiUrl || providers.openai.baseUrl, apiKey: raw.openaiKey || "", models: raw.openaiModels || [], status: raw.openaiStatus || "Not tested" };
 }
 const out: SettingsState = { ...base, providers };
 if (providers.ollama) { out.ollamaUrl = providers.ollama.baseUrl; out.ollamaModels = providers.ollama.models || []; out.ollamaStatus = providers.ollama.status || "Not tested"; }
 if (providers.openai) { out.openaiUrl = providers.openai.baseUrl; out.openaiKey = providers.openai.apiKey || ""; out.openaiModels = providers.openai.models || []; out.openaiStatus = providers.openai.status || "Not tested"; }
 return out;
}
const EMPTY: AppState = { threads: [], activeId: null, memories: [], notes: [], tasks: [], enabledPlugins: ["prompt-library", "voice-studio"], activity: [], changes: [], settings: DEFAULT_SETTINGS, testedProvider: false, boxes: [BUILTIN_BOX], runs: [], policy: { ...DEFAULT_POLICY }, budgets: { perThread: 20000, global: 200000 }, agents: DEFAULT_AGENTS, concurrency: 3, dismissedNudges: [], appearance: { density: "comfortable", accent: "violet" }, contextOpts: { includeMemory: true, includeHistory: true } };

const STATUS_META: Record<Thread["status"], { label: string; cls: string }> = {
 idle: { label: "Idle", cls: "bg-[var(--bb-text-3)]" },
 working: { label: "Working", cls: "bg-emerald-400 animate-pulse" },
 "waiting-approval": { label: "Waiting approval", cls: "bg-amber-400 animate-pulse" },
 "waiting-input": { label: "Waiting input", cls: "bg-sky-400" },
 done: { label: "Done", cls: "bg-[var(--bb-accent)]" },
 error: { label: "Error", cls: "bg-red-400" },
};
const PROVIDER_LABEL: Record<string, string> = Object.fromEntries(PROVIDER_DEFS.map((d) => [d.id, d.id === "demo" ? "Demo (offline)" : d.name]));

function modelsFor(s: AppState, p: ProviderId): string[] {
 if (p === "demo") return ["blackbox-demo-1"];
 const ps = s.settings.providers?.[p as string];
 if (ps?.models?.length) return ps.models;
 const def = PROVIDER_DEFS.find((d) => d.id === p);
 if (def?.models?.length) return def.models;
 if (p === "ollama") return s.settings.ollamaModels.length ? s.settings.ollamaModels : ["llama3.1", "qwen2.5", "mistral"];
 return s.settings.openaiModels.length ? s.settings.openaiModels : ["gpt-4o-mini", "gpt-4o"];
}
function boxFor(s: AppState, agent: AgentProfile | null | undefined): BoxDef {
 const boxes = s.boxes?.length ? s.boxes : [BUILTIN_BOX];
 return boxes.find((b) => b.id === (agent?.boxId || "this-browser")) || BUILTIN_BOX;
}

export default function BlackBoxApp() {
 const [state, setState] = useState<AppState>(EMPTY);
 const [loaded, setLoaded] = useState(false);
 const [view, setView] = useState<View>("command");
 const [tab, setTab] = useState<InspectorTab>("activity");
 const [inspectorOpen, setInspectorOpen] = useState(true);
 const [input, setInput] = useState("");
 const [search, setSearch] = useState("");
 const [paletteOpen, setPaletteOpen] = useState(false);
 const [paletteQ, setPaletteQ] = useState("");
 const [shortcutsOpen, setShortcutsOpen] = useState(false);
 const [toast, setToast] = useState<string | null>(null);
 const [contextChips, setContextChips] = useState<string[]>([]);
 const [session, setSession] = useState<Session | null>(null);
 const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
 const [openClusters, setOpenClusters] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem("blackbox-clusters") || "{}"); } catch { return {}; } });
 useEffect(() => { try { localStorage.setItem("blackbox-clusters", JSON.stringify(openClusters)); } catch { /* private mode */ } }, [openClusters]);
 const clusterOpen = (g: string) => openClusters[g] !== false;
 const [studioTab, setStudioTab] = useState<"image" | "voice" | "music" | "summarizer" | "translator">("image");
 const [hudOpen, setHudOpen] = useState(false);
 const [settingsTab, setSettingsTab] = useState("providers");
 const [harnessAgentId, setHarnessAgentId] = useState<string | null>(null);
 const [contextOpen, setContextOpen] = useState(false);
 const [listening, setListening] = useState(false);
 const [speakReplies, setSpeakReplies] = useState(false);
 const [browserUrl, setBrowserUrl] = useState("https://example.com");
 const [browserSrc, setBrowserSrc] = useState("https://example.com");
 const aborters = useRef<Map<string, AbortController>>(new Map());
 const scrollRef = useRef<HTMLDivElement>(null);
 const stateRef = useRef(state);
 stateRef.current = state;

 // ---------- persistence ----------
 useEffect(() => {
 try { const raw = localStorage.getItem(LS_KEY); if (raw) { const parsed = JSON.parse(raw); setState({ ...EMPTY, ...parsed, settings: migrateSettings(parsed.settings || {}), boxes: parsed.boxes?.length ? [BUILTIN_BOX, ...parsed.boxes.filter((b: BoxDef) => b.id !== BUILTIN_BOX.id)] : [BUILTIN_BOX], policy: { ...DEFAULT_POLICY, ...(parsed.policy || {}) }, budgets: { ...EMPTY.budgets, ...(parsed.budgets || {}) }, agents: parsed.agents?.length ? parsed.agents.map(normalizeAgent) : DEFAULT_AGENTS, appearance: { ...EMPTY.appearance, ...(parsed.appearance || {}) }, contextOpts: { ...EMPTY.contextOpts, ...(parsed.contextOpts || {}) } }); } } catch { /* fresh start */ }
 setSession(loadSession());
 setLoaded(true);
 }, []);
 useEffect(() => { if (loaded) { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* quota */ } } }, [state, loaded]);
 // Marketing hero deep-link (guide §4, rung 3): "Open this thread in BlackBox"
 // carries the visitor's demo prompt into a fresh thread's composer.
 useEffect(() => { if (!loaded) return; try { const hp = localStorage.getItem("blackbox-hero-prompt"); if (hp) { localStorage.removeItem("blackbox-hero-prompt"); newThread(); setInput(hp); setView("chat"); } } catch { /* private mode */ } }, [loaded]);
 useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [state.threads, view]);
 useEffect(() => {
 const h = (e: KeyboardEvent) => {
 if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((v) => !v); }
 if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") { e.preventDefault(); newThread(); }
 if (e.key === "Escape") { setPaletteOpen(false); setShortcutsOpen(false); setHudOpen(false); }
 };
 window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 const showToast = useCallback((msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2600); }, []);

 const active = useMemo(() => state.threads.find((t) => t.id === state.activeId) || null, [state.threads, state.activeId]);
 const log = useCallback((threadId: string, label: string, kind: ActivityEvent["kind"], detail?: string) => {
 setState((s) => ({ ...s, activity: [{ id: uid(), threadId, label, detail, kind, at: Date.now() }, ...s.activity].slice(0, 300) }));
 }, []);

 // ---------- harness ----------
 const patchRun = useCallback((runId: string, fn: (r: RunRecord) => RunRecord) => {
 setState((s) => ({ ...s, runs: s.runs.map((r) => (r.id === runId ? fn(r) : r)) }));
 }, []);
 const addTrace = useCallback((runId: string, kind: Parameters<typeof traceEvent>[0], label: string, detail?: string, ms?: number) => {
 patchRun(runId, (r) => ({ ...r, trace: [...r.trace, traceEvent(kind, label, detail, ms)] }));
 }, [patchRun]);
 const traceLatest = useCallback((threadId: string, kind: Parameters<typeof traceEvent>[0], label: string, detail?: string) => {
 setState((s) => {
 const idx = s.runs.findIndex((r) => r.threadId === threadId);
 if (idx < 0) return s;
 const runs = [...s.runs];
 runs[idx] = { ...runs[idx], trace: [...runs[idx].trace, traceEvent(kind, label, detail)] };
 return { ...s, runs };
 });
 }, []);

 // ---------- threads ----------
 const newThread = useCallback((preset?: Partial<Thread>): string => {
 const t: Thread = {
 id: uid(), agentId: preset?.agentId, title: preset?.title || "New thread", provider: preset?.provider || "demo",
 model: preset?.model || "blackbox-demo-1", mode: preset?.mode || "ask", effort: preset?.effort || "medium",
 appMode: preset?.appMode || "chat", status: "waiting-input", messages: [], proposals: [],
 createdAt: Date.now(), updatedAt: Date.now(),
 };
 setState((s) => ({ ...s, threads: [t, ...s.threads], activeId: t.id }));
 setView("chat");
 return t.id;
 }, []);

 const patchThread = useCallback((id: string, fn: (t: Thread) => Thread) => {
 setState((s) => ({ ...s, threads: s.threads.map((t) => (t.id === id ? { ...fn(t), updatedAt: Date.now() } : t)) }));
 }, []);

 const deleteThread = (id: string) => {
 aborters.current.get(id)?.abort();
 setState((s) => ({ ...s, threads: s.threads.filter((t) => t.id !== id), activeId: s.activeId === id ? (s.threads.find((t) => t.id !== id)?.id || null) : s.activeId }));
 };

 // ---------- provider streaming ----------
 const streamInto = useCallback(async (threadId: string, assistantId: string, fullPromptThread: Thread, userText: string, systemText?: string, temperature?: number) => {
 const s = stateRef.current;
 const provider = fullPromptThread.provider;
 const append = (delta: string) => patchThread(threadId, (t) => ({ ...t, messages: t.messages.map((m) => m.id === assistantId ? { ...m, content: m.content + delta } : m) }));
 const controller = new AbortController();
 aborters.current.set(threadId, controller);
 try {
 if (provider === "demo") {
 const full = demoResponse(userText, { effort: fullPromptThread.effort, mode: fullPromptThread.mode, appMode: fullPromptThread.appMode });
 const words = full.split(/(?<=\s)/);
 for (const w of words) {
 if (controller.signal.aborted) break;
 append(w);
 await new Promise((r) => setTimeout(r, 14));
 }
 } else {
 const agentForRun = fullPromptThread.agentId ? (s.agents.find((a) => a.id === fullPromptThread.agentId) || null) : null;
 const box = boxFor(s, agentForRun);
 const ps = providerSettingsFor(s as any, provider as string);
 // Box rule: an endpoint box lends its URL to ollama/custom providers.
 const baseUrl = box.kind === "endpoint" && box.url && (provider === "ollama" || provider === "custom") ? box.url : ps.baseUrl;
 const messages = [...(systemText ? [{ role: "system" as const, content: systemText }] : []), ...fullPromptThread.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role as "user" | "assistant" | "system", content: m.content })), { role: "user" as const, content: userText }];
 await streamChat({ provider, baseUrl, apiKey: ps.apiKey, model: fullPromptThread.model, messages, temperature, signal: controller.signal, onToken: (d: string) => append(d) });
 }
 patchThread(threadId, (t) => ({ ...t, status: t.proposals.some((p) => p.status === "pending") ? "waiting-approval" : "done", messages: t.messages.map((m) => m.id === assistantId ? { ...m, tokens: estimateTokens(m.content) } : m) }));
 } catch (err) {
 if ((err as Error).name === "AbortError") { patchThread(threadId, (t) => ({ ...t, status: "done" })); return; }
 append(`\n\n> **Connection problem:** ${(err as Error).message}. Check Settings — is the server running and the URL right? Or switch this thread to Demo (offline) and keep working.`);
 patchThread(threadId, (t) => ({ ...t, status: "error" }));
 log(threadId, "Provider error", "provider", (err as Error).message);
 } finally { aborters.current.delete(threadId); }
 }, [patchThread, log]);

 // ---------- actions / approvals ----------
 const executeProposal = useCallback((thread: Thread, p: ActionProposal) => {
 const now = Date.now();
 const added: string[] = [];
 setState((s) => {
 let ns = { ...s };
 if (p.kind === "memory") { ns = { ...ns, memories: [{ id: uid(), text: p.payload, source: `Thread: ${thread.title}`, at: now }, ...ns.memories] }; added.push(`Memory: ${p.payload.slice(0, 60)}`); }
 if (p.kind === "note") { ns = { ...ns, notes: [{ id: uid(), title: p.payload.slice(0, 48) || "Note", body: p.payload, at: now, updatedAt: now }, ...ns.notes] }; added.push(`Note: ${p.payload.slice(0, 60)}`); }
 if (p.kind === "task") { const task: ScheduledTask = { id: uid(), title: p.payload.slice(0, 48), prompt: p.payload, threadId: thread.id, intervalMin: 60, enabled: true, nextRun: now + 3600_000, runs: 0 }; ns = { ...ns, tasks: [task, ...ns.tasks] }; added.push(`Scheduled task (every 60 min): ${task.title}`); }
 if (p.kind === "summary") { const body = summarizeText(thread.messages.map((m) => m.content).join(" "), 5); ns = { ...ns, notes: [{ id: uid(), title: `Summary — ${thread.title}`, body, at: now, updatedAt: now }, ...ns.notes] }; added.push(`Summary note for ${thread.title}`); }
 if (p.kind === "plugin") { if (!ns.enabledPlugins.includes(p.payload)) ns = { ...ns, enabledPlugins: [...ns.enabledPlugins, p.payload] }; added.push(`Plugin enabled: ${p.payload}`); }
 ns = { ...ns, changes: [{ id: uid(), threadId: thread.id, turnLabel: p.title, summary: `Executed: ${p.title}`, added, at: now }, ...ns.changes].slice(0, 100) };
 return ns;
 });
 log(thread.id, `Action executed: ${p.title}`, "action", p.detail);
 traceLatest(thread.id, "execution", `Tool executed: ${p.title}`, p.detail);
 setState((s) => {
 const th = s.threads.find((t) => t.id === thread.id);
 const stillPending = th ? th.proposals.some((x) => x.status === "pending" && x.id !== p.id) : false;
 if (stillPending) return s;
 const idx = s.runs.findIndex((r) => r.threadId === thread.id && r.status === "waiting-approval");
 if (idx < 0) return s;
 const runs = [...s.runs]; runs[idx] = { ...runs[idx], status: "done", endedAt: Date.now() };
 return { ...s, runs };
 });
 patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? { ...x, status: "executed" } : x), status: t.proposals.filter((x) => x.id !== p.id && x.status === "pending").length ? "waiting-approval" : "done" }));
 showToast(`Done: ${p.title}`);
 }, [log, patchThread, showToast, traceLatest]);

 const decideProposal = (thread: Thread, p: ActionProposal, decision: "approve" | "deny" | "edit", edited?: string) => {
 if (decision === "deny") { patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? { ...x, status: "denied" } : x), status: "done" })); log(thread.id, `Action denied: ${p.title}`, "action"); traceLatest(thread.id, "approval", `Denied by user: ${p.title}`); return; }
 traceLatest(thread.id, "approval", `${decision === "edit" ? "Approved (edited)" : "Approved"} by user: ${p.title}`);
 const finalP = edited ? { ...p, payload: edited, detail: edited } : p;
 if (decision === "edit") patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? finalP : x) }));
 executeProposal(thread, finalP);
 };

 // ---------- sending ----------
 const send = useCallback(async (raw?: string, threadOverride?: Thread, existingRunId?: string) => {
 const text = (raw ?? input).trim();
 if (!text) return;
 let thread = threadOverride || active;
 if (!thread) { const id = newThread(); thread = { ...(stateRef.current.threads.find((t) => t.id === id) as Thread) }; }
 if (!thread) return;
 const tid = thread.id;
 // ===== Harness: resolve the agent (if any) — its setup governs this run =====
 const agent = thread!.agentId ? (stateRef.current.agents.find((a) => a.id === thread!.agentId) || null) : null;
 // ===== Harness: create (or resume) the run record =====
 const runId = existingRunId || uid();
 const ctxPreview = buildContext(thread, stateRef.current.memories, stateRef.current.contextOpts, agent);
 // ===== Runtime gate: a paused agent refuses new runs (traced + toasted, never silent) =====
 if (agent?.paused && !existingRunId) {
 const run: RunRecord = { id: runId, threadId: tid, threadTitle: thread.title, prompt: text, provider: thread.provider, model: thread.model, agentId: agent.id, status: "failed", createdAt: Date.now(), endedAt: Date.now(), tokensEst: 0, trace: [traceEvent("system", `Run refused — ${agent.name} is paused`, "Resume it in Harness → Runtimes. Nothing was sent to any model.")] };
 setState((st) => ({ ...st, runs: [run, ...st.runs].slice(0, 120) }));
 showToast(`${agent.name} is paused — run refused (see Harness trace)`);
 if (raw === undefined) setInput("");
 return;
 }
 if (!existingRunId) {
 const run: RunRecord = { id: runId, threadId: tid, threadTitle: thread.title, prompt: text, provider: thread.provider, model: thread.model, agentId: agent?.id, status: "queued", createdAt: Date.now(), tokensEst: ctxPreview.totalTokens + estimateTokens(text), trace: [traceEvent("queued", "Run queued", `${thread.provider}/${thread.model}`), traceEvent("system", `Box: ${boxFor(stateRef.current, agent).name}`, boxFor(stateRef.current, agent).kind === "endpoint" ? (boxFor(stateRef.current, agent).url || "endpoint box") : "Runs in this browser"), traceEvent("context", "Context assembled", `${ctxPreview.memories.length} memories · ${ctxPreview.historyMessages} history msgs · ~${ctxPreview.totalTokens} tok`), ...(agent ? [traceEvent("system", `Agent config applied: ${agent.name}`, `prompt "${agent.prompt.slice(0, 90)}${agent.prompt.length > 90 ? "…" : ""}" · tools [${agent.tools.join(", ") || "none"}] · plugins [${(agent.plugins || []).join(", ") || "none"}] · budget ${agent.budget ?? 20000} tok · effort ${agent.effort || "medium"} · temp ${agent.temperature ?? 0.7} · memory ${agent.memoryAccess === false ? "off" : "on"}`)] : [])] };
 setState((s) => ({ ...s, runs: [run, ...s.runs].slice(0, 120) }));
 }
 const runningCount = stateRef.current.runs.filter((r) => r.status === "running" && r.id !== runId).length;
 if (runningCount >= (stateRef.current.concurrency || 3)) {
 patchRun(runId, (r) => ({ ...r, status: "queued", queuedPrompt: text, trace: [...r.trace, traceEvent("system", `Queued — concurrency limit ${stateRef.current.concurrency} reached`)] }));
 showToast("Run queued — concurrency limit reached");
 return;
 }
 patchRun(runId, (r) => ({ ...r, status: "running", startedAt: Date.now(), queuedPrompt: undefined }));
 // ===== Harness: budget gate (checked + traced BEFORE any model call) =====
 const threadTokens = thread.messages.reduce((a, m) => a + (m.tokens || estimateTokens(m.content)), 0);
 const globalTokens = stateRef.current.threads.reduce((a, t) => a + t.messages.reduce((x, m) => x + (m.tokens || estimateTokens(m.content)), 0), 0);
 const perThreadLimit = agent?.budget ? Math.min(stateRef.current.budgets?.perThread || 20000, agent.budget) : (stateRef.current.budgets?.perThread || 20000);
 const overThread = threadTokens + ctxPreview.totalTokens > perThreadLimit;
 const overGlobal = globalTokens + ctxPreview.totalTokens > (stateRef.current.budgets?.global || 200000);
 addTrace(runId, "budget", "Budget check", `thread ~${threadTokens}/${perThreadLimit} tok${agent?.budget ? ` (agent ${agent.name} budget ${agent.budget})` : ""} · global ~${globalTokens}/${stateRef.current.budgets?.global} tok`);
 if (overThread || overGlobal) {
 addTrace(runId, "error", "Run BLOCKED by budget", overThread ? "Per-thread budget exceeded" : "Global budget exceeded");
 patchRun(runId, (r) => ({ ...r, status: "failed", endedAt: Date.now() }));
 patchThread(tid, (t) => ({ ...t, status: "error", messages: [...t.messages, { id: uid(), role: "assistant", content: `> **Blocked by the harness budget gate.** This thread is at ~${threadTokens} tokens (limit ${perThreadLimit}${agent?.budget ? ` — set by agent ${agent.name}'s budget` : ""})${overGlobal ? ` and the global budget (${stateRef.current.budgets?.global}) is also exhausted` : ""}. Raise the limit in Harness or Vault, or start a fresh thread. The block was written into this run's trace — nothing was silently truncated.`, createdAt: Date.now(), kind: "chat" }] }));
 if (raw === undefined) setInput("");
 return;
 }
 const memPrefix = stateRef.current.contextOpts.includeMemory && agent?.memoryAccess !== false && stateRef.current.memories.length ? `[Memories the user approved for context: ${stateRef.current.memories.map((m) => m.text).join(" · ")}]\n\n` : "";
 const contextPrefix = memPrefix + (contextChips.length ? `[Context: ${contextChips.join(" · ")}]\n\n` : "");
 const userMsg: ChatMessage = { id: uid(), role: "user", content: text, tokens: estimateTokens(text), createdAt: Date.now(), kind: "chat" };
 const assistantId = uid();
 const assistantMsg: ChatMessage = { id: assistantId, role: "assistant", content: "", model: thread.model, createdAt: Date.now(), kind: thread.mode === "plan" ? "plan" : "chat" };
 const baseThread: Thread = { ...thread, title: thread.messages.length === 0 ? text.slice(0, 42) : thread.title, status: "working", messages: [...thread.messages, userMsg, assistantMsg] };
 patchThread(tid, () => baseThread);
 if (raw === undefined) { setInput(""); setContextChips([]); }
 log(tid, `Turn started (${PROVIDER_LABEL[thread.provider]} · ${thread.model})`, "turn", text.slice(0, 80));
 const t0 = Date.now();
 addTrace(runId, "model", "Model call started", `${thread.provider}/${thread.model}${stateRef.current.contextOpts.includeMemory ? "" : " · memories excluded by user"}`);
 await streamInto(tid, assistantId, baseThread, contextPrefix + text, ctxPreview.system, agent?.temperature);
 addTrace(runId, "model", "Model call finished", undefined, Date.now() - t0);
 addTrace(runId, "checkpoint", "Checkpoint written", "Turn + messages checkpointed; see Changes for executed effects");
 if (speakReplies && typeof window !== "undefined" && "speechSynthesis" in window) {
 const done = stateRef.current.threads.find((t) => t.id === tid);
 const last = done && [...done.messages].reverse().find((m) => m.role === "assistant" && m.content);
 if (last) { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(last.content.replace(/[#*`>]/g, "").slice(0, 500))); }
 }
 // draft proposals from intent (not in Plan mode) — gated by the POLICY TABLE, not the prompt
 let anyPending = false;
 if (thread.mode !== "plan") {
 const fresh = stateRef.current.threads.find((t) => t.id === tid);
 if (fresh) {
 const props = draftProposals(text, fresh);
 let suppressedTools = 0;
 const KIND_TO_TOOL: Record<string, string> = { memory: "save-memory", note: "create-note", task: "create-schedule", summary: "summarize-save", plugin: "enable-plugin" };
 for (const p of props) {
 const action = actionForProposal(p);
 if (agent && !agent.tools.includes(KIND_TO_TOOL[p.kind])) {
 suppressedTools++;
 addTrace(runId, "policy", `Tool NOT enabled for ${agent.name}: ${p.title}`, `${KIND_TO_TOOL[p.kind]} is off in this agent's setup (Harness → Agent inspector) — proposal suppressed`);
 log(tid, `Agent tool gate suppressed: ${p.title}`, "action");
 continue;
 }
 const pol = policyForAgent(stateRef.current.policy, agent, action);
 const decision = effectiveDecision(thread.mode, pol);
 addTrace(runId, "tool-proposal", `Tool proposed: ${p.title}`, `${action} · mode=${thread.mode} · policy=${pol}${agent?.policyOverrides?.[action] ? " (agent override)" : ""} → ${decision}`);
 if (decision === "blocked") {
 addTrace(runId, "policy", `Policy BLOCKED: ${p.title}`, `${action} is set to Block in the ${agent?.policyOverrides?.[action] ? "agent's policy overrides" : "trust table"}`);
 patchThread(tid, (t) => ({ ...t, proposals: [...t.proposals, { ...p, status: "denied" as const }] }));
 log(tid, `Policy blocked action: ${p.title}`, "action");
 } else if (decision === "execute") {
 executeProposal(fresh, p);
 } else {
 anyPending = true;
 patchThread(tid, (t) => ({ ...t, proposals: [...t.proposals, p], status: "waiting-approval" }));
 }
 }
 if (anyPending) log(tid, `${props.length} action(s) waiting approval`, "action");
 if (suppressedTools > 0 && !anyPending && agent) {
 patchThread(tid, (t) => ({ ...t, messages: [...t.messages, { id: uid(), role: "assistant", content: `> **Harness note:** the reply above mentions a proposed action, but it was **not** created — the tool behind it is disabled in **${agent.name}'s** setup (Harness → Agent inspector → Tools). Nothing is waiting for approval. Enable the tool there and ask again if you want it.`, createdAt: Date.now(), kind: "chat" }] }));
 }
 }
 }
 patchRun(runId, (r) => ({ ...r, status: anyPending ? "waiting-approval" : "done", endedAt: Date.now() }));
 }, [input, active, newThread, patchThread, log, streamInto, executeProposal, contextChips, addTrace, patchRun, speakReplies]);

 const stop = (id: string) => { aborters.current.get(id)?.abort(); patchThread(id, (t) => ({ ...t, status: "done" })); };

 // queue watcher: start queued runs when a concurrency slot frees
 const sendRef = useRef(send); sendRef.current = send;
 useEffect(() => {
 const running = state.runs.filter((r) => r.status === "running").length;
 const queued = state.runs.find((r) => r.status === "queued" && r.queuedPrompt);
 if (queued && running < (state.concurrency || 3)) {
 const thread = state.threads.find((t) => t.id === queued.threadId);
 if (thread) { const qp = queued.queuedPrompt as string; patchRun(queued.id, (r) => ({ ...r, queuedPrompt: undefined })); setTimeout(() => sendRef.current(qp, thread, queued.id), 30); }
 }
 }, [state.runs, state.threads, state.concurrency, patchRun]);

 const cancelRun = (run: RunRecord) => { aborters.current.get(run.threadId)?.abort(); patchRun(run.id, (r) => ({ ...r, status: "cancelled", endedAt: Date.now(), trace: [...r.trace, traceEvent("system", "Cancelled by user")] })); patchThread(run.threadId, (t) => ({ ...t, status: "done" })); };
 const retryRun = (run: RunRecord) => { const thread = stateRef.current.threads.find((t) => t.id === run.threadId); if (thread) send(run.prompt, thread); };
 const replayRun = (run: RunRecord) => {
 const src = stateRef.current.threads.find((t) => t.id === run.threadId);
 if (!src) return;
 const id = newThread({ title: `${src.title} (replay)`, provider: src.provider, model: src.model, mode: src.mode });
 setTimeout(() => {
 patchThread(id, (t) => ({ ...t, messages: src.messages }));
 const nt = stateRef.current.threads.find((t) => t.id === id);
 if (nt) send(run.prompt, { ...nt, messages: src.messages });
 showToast("Replayed from checkpoint in a new thread");
 }, 60);
 };

 const orchestrate = (goal: string) => {
 const parts = splitGoal(goal);
 parts.forEach((part, i) => {
 const agent = stateRef.current.agents.find((a) => a.id === part.agentId) || stateRef.current.agents[0];
 const id = newThread({ title: part.title, agentId: agent?.id, provider: agent?.provider || "demo", model: agent?.model || "blackbox-demo-1", mode: agent?.mode || "ask", effort: agent?.effort || "medium" });
 setTimeout(() => {
 const t = stateRef.current.threads.find((x) => x.id === id);
 if (t) send(part.prompt, t);
 }, 120 * (i + 1));
 });
 showToast(`Orchestrator: ${parts.length} agents on it — watch Threads / Harness`);
 setView("harness");
 };
 const briefAgent = (agent: AgentProfile) => {
 const id = newThread({ title: `${agent.name} — new brief`, agentId: agent.id, provider: agent.provider, model: agent.model, mode: agent.mode, effort: agent.effort || "medium" });
 showToast(`${agent.name} is ready — type your brief`);
 return id;
 };

 const toggleListen = () => {
 if (listening) { setListening(false); return; }
 const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
 if (!SR) { showToast("Speech recognition isn't supported in this browser (Chrome/Edge support it) — typing still works everywhere"); return; }
 const rec = new SR(); rec.lang = "en-US"; rec.interimResults = false;
 rec.onresult = (e: any) => { const txt = Array.from(e.results).map((r: any) => r[0].transcript).join(" "); setListening(false); if (!active) newThread(); setView("chat"); setInput(txt); showToast("Heard you — review and press Send"); };
 rec.onerror = () => setListening(false); rec.onend = () => setListening(false);
 setListening(true); rec.start();
 };

 // ---------- scheduled tasks ----------
 const runTask = useCallback(async (task: ScheduledTask) => {
 let thread = stateRef.current.threads.find((t) => t.id === task.threadId);
 if (!thread) { const id = newThread({ title: `⏰ ${task.title}` }); thread = stateRef.current.threads.find((t) => t.id === id) || undefined; if (!thread) return; task = { ...task, threadId: thread.id }; }
 setState((s) => ({ ...s, tasks: s.tasks.map((x) => x.id === task.id ? { ...x, lastRun: Date.now(), runs: x.runs + 1, nextRun: Date.now() + x.intervalMin * 60_000 } : x), activeId: thread!.id }));
 log(thread.id, `Scheduled run: ${task.title}`, "schedule");
 await send(task.prompt, thread);
 }, [newThread, send, log]);

 useEffect(() => {
 const iv = setInterval(() => {
 const now = Date.now();
 stateRef.current.tasks.filter((t) => t.enabled && t.nextRun && t.nextRun <= now).forEach((t) => runTask(t));
 }, 10000);
 return () => clearInterval(iv);
 }, [runTask]);

 const seedDemo = () => {
 const id = newThread({ title: "Welcome to BlackBox v1" });
 setTimeout(() => {
 const t = stateRef.current.threads.find((x) => x.id === id);
 if (t) send("Show me what BlackBox v1 can do — remember that I prefer local models and full privacy", t);
 }, 60);
 };

 const usage = useMemo(() => {
 let inT = 0, outT = 0, msgs = 0;
 const perThread = state.threads.map((t) => {
 let tok = 0; t.messages.forEach((m) => { tok += m.tokens || estimateTokens(m.content); if (m.role === "user") inT += m.tokens || 0; else outT += m.tokens || estimateTokens(m.content); msgs++; });
 return { title: t.title, tok, provider: t.provider };
 });
 return { inT, outT, msgs, perThread, total: inT + outT };
 }, [state.threads]);

 const onboarding = [
 { label: "Connect or test a model provider", done: state.testedProvider || state.threads.some((t) => t.messages.some((m) => m.role === "assistant" && m.content.length > 0)) },
 { label: "Create a thread and send a message", done: state.threads.some((t) => t.messages.length > 0) },
 { label: "Approve an action (memory / note / task)", done: state.changes.length > 0 },
 { label: "Enable a plugin and try a studio", done: state.enabledPlugins.length > 2 || state.notes.length > 0 },
 ];

 // ---------- presence, brief, nudges (Jarvis layer) ----------
 const pendingApprovals = state.threads.reduce((a, t) => a + t.proposals.filter((x) => x.status === "pending").length, 0);
 const runningRuns = state.runs.filter((r) => r.status === "running").length;
 const presence = listening
 ? { label: "Listening", detail: "Microphone is live — say the thing.", dot: "#38bdf8" }
 : runningRuns > 0
 ? { label: `Working — ${runningRuns} run${runningRuns > 1 ? "s" : ""} in flight`, detail: "The harness is executing. Traces are live in Harness.", dot: "#34d399" }
 : pendingApprovals > 0
 ? { label: `Waiting on you — ${pendingApprovals} approval${pendingApprovals > 1 ? "s" : ""}`, detail: "Agents are paused at the policy gate until you decide.", dot: "#fbbf24" }
 : { label: "Online — always on", detail: "Idle and ready. Schedules run while this tab is open.", dot: "#7c6cf0" };
 const orbState = listening ? "listening" : runningRuns > 0 ? "working" : pendingApprovals > 0 ? "waiting" : "idle";
 const brief = [
 ...(pendingApprovals ? [{ icon: "🛡", text: `${pendingApprovals} approval${pendingApprovals > 1 ? "s are" : " is"} waiting — nothing executes without you.`, run: () => setView("approvals") }] : []),
 ...state.tasks.filter((t) => t.enabled).slice(0, 2).map((t) => ({ icon: "⏰", text: `Schedule active: "${t.title}" — next ${t.nextRun ? fmtDate(t.nextRun) : "soon"}.`, run: () => setView("automations") })),
 ...(runningRuns ? [{ icon: "⚙️", text: `${runningRuns} run${runningRuns > 1 ? "s" : ""} in flight right now — watch the traces live.`, run: () => setView("harness") }] : []),
 ...(state.runs.filter((r) => r.status === "done").length ? [{ icon: "✓", text: `${state.runs.filter((r) => r.status === "done").length} runs completed so far · ~${usage.total} tokens used of your ${state.budgets.global} budget.`, run: () => setView("insights") }] : []),
 ...(!state.threads.length ? [{ icon: "✦", text: "No threads yet — brief an agent or hand the Orchestrator a whole goal.", run: () => setView("agents") }] : []),
 ];
 const nudges = useMemo(() => {
 const out: { id: string; text: string; prompt: string; title: string }[] = [];
 const counts = new Map<string, number>();
 state.runs.forEach((r) => { const k = r.prompt.toLowerCase().includes("summar") ? "summarize" : r.prompt.toLowerCase().includes("remember") ? "remember" : r.prompt.toLowerCase().slice(0, 24); counts.set(k, (counts.get(k) || 0) + 1); });
 counts.forEach((n, k) => { if (n >= 2) out.push({ id: `nudge-repeat-${k}`, text: `You've run "${k}…" ${n} times. Want it on a schedule so it just happens?`, prompt: `Run the recurring task: ${k}`, title: `Scheduled: ${k.slice(0, 30)}` }); });
 if (state.memories.length >= 2 && !state.tasks.length) out.push({ id: "nudge-brief", text: "You have memories saved but no morning brief. A daily brief that uses them is the classic Jarvis move.", prompt: "Give me my morning brief: priorities, anything waiting on me, and one thing I should not forget.", title: "Morning brief" });
 if (state.threads.length >= 3 && !state.notes.length) out.push({ id: "nudge-summary", text: "Several threads, no saved summaries. A weekly digest note would keep the signal and drop the noise.", prompt: "Summarize my recent threads into one decision-ready digest.", title: "Weekly thread digest" });
 return out.filter((n) => !state.dismissedNudges.includes(n.id));
 }, [state.runs, state.memories.length, state.tasks.length, state.threads.length, state.notes.length, state.dismissedNudges]);
 const acceptNudge = (n: { id: string; prompt: string; title: string }) => {
 setState((st) => ({ ...st, tasks: [{ id: uid(), title: n.title, prompt: n.prompt, threadId: st.activeId || "", intervalMin: 1440, dailyTime: "08:00", enabled: true, nextRun: Date.now() + 1440 * 60_000, runs: 0 }, ...st.tasks], dismissedNudges: [...st.dismissedNudges, n.id] }));
 showToast("Schedule created from nudge — see Automations");
 };

 // ---------- small render helpers ----------
 const Btn = ({ children, onClick, cls = "", title }: { children: React.ReactNode; onClick?: () => void; cls?: string; title?: string }) => (
 <button title={title} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--bb-surface-3)] ${cls}`}>{children}</button>
 );
 const SectionTitle = ({ children }: { children: React.ReactNode }) => <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--bb-text-3)]">{children}</div>;

 const filteredThreads = state.threads.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
 const paletteItems: { label: string; hint: string; run: () => void }[] = [
 { label: "New thread", hint: "Ctrl+N", run: () => newThread() },
 { label: "Load demo conversation", hint: "Demo provider", run: seedDemo },
 { label: "Command Center", hint: "View", run: () => setView("command") },
 { label: "Agents & Orchestrator", hint: "View", run: () => setView("agents") },
 { label: "Approvals inbox", hint: "View", run: () => setView("approvals") },
 { label: "Automations & nudges", hint: "View", run: () => setView("automations") },
 { label: "Harness — runs, policy, budgets", hint: "View", run: () => setView("harness") },
 { label: "Vault & Connections", hint: "View", run: () => setView("vault") },
 { label: "Insights", hint: "View", run: () => setView("insights") },
 { label: "Memory", hint: "View", run: () => setView("memory") },
 { label: "Workspace", hint: "View", run: () => setView("workspace") },
 { label: "Browser", hint: "View", run: () => setView("browser") },
 { label: "HUD / Ambient mode", hint: "View", run: () => setHudOpen(true) },
 { label: "Open Plugins", hint: "View", run: () => setView("plugins") },
 { label: "Studios", hint: "View", run: () => setView("studios") },
 { label: "Open Schedules", hint: "View", run: () => setView("schedules") },
 { label: "Open Settings / Providers", hint: "View", run: () => setView("settings") },
 { label: "Image Prompt Studio", hint: "Plugin", run: () => setView("image") },
 { label: "Voice Studio", hint: "Plugin", run: () => setView("voice") },
 { label: "Music Studio", hint: "Plugin", run: () => setView("music") },
 { label: "Prompt Library", hint: "Plugin", run: () => setView("library") },
 { label: "Web Summarizer", hint: "Plugin", run: () => setView("summarizer") },
 { label: "Translator", hint: "Plugin", run: () => setView("translator") },
 { label: "Inspector: Memory", hint: "Tab", run: () => { setInspectorOpen(true); setTab("memory"); } },
 { label: "Inspector: Usage", hint: "Tab", run: () => { setInspectorOpen(true); setTab("usage"); } },
 { label: "Inspector: Browser", hint: "Tab", run: () => { setInspectorOpen(true); setTab("browser"); } },
 { label: "Keyboard shortcuts", hint: "Help", run: () => setShortcutsOpen(true) },
 ...state.threads.map((t) => ({ label: `Thread: ${t.title}`, hint: STATUS_META[t.status].label, run: () => { setState((s) => ({ ...s, activeId: t.id })); setView("chat"); } })),
 ].filter((i) => i.label.toLowerCase().includes(paletteQ.toLowerCase()));

 if (!loaded) return <div className="flex min-h-screen items-center justify-center bg-[var(--bb-bg)] text-[var(--bb-text-2)]"><Loader2 className="mr-2 animate-spin" /> Loading BlackBox…</div>;
 if (!session) return <AuthScreen onSession={(sess) => { saveSession(sess); setSession(sess); }} />;
 const ACCENTS: Record<string, string> = { violet: "#7c6cf0", blue: "#4f8ff7", cyan: "#22b8d4", rose: "#f06c9a" };

 return (
 <div className={`bb-app flex h-screen flex-col overflow-hidden ${state.appearance.density === "compact" ? "bb-density-compact" : ""}`} style={{ ["--bb-accent" as any]: ACCENTS[state.appearance.accent] || ACCENTS.violet }}>
 {/* ===== v2 top bar ===== */}
 <header className="surface-1 flex h-14 shrink-0 items-center gap-3 px-4">
 <button onClick={() => setSidebarCollapsed((v) => !v)} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} className="surface-3 sq-sm flex h-9 w-9 items-center justify-center text-[var(--bb-text-2)] hover:text-white"><PanelRight size={16} /></button>
 <Link href="/" className="flex items-center gap-2 text-[var(--bb-text-3)] hover:text-white" title="Back to site"><ArrowLeft size={16} /></Link>
 <div className="flex items-center gap-2.5">
 <div className="bb-accent-bg sq-sm flex h-8 w-8 items-center justify-center text-sm font-black">B</div>
 <span className="text-[15px] font-bold">BlackBox</span>
 <span className="surface-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--bb-accent)" }}>v5</span>
 </div>
 <span className="surface-2 ml-2 hidden items-center gap-2 rounded-full py-1.5 pl-3 pr-3.5 text-xs font-semibold md:flex">
 <span className="h-2 w-2 rounded-full" style={{ background: presence.dot }} />{presence.label}
 </span>
 <button onClick={() => setPaletteOpen(true)} className="surface-2 mx-auto hidden w-full max-w-md items-center gap-2 rounded-full px-4 py-2 text-[13px] text-[var(--bb-text-3)] hover:text-[var(--bb-text-2)] md:flex">
 <Search size={14} /> Search threads, pages, actions… <span className="surface-3 ml-auto flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px]"><Command size={10} />K</span>
 </button>
 <div className="ml-auto flex items-center gap-2 md:ml-0">
 <Btn onClick={() => setHudOpen(true)} title="Ambient HUD mode"><Monitor size={15} /> <span className="hidden lg:inline">HUD</span></Btn>
 <Btn onClick={() => setView("approvals")} title="Approvals inbox"><Inbox size={15} />{pendingApprovals > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-black">{pendingApprovals}</span>}</Btn>
 <Btn onClick={() => setShortcutsOpen(true)} title="Keyboard shortcuts"><Keyboard size={15} /></Btn>
 <Btn onClick={() => setInspectorOpen((v) => !v)} title="Toggle inspector" cls={inspectorOpen ? "surface-4" : ""}><PanelRight size={15} /></Btn>
 </div>
 </header>

 <div className="flex min-h-0 flex-1">
 {/* ===== v2 animated sidebar ===== */}
 <motion.aside animate={{ width: sidebarCollapsed ? 76 : 264 }} transition={SPRING} className="surface-1 flex shrink-0 flex-col overflow-hidden">
 <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3">
 {([
 { group: "Command", items: [
 { id: "command" as View, label: "Command Center", icon: <LayoutDashboard size={17} /> },
 ]},
 { group: "Work", items: [
 { id: "chat" as View, label: "Threads", icon: <Sparkles size={17} />, badge: state.threads.length || undefined },
 { id: "agents" as View, label: "Agents", icon: <Bot size={17} /> },
 { id: "approvals" as View, label: "Approvals", icon: <Inbox size={17} />, badge: pendingApprovals || undefined },
 { id: "automations" as View, label: "Automations", icon: <CalendarClock size={17} />, badge: state.tasks.filter((t) => t.enabled).length || undefined },
 ]},
 { group: "Create", items: [
 { id: "studios" as View, label: "Studios", icon: <ImageIcon size={17} /> },
 { id: "plugins" as View, label: "Plugins", icon: <Puzzle size={17} /> },
 ]},
 { group: "Inspect", items: [
 { id: "harness" as View, label: "Harness", icon: <Gauge size={17} />, badge: runningRuns || undefined },
 { id: "memory" as View, label: "Memory", icon: <Brain size={17} />, badge: state.memories.length || undefined },
 { id: "insights" as View, label: "Insights", icon: <BarChart3 size={17} /> },
 ]},
 ]).map((g) => (
 <div key={g.group} className="mb-3">
 {!sidebarCollapsed && (
 <button onClick={() => setOpenClusters((o) => ({ ...o, [g.group]: !clusterOpen(g.group) }))} aria-expanded={clusterOpen(g.group)} className="flex w-full items-center gap-1 px-2 pb-1.5 text-left">
 <span className="bb-meta flex-1">{g.group}</span>
 <ChevronDown size={12} className="transition-transform duration-300" style={{ transform: clusterOpen(g.group) ? "rotate(0deg)" : "rotate(-90deg)", color: "var(--bb-text-3)" }} />
 </button>
 )}
 <motion.div initial={false} animate={{ height: sidebarCollapsed || clusterOpen(g.group) ? "auto" : 0, opacity: sidebarCollapsed || clusterOpen(g.group) ? 1 : 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
 <div className="space-y-1">
 {g.items.map((m) => {
 const on = view === m.id || (m.id === "studios" && ["image", "voice", "music", "summarizer", "translator"].includes(view));
 return (
 <button key={m.id} title={m.label} onClick={() => setView(m.id)} className="relative flex h-9 w-full items-center gap-3 rounded-full px-3 text-[13px] font-medium" style={{ color: on ? "var(--bb-text)" : "var(--bb-text-2)" }}>
 {on && <motion.span layoutId="bb-nav-pill" transition={SPRING} className="surface-3 absolute inset-0 rounded-full" />}
 <span className="relative z-10 shrink-0" style={on ? { color: "var(--bb-accent)" } : undefined}>{m.icon}</span>
 {!sidebarCollapsed && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 flex-1 truncate text-left">{m.label}</motion.span>}
 {!sidebarCollapsed && (m as any).badge ? <span className="surface-4 relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold">{(m as any).badge}</span> : null}
 </button>
 );
 })}
 </div>
 </motion.div>
 </div>
 ))}

 {!sidebarCollapsed && (
 <>
 <div className="mb-2 flex items-center justify-between px-2">
 <span className="bb-meta">Threads</span>
 <button onClick={() => newThread()} title="New thread (Ctrl+N)" className="surface-3 flex h-6 w-6 items-center justify-center rounded-full"><Plus size={13} /></button>
 </div>
 <div className="relative mb-2">
 <Search size={13} className="absolute left-3 top-3 text-[var(--bb-text-3)]" />
 <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter threads…" className="surface-2 w-full rounded-full py-2 pl-9 pr-3 text-[13px] outline-none placeholder:text-[var(--bb-text-3)]" />
 </div>
 <div className="space-y-1 pb-2">
 {filteredThreads.length === 0 && <div className="surface-2 sq-md p-3.5 text-xs leading-relaxed text-[var(--bb-text-2)]">No threads yet. Start one — each keeps its own model, mode and checkpoints, and several stream at once.</div>}
 {filteredThreads.slice(0, 14).map((t) => (
 <div key={t.id} onClick={() => { setState((s) => ({ ...s, activeId: t.id })); setView("chat"); }} className={`group cursor-pointer rounded-[20px] px-3 py-2.5 ${t.id === state.activeId && view === "chat" ? "surface-3" : "hover:surface-2"}`}>
 <div className="flex items-center gap-2">
 <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_META[t.status].cls}`} />
 <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{t.title}</span>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <button onClick={(e) => e.stopPropagation()} className="surface-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--bb-text-2)]" title="Thread actions" aria-label={`Actions for thread ${t.title}`}><MoreHorizontal size={13} /></button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end" className="sq-md surface-3 w-48 p-1.5 shadow-[var(--shadow-lift)]" onClick={(e) => e.stopPropagation()}>
 <DropdownMenuLabel className="px-2 py-1 text-[11px] uppercase tracking-wider text-[var(--bb-text-3)]">Thread actions</DropdownMenuLabel>
 <DropdownMenuItem className="sq-sm cursor-pointer px-2 py-1.5 text-[13px]" onSelect={() => { setState((s) => ({ ...s, activeId: t.id })); setView("chat"); }}>Open thread</DropdownMenuItem>
 <DropdownMenuItem className="sq-sm cursor-pointer px-2 py-1.5 text-[13px]" onSelect={() => { const id = newThread({ title: `${t.title} (copy)`, agentId: t.agentId, provider: t.provider, model: t.model, mode: t.mode }); patchThread(id, (x) => ({ ...x, messages: t.messages })); showToast("Thread duplicated"); }}>Duplicate thread</DropdownMenuItem>
 <DropdownMenuItem className="sq-sm cursor-pointer px-2 py-1.5 text-[13px]" onSelect={() => { patchThread(t.id, (x) => ({ ...x, proposals: [] })); showToast("Proposals cleared"); }}>Clear proposals</DropdownMenuItem>
 <DropdownMenuSeparator />
 <DropdownMenuItem className="sq-sm cursor-pointer px-2 py-1.5 text-[13px] text-red-300" onSelect={() => deleteThread(t.id)}>Delete thread</DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 <div className="mt-1 flex flex-wrap items-center gap-x-1.5 pl-4 text-[11px] text-[var(--bb-text-3)]">
 <span>{t.model}</span><span className="capitalize">· {t.mode}</span><span>· {STATUS_META[t.status].label}</span>
 {t.proposals.some((pr) => pr.status === "pending") && <span className="rounded-full bg-amber-400/15 px-1.5 text-amber-300">{t.proposals.filter((pr) => pr.status === "pending").length} approval</span>}
 </div>
 </div>
 ))}
 </div>
 <div className="surface-2 sq-md p-3.5">
 <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--bb-text-3)]"><span>Onboarding</span><span>{onboarding.filter((o) => o.done).length}/{onboarding.length}</span></div>
 <div className="space-y-1.5">
 {onboarding.map((o) => (
 <div key={o.label} className="flex items-start gap-2 text-xs">
 <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${o.done ? "bg-emerald-500 text-white" : "surface-4 text-transparent"}`}><Check size={10} /></span>
 <span className={o.done ? "text-[var(--bb-text-3)] line-through" : ""}>{o.label}</span>
 </div>
 ))}
 </div>
 {!state.threads.length && <button onClick={seedDemo} className="surface-3 sq-sm mt-3 w-full px-3 py-2 text-xs font-bold">Load demo conversation</button>}
 </div>
 </>
 )}
 </div>
 {/* bottom cluster */}
 <div className="space-y-1 px-3 pb-1">
 {([
 { id: "vault" as View, label: "Vault", icon: <KeyRound size={17} /> },
 { id: "library" as View, label: "Prompt Library", icon: <Library size={17} /> },
 { id: "settings" as View, label: "Settings", icon: <Settings size={17} /> },
 ]).map((m) => {
 const on = view === m.id;
 return (
 <button key={m.id} title={m.label} onClick={() => setView(m.id)} className="relative flex h-9 w-full items-center gap-3 rounded-full px-3 text-[13px] font-medium" style={{ color: on ? "var(--bb-text)" : "var(--bb-text-2)" }}>
 {on && <motion.span layoutId="bb-nav-pill-bottom" transition={SPRING} className="surface-3 absolute inset-0 rounded-full" />}
 <span className="relative z-10 shrink-0" style={on ? { color: "var(--bb-accent)" } : undefined}>{m.icon}</span>
 {!sidebarCollapsed && <span className="relative z-10 flex-1 truncate text-left">{m.label}</span>}
 </button>
 );
 })}
 </div>
 {/* profile / sign out */}
 <div className="p-3">
 <div className="surface-2 sq-md flex items-center gap-2.5 p-2.5">
 <div className="bb-accent-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black">{initials(session.name)}</div>
 {!sidebarCollapsed && <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold leading-tight">{session.name}{session.demo ? " (Demo)" : ""}</div><div className="truncate text-[11px] text-[var(--bb-text-3)]">{session.email}</div></div>}
 <button onClick={() => { saveSession(null); setSession(null); }} title="Sign out" className="surface-3 sq-sm flex h-8 w-8 shrink-0 items-center justify-center text-[var(--bb-text-2)] hover:text-red-300"><LogOut size={14} /></button>
 </div>
 </div>
 </motion.aside>

 {/* ===== Center ===== */}
 <main className="flex min-w-0 flex-1 flex-col bg-[var(--bb-bg)]">
 {view === "chat" && (
 !active ? (
 <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
 <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--bb-accent)] shadow-[0_0_50px_rgba(124,58,237,0.35)]"><Terminal className="text-white" size={30} /></div>
 <h1 className="text-2xl font-bold text-white">All your AI models. One control plane.</h1>
 <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--bb-text-2)]">T3-grade parallel threads and approvals, Nod-grade memory, schedules and an agent workspace — for chat, image, voice and music models, local-first. No account, no server: everything on this page lives in your browser.</p>
 <div className="mt-6 flex flex-wrap justify-center gap-2">
 <button onClick={() => newThread()} className="bb-accent-bg sq-md px-4 py-2.5 text-sm font-bold">Start a thread</button>
 <button onClick={seedDemo} className="rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-[var(--bb-surface-4)]">Load demo conversation</button>
 <button onClick={() => setView("settings")} className="rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-[var(--bb-surface-4)]">Connect a real model</button>
 </div>
 <div className="mt-8 grid max-w-2xl grid-cols-1 gap-2 text-left sm:grid-cols-3">
 {[["Parallel threads", "Each with its own model + permissions, streaming at once."], ["Approvals, not vibes", "Memory, notes and schedules only happen with your OK."], ["Inspectable memory", "Everything the agent knows is visible, editable, deletable."]].map(([t, d]) => (
 <div key={t} className="rounded-xl bg-[var(--bb-surface-2)] p-3"><div className="text-[13px] font-semibold text-[var(--bb-text)]">{t}</div><div className="mt-1 text-xs leading-relaxed text-[var(--bb-text-3)]">{d}</div></div>
 ))}
 </div>
 </div>
 ) : (
 <>
 {/* thread header */}
 <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 py-2">
 <input value={active.title} onChange={(e) => patchThread(active.id, (t) => ({ ...t, title: e.target.value }))} className="min-w-[140px] flex-1 bg-transparent text-sm font-semibold text-[var(--bb-text)] outline-none" />
 <span className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] text-[var(--bb-text-2)]`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[active.status].cls}`} />{STATUS_META[active.status].label}</span>
 <span className="flex items-center gap-1.5" title="Provider status">
 <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: active.provider === "demo" ? "#a79bfa" : statusDot(providerSettingsFor(state as any, active.provider as string).status) }} />
 <Dropdown ariaLabel="Provider and model" className="w-[220px]" value={`${active.provider}::${active.model}`} onChange={(v) => { const idx = v.indexOf("::"); const pr = v.slice(0, idx) as ProviderId; const m = v.slice(idx + 2); patchThread(active.id, (t) => ({ ...t, provider: pr, model: m })); }}
 options={PROVIDER_DEFS.flatMap((d) => modelsFor(state, d.id as ProviderId).map((m) => ({ value: `${d.id}::${m}`, label: m, group: `${d.id === "demo" ? "Demo (offline)" : d.name} — ${d.id === "demo" ? "always available" : providerSettingsFor(state as any, d.id).status}`, dot: statusDot(providerSettingsFor(state as any, d.id).status) })))} />
 </span>
 <Dropdown ariaLabel="Agent for this thread" className="w-[170px]" value={active.agentId || ""} onChange={(v) => { const a = state.agents.find((x) => x.id === v); if (a) patchThread(active.id, (t) => ({ ...t, agentId: a.id, provider: a.provider, model: a.model, mode: a.mode, effort: a.effort || t.effort })); else patchThread(active.id, (t) => ({ ...t, agentId: undefined })); }}
 options={[{ value: "", label: "Agent: none" }, ...state.agents.map((a) => ({ value: a.id, label: `${a.emoji} ${a.name}${a.paused ? " (paused)" : ""}` }))]} />
 <Btn onClick={() => { if (typeof window !== "undefined" && "speechSynthesis" in window) { const last = [...active.messages].reverse().find((m) => m.role === "assistant" && m.content); if (last) { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(last.content.replace(/[#*`>]/g, "").slice(0, 600))); showToast("Reading last reply aloud"); } } }} title="Read last reply aloud (Voice Studio)"><Volume2 size={14} /> Speak</Btn>
 </div>
 {/* messages */}
 <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
 <div className="mx-auto max-w-3xl space-y-5">
 {active.messages.length === 0 && <div className="rounded-xl p-6 text-center text-sm text-[var(--bb-text-3)]">Empty thread. Ask anything — or try <button className="text-[var(--bb-accent)] underline" onClick={() => setInput("remember that I prefer local models and full privacy")}>“remember that…”</button> to see an approval card, or <button className="text-[var(--bb-accent)] underline" onClick={() => setInput("Remind me every morning to review my agent tasks — schedule it")}>ask for a schedule</button>.</div>}
 {active.messages.map((m) => (
 <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
 <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${m.role === "user" ? "bg-[var(--bb-surface-3)] text-[var(--bb-text)]" : "bg-[var(--bb-accent)] text-white"}`}>{m.role === "user" ? "You" : "BB"}</div>
 <div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 ${m.role === "user" ? "rounded-tr-sm bg-[var(--bb-surface-3)]" : "rounded-tl-sm bg-[var(--bb-surface-2)]"}`}>
 {m.kind === "plan" && <div className="mb-2 inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300"><ShieldCheck size={11} /> Plan mode — nothing executed</div>}
 {m.content ? <Markdown text={m.content} /> : <div className="flex items-center gap-2 py-1 text-sm text-[var(--bb-text-3)]"><Loader2 size={14} className="animate-spin" /> Thinking…</div>}
 <div className="mt-2 flex items-center gap-2 text-[11px] text-[var(--bb-text-3)]">
 <span>{fmtTime(m.createdAt)}</span>{m.model && <span>· {m.model}</span>}{typeof m.tokens === "number" && m.tokens > 0 && <span>· {m.tokens} tok</span>}
 {m.role === "assistant" && m.content && <>
 <button onClick={() => { navigator.clipboard?.writeText(m.content); showToast("Copied"); }} className="ml-1 hover:text-[var(--bb-text-2)]" title="Copy"><Copy size={12} /></button>
 <button onClick={() => { const prev = [...active.messages].reverse().find((x) => x.role === "user"); if (prev) { patchThread(active.id, (t) => ({ ...t, messages: t.messages.filter((x) => x.id !== m.id) })); setTimeout(() => send(prev.content, { ...active, messages: active.messages.filter((x) => x.id !== m.id) }), 30); } }} className="hover:text-[var(--bb-text-2)]" title="Regenerate"><RefreshCw size={12} /></button>
 </>}
 </div>
 </div>
 </div>
 ))}
 {/* approval cards */}
 {active.proposals.filter((p) => p.status === "pending").map((p) => <ApprovalCard key={p.id} p={p} onDecide={(d, edited) => decideProposal(active, p, d, edited)} />)}
 {active.proposals.filter((p) => p.status !== "pending").slice(-3).map((p) => (
 <div key={p.id} className="ml-11 flex items-center gap-2 text-xs text-[var(--bb-text-3)]"><span className={p.status === "denied" ? "text-red-400" : "text-emerald-400"}>{p.status === "denied" ? <X size={13} /> : <Check size={13} />}</span>{p.title} — {p.status}</div>
 ))}
 </div>
 </div>
 {/* composer */}
 <div className="shrink-0 bg-[#0a0d13] px-4 py-3">
 <div className="mx-auto max-w-3xl">
 {contextChips.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{contextChips.map((c) => <span key={c} className="flex items-center gap-1 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200">{c}<button onClick={() => setContextChips(contextChips.filter((x) => x !== c))}><X size={11} /></button></span>)}</div>}
 {contextOpen && <ContextPanel preview={buildContext(active, state.memories, state.contextOpts, state.agents.find((a) => a.id === active.agentId) || null)} opts={state.contextOpts} setOpts={(o: any) => setState((st) => ({ ...st, contextOpts: o }))} />}
 <div className="rounded-2xl bg-[var(--bb-surface-2)]">
 <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3}
 onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
 placeholder="Message this thread… (Enter to send · try “remember that …” or “schedule a daily brief”)"
 className="w-full resize-none bg-transparent px-3.5 pt-3 text-[15px] outline-none placeholder:text-[var(--bb-text-3)]" />
 <div className="flex flex-wrap items-center gap-1.5 px-2.5 pb-2.5">
 <SegPills id="perm-mode" options={[{ id: "plan", label: "Plan" }, { id: "ask", label: "Ask" }, { id: "auto", label: "Auto" }]} value={active.mode} onChange={(v) => patchThread(active.id, (t) => ({ ...t, mode: v as PermissionMode }))} />
 <Dropdown ariaLabel="Reasoning effort" className="w-[118px]" value={active.effort} onChange={(v) => patchThread(active.id, (t) => ({ ...t, effort: v as Thread["effort"] }))} options={[{ value: "low", label: "Effort: Low" }, { value: "medium", label: "Effort: Med" }, { value: "high", label: "Effort: High" }]} />
 <button onClick={() => { const items = [...state.notes.map((n) => `Note: ${n.title}`), ...state.memories.map((m) => `Memory: ${m.text.slice(0, 30)}`)]; const nxt = items.find((i) => !contextChips.includes(i)); if (nxt) setContextChips([...contextChips, nxt]); else showToast("No more notes/memory to attach — create some first"); }} className="rounded-lg px-2 py-1.5 text-[11px] text-[var(--bb-text-2)] hover:bg-[var(--bb-surface-3)]" title="Attach a workspace note or memory as context">+ Context</button>
 <button onClick={() => setView("library")} className="rounded-lg px-2 py-1.5 text-[11px] text-[var(--bb-text-2)] hover:bg-[var(--bb-surface-3)]">Prompts</button>
 <button onClick={() => setContextOpen((v) => !v)} className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold ${contextOpen ? "surface-4" : "surface-3"}`} title="Preview exactly what context the next run sends (harness)">Context preview</button>
 <VoiceDictate onText={(txt) => setInput((v) => (v ? v + " " : "") + txt)} />
 <div className="ml-auto flex items-center gap-2">
 <span className="hidden text-[11px] text-[var(--bb-text-3)] sm:block">{estimateTokens(input)} tok</span>
 {active.status === "working" ? (
 <button onClick={() => stop(active.id)} className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-red-500"><Square size={13} /> Stop</button>
 ) : (
 <button onClick={() => send()} disabled={!input.trim()} className="bb-accent-bg flex items-center gap-1.5 sq-sm px-3.5 py-2 text-[13px] font-semibold disabled:opacity-40"><Send size={13} /> Send</button>
 )}
 </div>
 </div>
 </div>
 <div className="mt-1.5 text-center text-[11px] text-[var(--bb-text-3)]">{PROVIDER_LABEL[active.provider]} · {active.model} · {active.mode === "plan" ? "Plan mode: replies only, zero side-effects" : active.mode === "ask" ? "Ask mode: side-effects need your approval" : "Auto mode: side-effects execute and are logged"} · stored only in this browser</div>
 </div>
 </div>
 </>
 )
 )}

 {view === "command" && (
 <div className="min-h-0 flex-1 overflow-y-auto">
 <CommandCenter user={session} presence={presence} orbState={orbState}
 brief={brief}
 quick={[
 { icon: "💬", label: "New thread", hint: "Ctrl+N", run: () => newThread() },
 { icon: "🤖", label: "Brief the team", hint: "Orchestrator", run: () => setView("agents") },
 { icon: "🛡", label: "Approvals", hint: `${pendingApprovals} waiting`, run: () => setView("approvals") },
 { icon: "⏰", label: "Automations", hint: `${state.tasks.filter((t) => t.enabled).length} active`, run: () => setView("automations") },
 { icon: "🧠", label: "Memory", hint: `${state.memories.length} saved`, run: () => setView("memory") },
 { icon: "🖥", label: "HUD mode", hint: "Ambient", run: () => setHudOpen(true) },
 ]}
 nudges={<div className="mx-auto max-w-5xl px-6 pb-6"><NudgesPanel nudges={nudges} onAccept={acceptNudge} onDismiss={(n: any) => setState((st) => ({ ...st, dismissedNudges: [...st.dismissedNudges, n.id] }))} /></div>}
 act={{ listen: toggleListen, listening, toggleSpeak: () => { setSpeakReplies((v) => !v); showToast(`Spoken replies ${!speakReplies ? "on" : "off"}`); }, speak: speakReplies }} />
 </div>
 )}
 {view === "agents" && <div className="min-h-0 flex-1 overflow-y-auto"><AgentsView state={state} setState={setState} orchestrate={orchestrate} goThread={briefAgent} showToast={showToast} onInspect={(a: AgentProfile) => { setHarnessAgentId(a.id); setView("harness"); }} /></div>}
 {view === "approvals" && <div className="min-h-0 flex-1 overflow-y-auto"><ApprovalsView state={state} decide={decideProposal} /></div>}
 {view === "automations" && (
 <div className="flex min-h-0 flex-1 flex-col">
 <div className="mx-auto w-full max-w-3xl shrink-0 px-5 pt-5"><NudgesPanel nudges={nudges} onAccept={acceptNudge} onDismiss={(n: any) => setState((st) => ({ ...st, dismissedNudges: [...st.dismissedNudges, n.id] }))} /></div>
 <SchedulesView state={state} setState={setState} runTask={runTask} newThread={newThread} showToast={showToast} />
 </div>
 )}
 {view === "harness" && <div className="min-h-0 flex-1 overflow-y-auto"><HarnessView state={state} setState={setState} cancelRun={cancelRun} retryRun={retryRun} replayRun={replayRun} showToast={showToast} focusAgentId={harnessAgentId} onFocusAgent={setHarnessAgentId} goThread={briefAgent} /></div>}
 {view === "vault" && <div className="min-h-0 flex-1 overflow-y-auto"><VaultView state={state} setState={setState} showToast={showToast} /></div>}
 {view === "insights" && <div className="min-h-0 flex-1 overflow-y-auto"><InsightsView state={state} usage={usage} /></div>}
 {view === "memory" && <ViewShell title="Memory" sub="Everything BlackBox knows about you — visible, editable, deletable. Learned only from your messages and your approvals, never silently from pages."><div className="sq surface-2 p-5"><MemoryTab state={state} setState={setState} showToast={showToast} /></div></ViewShell>}
 {view === "workspace" && <ViewShell title="Workspace" sub="The agent's own files: notes, summaries, prompts and blueprints it created — all inspectable, all yours."><div className="sq surface-2 p-5"><WorkspaceTab state={state} setState={setState} showToast={showToast} /></div></ViewShell>}
 {view === "browser" && (
 <ViewShell title="Browser" sub="A shared preview you and your agents look at together. Sites that block embedding (X-Frame-Options) need the new-tab button — disclosed, never hidden.">
 <div className="sq surface-2 p-4">
 <div className="mb-3 flex gap-2">
 <input value={browserUrl} onChange={(e) => setBrowserUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`); }} className="surface-3 sq-full min-w-0 flex-1 rounded-full px-4 py-2 text-sm outline-none" placeholder="https://…" />
 <button onClick={() => setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`)} className="bb-accent-bg sq-md px-4 text-sm font-bold">Go</button>
 <a href={browserSrc} target="_blank" rel="noreferrer" className="surface-3 sq-md flex items-center px-3.5 text-sm" title="Open in new tab"><ExternalLink size={15} /></a>
 </div>
 <div className="sq overflow-hidden"><iframe title="BlackBox browser" src={browserSrc} className="h-[560px] w-full bg-white" sandbox="allow-scripts allow-same-origin allow-popups" /></div>
 <div className="mt-3 flex flex-wrap gap-2">{[["Example", "https://example.com"], ["Wikipedia — AI", "https://en.wikipedia.org/wiki/Artificial_intelligence"], ["Hacker News", "https://news.ycombinator.com"]].map(([l, u]) => <button key={u} onClick={() => { setBrowserUrl(u); setBrowserSrc(u); }} className="surface-3 rounded-full px-3.5 py-1.5 text-xs font-medium">{l}</button>)}</div>
 </div>
 </ViewShell>
 )}
 {view === "settings" && settingsTab !== "providers" && (
 <ViewShell title="Settings" sub="Profile, appearance, policy and your data — providers live in their own tab (and in Vault).">
 <div className="mb-5"><SegPills id="settings-tabs" options={[{ id: "profile", label: "Profile" }, { id: "appearance", label: "Appearance" }, { id: "providers", label: "Providers" }, { id: "policy", label: "Policy" }, { id: "data", label: "Data" }]} value={settingsTab} onChange={setSettingsTab} /></div>
 {settingsTab === "profile" && (
 <div className="sq surface-2 space-y-3 p-5">
 <div className="flex items-center gap-3"><div className="bb-accent-bg flex h-12 w-12 items-center justify-center rounded-full text-sm font-black">{initials(session.name)}</div>
 <div><div className="text-[15px] font-semibold">{session.name}{session.demo ? " (Demo account)" : ""}</div><div className="text-xs text-[var(--bb-text-2)]">{session.email} · signed in {fmtDate(session.signedInAt)}</div></div></div>
 <p className="text-[13px] leading-relaxed text-[var(--bb-text-2)]">This account exists only on this device (local-first sign-in, SHA-256 + salt — see the sign-in screen). Your name drives the sidebar and the Command Center greeting.</p>
 <button onClick={() => { saveSession(null); setSession(null); }} className="surface-3 sq-sm flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-300"><LogOut size={13} /> Sign out</button>
 </div>
 )}
 {settingsTab === "appearance" && (
 <div className="sq surface-2 space-y-5 p-5">
 <div><div className="bb-meta mb-2">Density</div><SegPills id="density" options={[{ id: "comfortable", label: "Comfortable" }, { id: "compact", label: "Compact" }]} value={state.appearance.density} onChange={(v) => setState((st) => ({ ...st, appearance: { ...st.appearance, density: v as any } }))} /></div>
 <div><div className="bb-meta mb-2">Accent — one flat brand colour, token-driven (DESIGN.md)</div>
 <div className="flex gap-2">{Object.entries(ACCENTS).map(([name, hex]) => (
 <button key={name} onClick={() => setState((st) => ({ ...st, appearance: { ...st.appearance, accent: name } }))} className="flex items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-xs font-semibold capitalize" style={{ background: state.appearance.accent === name ? "var(--bb-surface-4)" : "var(--bb-surface-3)" }}>
 <span className="h-4 w-4 rounded-full" style={{ background: hex }} />{name}</button>))}
 </div></div>
 <p className="text-xs text-[var(--bb-text-3)]">When Adam&apos;s UI/UX guide lands, the whole app re-skins by changing the tokens in DESIGN.md / globals.css — no component rewrite.</p>
 </div>
 )}
 {settingsTab === "policy" && <PolicyEditor policy={state.policy} setPolicy={(a: any, v: any) => setState((st) => ({ ...st, policy: { ...st.policy, [a]: v } }))} />}
 {settingsTab === "data" && (
 <div className="sq surface-2 space-y-3 p-5">
 <div className="text-sm font-semibold">Your data — export, import, erase</div>
 <p className="text-[13px] text-[var(--bb-text-2)]">Everything (threads, runs, memory, notes, schedules, policy, settings) is one JSON document in this browser. Keys are included in exports — treat the file like a password.</p>
 <div className="flex flex-wrap gap-2">
 <button onClick={() => { const blob = new Blob([localStorage.getItem(LS_KEY) || "{}"], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "blackbox-data.json"; a.click(); showToast("Exported blackbox-data.json"); }} className="bb-accent-bg sq-sm px-3.5 py-2 text-xs font-bold">Export all data (JSON)</button>
 <label className="surface-3 sq-sm cursor-pointer px-3.5 py-2 text-xs font-semibold">Import JSON<input type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; f.text().then((txt) => { try { const parsed = JSON.parse(txt); setState({ ...EMPTY, ...parsed }); showToast("Imported — data restored"); } catch { showToast("That file isn't valid BlackBox JSON"); } }); }} /></label>
 <button onClick={() => { if (confirm("Erase ALL BlackBox data in this browser (threads, memory, notes, tasks, keys, runs)?")) { localStorage.removeItem(LS_KEY); location.reload(); } }} className="sq-sm bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-300">Erase everything</button>
 </div>
 </div>
 )}
 </ViewShell>
 )}
 {view === "plugins" && <PluginsView state={state} setState={setState} setView={setView} showToast={showToast} log={log} active={active} />}
 {view === "schedules" && <SchedulesView state={state} setState={setState} runTask={runTask} newThread={newThread} showToast={showToast} />}
 {view === "settings" && settingsTab === "providers" && (
 <div className="flex min-h-0 flex-1 flex-col">
 <div className="mx-auto w-full max-w-3xl shrink-0 px-5 pt-5"><SegPills id="settings-tabs" options={[{ id: "profile", label: "Profile" }, { id: "appearance", label: "Appearance" }, { id: "providers", label: "Providers" }, { id: "policy", label: "Policy" }, { id: "data", label: "Data" }]} value={settingsTab} onChange={setSettingsTab} /></div>
 <SettingsView state={state} setState={setState} showToast={showToast} />
 </div>
 )}
 {view === "studios" && (
 <div className="flex min-h-0 flex-1 flex-col">
 <div className="mx-auto w-full max-w-3xl shrink-0 px-5 pt-5">
 <h2 className="text-xl font-bold text-white">Studios</h2>
 <p className="mb-3 mt-1 text-sm text-[var(--bb-text-2)]">One home for every studio — switch without leaving Create.</p>
 <SegPills id="studio-switcher" options={[{ id: "image", label: "Image" }, { id: "voice", label: "Voice" }, { id: "music", label: "Music" }, { id: "summarizer", label: "Summarizer" }, { id: "translator", label: "Translator" }]} value={studioTab} onChange={(v) => setStudioTab(v as typeof studioTab)} />
 </div>
 {studioTab === "image" && <ImageStudio state={state} showToast={showToast} setState={setState} />}
 {studioTab === "voice" && <VoiceStudio messages={active?.messages || []} onUseText={(t: string) => { setView("chat"); setInput(t); }} />}
 {studioTab === "music" && <MusicStudio setState={setState} showToast={showToast} />}
 {studioTab === "summarizer" && <SummarizerView setState={setState} showToast={showToast} />}
 {studioTab === "translator" && <TranslatorView sendToThread={(t: string) => { setView("chat"); setInput(t); if (!active) newThread(); }} />}
 </div>
 )}
 {view === "image" && <ImageStudio state={state} showToast={showToast} setState={setState} />}
 {view === "music" && <MusicStudio setState={setState} showToast={showToast} />}
 {view === "voice" && <VoiceStudio messages={active?.messages || []} onUseText={(t: string) => { setView("chat"); setInput(t); }} />}
 {view === "library" && <LibraryView onPick={(p: string) => { setView("chat"); setInput(p); if (!active) newThread(); }} />}
 {view === "summarizer" && <SummarizerView setState={setState} showToast={showToast} />}
 {view === "translator" && <TranslatorView sendToThread={(t: string) => { setView("chat"); setInput(t); if (!active) newThread(); }} />}
 </main>

 {/* ===== Right inspector ===== */}
 {inspectorOpen && view === "chat" && (
 <aside className="hidden w-[330px] shrink-0 flex-col bg-[#090c11] lg:flex">
 <div className="flex shrink-0 flex-wrap gap-1 p-2">
 {([
 { id: "activity" as InspectorTab, label: "Activity", icon: <Activity size={13} /> },
 { id: "changes" as InspectorTab, label: "Changes", icon: <FileText size={13} /> },
 { id: "browser" as InspectorTab, label: "Browser", icon: <Globe size={13} /> },
 { id: "workspace" as InspectorTab, label: "Workspace", icon: <BookOpen size={13} /> },
 { id: "memory" as InspectorTab, label: "Memory", icon: <Brain size={13} /> },
 { id: "usage" as InspectorTab, label: "Usage", icon: <BarChart3 size={13} /> },
 ]).map((t) => (
 <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium ${tab === t.id ? "bg-[var(--bb-surface-3)] text-[var(--bb-text)]" : "text-[var(--bb-text-2)] hover:bg-[var(--bb-surface-4)]"}`}>{t.icon}{t.label}</button>
 ))}
 </div>
 <div className="min-h-0 flex-1 overflow-y-auto p-3">
 {tab === "activity" && (
 <div className="space-y-2">
 <SectionTitle>Per-turn timeline — this thread first</SectionTitle>
 {state.activity.length === 0 && <Empty text="No activity yet. Send a message and every turn, action and provider call lands here." />}
 {[...state.activity.filter((a) => !active || a.threadId === active.id), ...state.activity.filter((a) => active && a.threadId !== active.id)].slice(0, 60).map((a) => (
 <div key={a.id} className="flex gap-2.5 text-xs">
 <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.kind === "action" ? "bg-amber-400" : a.kind === "schedule" ? "bg-cyan-400" : a.kind === "provider" ? "bg-red-400" : "bg-[var(--bb-accent)]"}`} />
 <div className="min-w-0"><div className="text-[var(--bb-text)]">{a.label}</div>{a.detail && <div className="truncate text-[var(--bb-text-3)]">{a.detail}</div>}<div className="text-[10px] text-[var(--bb-text-3)]">{fmtDate(a.at)}</div></div>
 </div>
 ))}
 </div>
 )}
 {tab === "changes" && (
 <div className="space-y-3">
 <SectionTitle>Checkpoints — what each turn changed</SectionTitle>
 {state.changes.length === 0 && <Empty text="No checkpoints yet. Approve an action and its exact changes appear here, diff-style. Delete a checkpoint's items from their tabs to roll back." />}
 {state.changes.map((c) => (
 <div key={c.id} className="rounded-lg bg-[var(--bb-surface-2)] p-2.5">
 <div className="text-xs font-semibold text-[var(--bb-text)]">{c.summary}</div>
 <div className="text-[10px] text-[var(--bb-text-3)]">{fmtDate(c.at)}</div>
 <div className="mt-1.5 space-y-1">{c.added.map((a, i) => <div key={i} className="rounded bg-emerald-500/10 px-2 py-1 font-mono text-[11px] text-emerald-300">+ {a}</div>)}</div>
 </div>
 ))}
 </div>
 )}
 {tab === "browser" && (
 <div>
 <SectionTitle>Shared browser preview</SectionTitle>
 <div className="mb-2 flex gap-1.5">
 <input value={browserUrl} onChange={(e) => setBrowserUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`); }} className="min-w-0 flex-1 rounded-lg bg-[var(--bb-surface-2)] px-2 py-1.5 text-xs outline-none" placeholder="https://…" />
 <button onClick={() => setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`)} className="rounded-lg bg-[var(--bb-surface-3)] px-2.5 text-xs hover:bg-[var(--bb-surface-4)]">Go</button>
 <a href={browserSrc} target="_blank" rel="noreferrer" className="flex items-center rounded-lg bg-[var(--bb-surface-3)] px-2 text-xs hover:bg-[var(--bb-surface-4)]" title="Open in new tab"><ExternalLink size={12} /></a>
 </div>
 <div className="overflow-hidden rounded-lg">
 <iframe title="BlackBox browser preview" src={browserSrc} className="h-[420px] w-full bg-white" sandbox="allow-scripts allow-same-origin allow-popups" />
 </div>
 <p className="mt-2 text-[11px] leading-relaxed text-[var(--bb-text-3)]">Some sites block embedding (X-Frame-Options) — use the open-in-new-tab button for those. Agents propose pages here; you always see exactly what they see.</p>
 <div className="mt-2 flex flex-wrap gap-1.5">{[["Example", "https://example.com"], ["Wikipedia", "https://en.wikipedia.org/wiki/Artificial_intelligence"], ["Hacker News", "https://news.ycombinator.com"]].map(([l, u]) => <button key={u} onClick={() => { setBrowserUrl(u); setBrowserSrc(u); }} className="rounded-full px-2 py-1 text-[11px] hover:bg-[var(--bb-surface-4)]">{l}</button>)}</div>
 </div>
 )}
 {tab === "workspace" && <WorkspaceTab state={state} setState={setState} showToast={showToast} />}
 {tab === "memory" && <MemoryTab state={state} setState={setState} showToast={showToast} />}
 {tab === "usage" && (
 <div>
 <SectionTitle>Usage — tokens, threads, providers</SectionTitle>
 <div className="grid grid-cols-3 gap-2">
 {[["In", usage.inT], ["Out", usage.outT], ["Messages", usage.msgs]].map(([l, v]) => <div key={l as string} className="rounded-lg bg-[var(--bb-surface-2)] p-2.5 text-center"><div className="text-lg font-bold text-white">{v}</div><div className="text-[10px] uppercase tracking-wider text-[var(--bb-text-3)]">{l}</div></div>)}
 </div>
 <div className="mt-4 space-y-2">
 {usage.perThread.length === 0 && <Empty text="No usage yet." />}
 {usage.perThread.map((t, i) => (
 <div key={i}>
 <div className="flex justify-between text-[11px]"><span className="max-w-[180px] truncate text-[var(--bb-text-2)]">{t.title}</span><span className="text-[var(--bb-text-3)]">{t.tok} tok · {t.provider}</span></div>
 <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--bb-surface-3)]"><div className="h-full rounded-full bg-[var(--bb-accent)]" style={{ width: `${usage.total ? Math.max(4, Math.round((t.tok / Math.max(1, usage.perThread.reduce((a, b) => Math.max(a, b.tok), 0))) * 100)) : 0}%` }} /></div>
 </div>
 ))}
 </div>
 <p className="mt-4 text-[11px] leading-relaxed text-[var(--bb-text-3)]">Token counts are estimated locally (words × 1.33) for Demo threads and provider-reported/estimated for live ones. Demo mode costs $0 — always. Local Ollama costs your electricity, nothing else.</p>
 </div>
 )}
 </div>
 </aside>
 )}
 </div>

 {/* ===== Command palette ===== */}
 {paletteOpen && (
 <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-[12vh]" onClick={() => setPaletteOpen(false)}>
 <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-[#0d1117] shadow-2xl" onClick={(e) => e.stopPropagation()}>
 <div className="flex items-center gap-2 px-4 py-3"><Command size={16} className="text-[var(--bb-accent)]" /><input autoFocus value={paletteQ} onChange={(e) => setPaletteQ(e.target.value)} placeholder="Jump to a thread, tab, plugin, action…" className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--bb-text-3)]" /></div>
 <div className="max-h-[50vh] overflow-y-auto p-2">
 {paletteItems.length === 0 && <div className="p-3 text-sm text-[var(--bb-text-3)]">Nothing matches.</div>}
 {paletteItems.slice(0, 14).map((item, i) => (
 <button key={i} onClick={() => { item.run(); setPaletteOpen(false); setPaletteQ(""); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--bb-surface-3)]"><span>{item.label}</span><span className="text-[11px] text-[var(--bb-text-3)]">{item.hint}</span></button>
 ))}
 </div>
 </div>
 </div>
 )}

 {/* ===== Shortcuts ===== */}
 {shortcutsOpen && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShortcutsOpen(false)}>
 <div className="w-full max-w-sm rounded-2xl bg-[#0d1117] p-5" onClick={(e) => e.stopPropagation()}>
 <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-white">Keyboard shortcuts</h3><button onClick={() => setShortcutsOpen(false)}><X size={16} /></button></div>
 {[["Ctrl/⌘ K", "Command palette"], ["Ctrl/⌘ N", "New thread"], ["Enter", "Send message"], ["Shift+Enter", "New line in composer"], ["Esc", "Close dialogs"]].map(([k, d]) => <div key={k} className="flex justify-between py-1.5 text-sm"><span className="rounded bg-[var(--bb-surface-2)] px-2 py-0.5 font-mono text-xs">{k}</span><span className="text-[var(--bb-text-2)]">{d}</span></div>)}
 </div>
 </div>
 )}

 {hudOpen && <HudOverlay user={session} presence={presence} orbState={orbState} state={state} onExit={() => setHudOpen(false)} />}
 {toast && <div className="surface-4 fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-full px-4 py-2 text-sm shadow-xl">{toast}</div>}
 </div>
 );
}

function Empty({ text }: { text: string }) { return <div className="rounded-lg p-3 text-xs leading-relaxed text-[var(--bb-text-3)]">{text}</div>; }

function ApprovalCard({ p, onDecide }: { p: ActionProposal; onDecide: (d: "approve" | "deny" | "edit", edited?: string) => void }) {
 const [editing, setEditing] = useState(false);
 const [val, setVal] = useState(p.payload);
 return (
 <div className="ml-11 rounded-xl bg-amber-500/[0.06] p-3.5">
 <div className="flex items-center gap-2 text-sm font-semibold text-amber-200"><ShieldCheck size={15} /> Approval needed — {p.title}</div>
 {editing ? <textarea value={val} onChange={(e) => setVal(e.target.value)} rows={3} className="mt-2 w-full rounded-lg bg-[var(--bb-surface-2)] p-2 text-sm outline-none" /> :
 <div className="mt-1.5 text-sm leading-relaxed text-[var(--bb-text-2)]">{p.detail}</div>}
 <div className="mt-3 flex gap-2">
 {editing ? <button onClick={() => onDecide("edit", val)} className="sq-sm surface-3 px-3 py-1.5 text-xs font-bold">Approve edited</button> :
 <button onClick={() => onDecide("approve")} className="sq-sm surface-3 px-3 py-1.5 text-xs font-bold">Approve</button>}
 <button onClick={() => setEditing((v) => !v)} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs font-medium">{editing ? "Cancel edit" : "Edit"}</button>
 <button onClick={() => onDecide("deny")} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs font-medium text-red-300">Deny</button>
 </div>
 <div className="mt-2 text-[11px] text-[var(--bb-text-3)]">Policy lives outside the prompt: the model can propose, only you can dispose. Denied actions are logged, never retried silently.</div>
 </div>
 );
}

function VoiceDictate({ onText }: { onText: (t: string) => void }) {
 const [listening, setListening] = useState(false);
 const start = () => {
 const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
 if (!SR) { alert("Speech recognition is not supported in this browser. Chrome/Edge support it; your text input still works everywhere."); return; }
 const rec = new SR(); rec.lang = "en-US"; rec.interimResults = false;
 rec.onresult = (e: any) => { const txt = Array.from(e.results).map((r: any) => r[0].transcript).join(" "); onText(txt); setListening(false); };
 rec.onerror = () => setListening(false); rec.onend = () => setListening(false);
 setListening(true); rec.start();
 };
 return <button onClick={start} title="Dictate (Web Speech API)" className={`rounded-lg px-2 py-1.5 text-[11px] ${listening ? " bg-red-500/15 text-red-200" : " text-[var(--bb-text-2)] hover:bg-[var(--bb-surface-3)]"}`}><span className="flex items-center gap-1"><Mic size={12} />{listening ? "Listening…" : "Dictate"}</span></button>;
}

function ViewShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
 return <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5"><div className="mx-auto max-w-3xl"><h2 className="text-xl font-bold text-white">{title}</h2><p className="mb-5 mt-1 text-sm text-[var(--bb-text-2)]">{sub}</p>{children}</div></div>;
}
const inputCls = "w-full rounded-lg bg-[var(--bb-surface-2)]/70 px-3 py-2 text-sm outline-none placeholder:text-[var(--bb-text-3)]";
const cardCls = "rounded-xl bg-[var(--bb-surface-2)] p-4";

function PluginsView({ state, setState, setView, showToast, log, active }: any) {
 const viewFor: Record<string, View> = { "image-studio": "image", "voice-studio": "voice", "music-studio": "music", "prompt-library": "library", summarizer: "summarizer", translator: "translator" };
 return (
 <ViewShell title="Plugins" sub="Real, bundled, and honest: every plugin below does the thing it says, locally or through your own endpoint. Enable/disable is instant and persisted.">
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
 {PLUGINS.map((pl) => {
 const on = state.enabledPlugins.includes(pl.id);
 return (
 <div key={pl.id} className={`${cardCls} lift`}>
 <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2.5"><span className="sq-sm flex h-9 w-9 items-center justify-center text-[15px]" style={{ background: ({ summarizer: "rgba(52,211,153,.15)", translator: "rgba(56,189,248,.15)", "image-studio": "rgba(251,113,133,.15)", "voice-studio": "rgba(34,211,238,.15)", "prompt-library": "rgba(251,191,36,.15)", "music-studio": "rgba(244,114,182,.15)" } as Record<string, string>)[pl.id] || "rgba(124,108,240,.16)" }}>{({ summarizer: "📄", translator: "🌐", "image-studio": "🖼", "voice-studio": "🎙", "prompt-library": "📚", "music-studio": "🎵" } as Record<string, string>)[pl.id] || "🧩"}</span><div className="text-sm font-semibold text-[var(--bb-text)]">{pl.name}</div></div>
 <button onClick={() => { setState((s: AppState) => ({ ...s, enabledPlugins: on ? s.enabledPlugins.filter((x: string) => x !== pl.id) : [...s.enabledPlugins, pl.id] })); if (active) log(active.id, `Plugin ${on ? "disabled" : "enabled"}: ${pl.name}`, "system"); showToast(`${pl.name} ${on ? "disabled" : "enabled"}`); }} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bb-accent-bg" : "bg-[var(--bb-surface-4)]"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} /></button></div>
 <p className="mt-1.5 text-xs leading-relaxed text-[var(--bb-text-2)]">{pl.description}</p>
 <button disabled={!on} onClick={() => setView(viewFor[pl.id] || "chat")} className="surface-3 sq-sm mt-3 px-3 py-1.5 text-xs font-bold disabled:opacity-40">Open {pl.name}</button>
 </div>
 );
 })}
 </div>
 </ViewShell>
 );
}

function SchedulesView({ state, setState, runTask, newThread, showToast }: any) {
 const [title, setTitle] = useState(""); const [prompt, setPrompt] = useState(""); const [intervalMin, setIntervalMin] = useState(60); const [dailyTime, setDailyTime] = useState("");
 const create = () => {
 if (!prompt.trim()) return;
 let mins = intervalMin;
 if (dailyTime) mins = 24 * 60;
 const task: ScheduledTask = { id: uid(), title: title.trim() || prompt.slice(0, 44), prompt: prompt.trim(), threadId: state.activeId || "", intervalMin: mins, dailyTime: dailyTime || undefined, enabled: true, nextRun: Date.now() + mins * 60_000, runs: 0 };
 setState((s: AppState) => ({ ...s, tasks: [task, ...s.tasks] })); setTitle(""); setPrompt(""); showToast("Schedule created — runs while BlackBox is open");
 };
 return (
 <ViewShell title="Scheduled tasks" sub="Nod-style watches and briefs, with the honest limit printed on the tin: timers run while BlackBox is open in your browser. Results land in the task's thread.">
 <div className={cardCls}>
 <div className="mb-2 text-sm font-semibold text-white">New schedule</div>
 <div className="space-y-2">
 <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. Morning agent brief)" className={inputCls} />
 <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} placeholder="Prompt to run (e.g. Summarize yesterday's threads and list today's priorities)" className={inputCls} />
 <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--bb-text-2)]">
 <label>Every <input type="number" min={1} value={intervalMin} onChange={(e) => setIntervalMin(Math.max(1, Number(e.target.value)))} className="w-20 rounded bg-[var(--bb-surface-2)] px-2 py-1" /> minutes</label>
 <span>or daily at</span>
 <input type="time" value={dailyTime} onChange={(e) => setDailyTime(e.target.value)} className="rounded bg-[var(--bb-surface-2)] px-2 py-1" />
 {dailyTime && <span className="text-[var(--bb-text-3)]">(daily time sets a 24h interval; first run in 24h or use Run now)</span>}
 <button onClick={create} disabled={!prompt.trim()} className="bb-accent-bg sq-sm ml-auto px-3.5 py-2 text-xs font-bold disabled:opacity-40">Create schedule</button>
 </div>
 </div>
 </div>
 <div className="mt-4 space-y-2">
 {state.tasks.length === 0 && <Empty text="No schedules yet. Morning briefs, inbox watches and recurring summaries live here." />}
 {state.tasks.map((t: ScheduledTask) => (
 <div key={t.id} className={`${cardCls} flex flex-wrap items-center gap-3`}>
 <div className="min-w-[220px] flex-1">
 <div className="flex items-center gap-2 text-sm font-semibold text-[var(--bb-text)]"><CalendarClock size={14} className="text-cyan-300" />{t.title}<span className={`rounded px-1.5 py-0.5 text-[10px] ${t.enabled ? "bg-emerald-500/15 text-emerald-300" : "bg-[var(--bb-surface-4)]/40 text-[var(--bb-text-2)]"}`}>{t.enabled ? "Active" : "Paused"}</span></div>
 <div className="mt-0.5 line-clamp-1 text-xs text-[var(--bb-text-3)]">{t.prompt}</div>
 <div className="mt-0.5 text-[11px] text-[var(--bb-text-3)]">Every {t.intervalMin} min · {t.runs} run(s){t.lastRun ? ` · last ${fmtDate(t.lastRun)}` : ""}{t.nextRun && t.enabled ? ` · next ${fmtDate(t.nextRun)}` : ""}</div>
 </div>
 <button onClick={() => runTask(t)} className="flex items-center gap-1 rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]"><Play size={12} /> Run now</button>
 <button onClick={() => setState((s: AppState) => ({ ...s, tasks: s.tasks.map((x: ScheduledTask) => x.id === t.id ? { ...x, enabled: !x.enabled, nextRun: Date.now() + x.intervalMin * 60_000 } : x) }))} className="flex items-center gap-1 rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">{t.enabled ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}</button>
 <button onClick={() => setState((s: AppState) => ({ ...s, tasks: s.tasks.filter((x: ScheduledTask) => x.id !== t.id) }))} className="rounded-lg bg-[var(--bb-surface-3)] px-2.5 py-1.5 text-xs text-red-300 hover:bg-[var(--bb-surface-4)]"><Trash2 size={12} /></button>
 </div>
 ))}
 </div>
 {!state.activeId && <button onClick={() => newThread()} className="mt-3 text-xs text-[var(--bb-accent)] underline">Create a thread first so runs have somewhere to land</button>}
 </ViewShell>
 );
}

function SettingsView({ state, setState, showToast }: any) {
 return (
 <ViewShell title="Settings — providers & boxes" sub="Keys live only in this browser's local storage and are sent only to the endpoint you type. There is no BlackBox account and no BlackBox server.">
 <ProvidersPanel state={state} setState={setState} showToast={showToast} />
 <div className="mt-4"><BoxesPanel state={state} setState={setState} showToast={showToast} /></div>
 <div className={`${cardCls} mt-4`}>
 <div className="text-sm font-semibold text-white">Danger zone</div>
 <button onClick={() => { if (confirm("Erase ALL BlackBox data in this browser (threads, memory, notes, tasks, keys)?")) { localStorage.removeItem(LS_KEY); location.reload(); } }} className="mt-2 rounded-lg px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/10">Erase all local BlackBox data</button>
 </div>
 </ViewShell>
 );
}

function ImageStudio({ state, showToast, setState }: any) {
 const [f, setF] = useState({ subject: "A local AI workstation at night, one glowing black cube on the desk", style: "Cinematic, ultra-detailed", lighting: "Soft blue/purple practical light", lens: "35mm, shallow depth of field", mood: "Focused, futuristic, calm", extras: "Subtle film grain" });
 const [img, setImg] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
 const prompt = buildImagePrompt(f);
 const generate = async () => {
 setErr("");
 if (!state.settings.openaiKey && state.settings.openaiUrl.includes("api.openai.com")) { setErr("No API key configured. The finished prompt below is the deliverable — or add a key in Settings and generate for real."); return; }
 setBusy(true);
 try {
 const res = await fetch(`${state.settings.openaiUrl.replace(/\/$/, "")}/images/generations`, { method: "POST", headers: { "Content-Type": "application/json", ...(state.settings.openaiKey ? { Authorization: `Bearer ${state.settings.openaiKey}` } : {}) }, body: JSON.stringify({ prompt, size: "1024x1024", n: 1 }) });
 if (!res.ok) throw new Error(`HTTP ${res.status}`);
 const j = await res.json(); const url = j.data?.[0]?.url || (j.data?.[0]?.b64_json ? `data:image/png;base64,${j.data[0].b64_json}` : null);
 if (!url) throw new Error("Endpoint returned no image");
 setImg(url); showToast("Image generated by your endpoint");
 } catch (e) { setErr(`Generation failed: ${(e as Error).message}. The prompt below is ready to use anywhere.`); } finally { setBusy(false); }
 };
 const field = (k: keyof typeof f, label: string) => <label key={k} className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--bb-text-3)]">{label}</span><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></label>;
 return (
 <ViewShell title="Image Prompt Studio" sub="Build a production prompt field by field. Generation calls YOUR OpenAI-compatible /images/generations endpoint if configured — otherwise the finished prompt is the (honest) output.">
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{(["subject", "style", "lighting", "lens", "mood", "extras"] as const).map((k) => field(k, k))}</div>
 <div className={`${cardCls} mt-4`}><div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--bb-text-3)]">Finished prompt</div><div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--bb-text)]">{prompt}</div>
 <div className="mt-3 flex gap-2"><button onClick={() => { navigator.clipboard?.writeText(prompt); showToast("Prompt copied"); }} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">Copy prompt</button>
 <button onClick={generate} disabled={busy} className="rounded-lg bg-[var(--bb-accent)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Generating…" : "Generate with my endpoint"}</button>
 <button onClick={() => setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Image prompt — ${f.subject.slice(0, 30)}`, body: prompt, at: Date.now(), updatedAt: Date.now() }, ...s.notes] }))} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">Save to Workspace</button></div>
 {err && <div className="mt-2 text-xs text-amber-300">{err}</div>}
 {img && <img src={img} alt="Generated by your configured endpoint" className="mt-3 w-full rounded-lg" />}
 </div>
 </ViewShell>
 );
}

function MusicStudio({ setState, showToast }: any) {
 const [f, setF] = useState({ idea: "Running models locally at 2am while the city sleeps", genre: "Alt-pop / electronic", mood: "Wistful but driving", tempo: "104", keySig: "A minor", vocal: "Close-mic, intimate" });
 const blueprint = buildSongBlueprint(f);
 const field = (k: keyof typeof f, label: string) => <label key={k} className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--bb-text-3)]">{label}</span><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></label>;
 return (
 <ViewShell title="Music Studio — prompt to structure" sub="Honest by design: BlackBox v1 does not synthesize audio in the browser. It builds the complete song blueprint + generation prompt that music models (and humans) actually need.">
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{(["idea", "genre", "mood", "tempo", "keySig", "vocal"] as const).map((k) => field(k, k === "keySig" ? "Key" : k))}</div>
 <div className={`${cardCls} mt-4`}><Markdown text={blueprint} />
 <div className="mt-3 flex gap-2"><button onClick={() => { navigator.clipboard?.writeText(blueprint); showToast("Blueprint copied"); }} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">Copy blueprint</button>
 <button onClick={() => { setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Song — ${f.idea.slice(0, 34)}`, body: blueprint, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); showToast("Saved to Workspace"); }} className="rounded-lg bg-[var(--bb-accent)] px-3 py-1.5 text-xs font-semibold text-white">Save to Workspace</button></div>
 </div>
 </ViewShell>
 );
}

function VoiceStudio({ messages, onUseText }: any) {
 const [text, setText] = useState("Welcome to BlackBox Voice Studio. I can read any reply aloud, and you can dictate straight into a thread.");
 const speak = (t: string) => { if (!("speechSynthesis" in window)) { alert("Text-to-speech is not supported in this browser."); return; } window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(t.replace(/[#*`>]/g, "").slice(0, 800))); };
 const lastAssistant = [...(messages || [])].reverse().find((m: any) => m.role === "assistant" && m.content);
 return (
 <ViewShell title="Voice Studio" sub="Real Web Speech API: dictation goes into your threads, text-to-speech reads replies back. No audio ever leaves your device — the browser does the work.">
 <div className={cardCls}>
 <div className="mb-2 text-sm font-semibold text-white">Dictate into a thread</div>
 <VoiceDictate onText={(t) => onUseText(t)} />
 <div className="mt-4 mb-2 text-sm font-semibold text-white">Read something aloud</div>
 <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={inputCls} />
 <div className="mt-2 flex gap-2">
 <button onClick={() => speak(text)} className="flex items-center gap-1.5 rounded-lg bg-[var(--bb-accent)] px-3 py-1.5 text-xs font-semibold text-white"><Volume2 size={13} /> Speak it</button>
 <button onClick={() => window.speechSynthesis?.cancel()} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">Stop</button>
 {lastAssistant && <button onClick={() => speak(lastAssistant.content)} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]">Read last reply</button>}
 </div>
 </div>
 </ViewShell>
 );
}

function LibraryView({ onPick }: any) {
 const [q, setQ] = useState("");
 return (
 <ViewShell title="Prompt Library" sub="Curated starters that drop straight into your composer. Part of the Prompt Library plugin.">
 <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search prompts…" className={`${inputCls} mb-3`} />
 <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
 {PROMPT_LIBRARY.filter((p) => (p.title + p.prompt + p.tag).toLowerCase().includes(q.toLowerCase())).map((p) => (
 <button key={p.title} onClick={() => onPick(p.prompt)} className={`${cardCls} text-left`}>
 <div className="flex items-center justify-between"><span className="text-sm font-semibold text-[var(--bb-text)]">{p.title}</span><span className="rounded bg-[var(--bb-surface-3)] px-1.5 py-0.5 text-[10px] text-[var(--bb-text-2)]">{p.tag}</span></div>
 <div className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--bb-text-2)]">{p.prompt}</div>
 </button>
 ))}
 </div>
 </ViewShell>
 );
}

function SummarizerView({ setState, showToast }: any) {
 const [text, setText] = useState(""); const [out, setOut] = useState("");
 return (
 <ViewShell title="Web Summarizer" sub="Extractive summarization that runs 100% locally (sentence scoring — no model call). Paste an article or notes; for web pages, copy the page text in (browser CORS blocks silent scraping, and BlackBox won't pretend otherwise).">
 <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} placeholder="Paste at least a few sentences…" className={inputCls} />
 <div className="mt-2 flex gap-2">
 <button onClick={() => setOut(summarizeText(text, 3))} disabled={text.trim().length < 80} className="rounded-lg bg-[var(--bb-accent)] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40">Summarize locally</button>
 {out && <button onClick={() => { setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Summary — ${new Date().toLocaleDateString()}`, body: out, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); showToast("Summary saved to Workspace"); }} className="rounded-lg bg-[var(--bb-surface-3)] px-3 py-2 text-xs hover:bg-[var(--bb-surface-4)]">Save summary to Workspace</button>}
 </div>
 {out && <div className={`${cardCls} mt-3`}><Markdown text={out} /></div>}
 </ViewShell>
 );
}

function TranslatorView({ sendToThread }: any) {
 const langs = ["Spanish", "French", "German", "Japanese", "Portuguese", "Italian", "Korean", "English"];
 const [text, setText] = useState(""); const [to, setTo] = useState("Spanish");
 return (
 <ViewShell title="Translator" sub="Translation uses your connected model for quality — this button phrases the job perfectly and drops it into a thread. (Offline demo replies will explain the text and give key vocabulary.)">
 <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Text to translate…" className={inputCls} />
 <div className="mt-2 flex items-center gap-2">
 <span className="text-xs text-[var(--bb-text-2)]">Translate to</span>
 <Dropdown ariaLabel="Target language" className="w-36" value={to} onChange={setTo} options={langs.map((l) => ({ value: l, label: l }))} />
 <button disabled={!text.trim()} onClick={() => sendToThread(`Translate the following into ${to}. Give only the translation, then one line on any idiom you had to adapt:\n\n${text}`)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--bb-accent)] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"><Languages size={13} /> Translate in a thread</button>
 </div>
 </ViewShell>
 );
}

function WorkspaceTab({ state, setState, showToast }: any) {
 const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [editing, setEditing] = useState<string | null>(null);
 return (
 <div>
 <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--bb-text-3)]">Workspace — the agent&apos;s own files</div>
 <div className="mb-3 space-y-2 rounded-lg p-2.5">
 <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New note title" className={inputCls} />
 <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder="Note body (markdown ok)" className={inputCls} />
 <button onClick={() => { if (!title.trim() && !body.trim()) return; if (editing) { setState((s: AppState) => ({ ...s, notes: s.notes.map((n: NoteItem) => n.id === editing ? { ...n, title: title || n.title, body, updatedAt: Date.now() } : n) })); setEditing(null); } else setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: title || "Untitled note", body, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); setTitle(""); setBody(""); showToast("Note saved"); }} className="flex items-center gap-1 rounded-lg bg-[var(--bb-surface-3)] px-3 py-1.5 text-xs hover:bg-[var(--bb-surface-4)]"><Save size={12} />{editing ? "Save changes" : "Create note"}</button>
 </div>
 {state.notes.length === 0 && <Empty text="No files yet. Notes, summaries, image prompts and song blueprints the agent creates all live here — visible and deletable." />}
 <div className="space-y-2">
 {state.notes.map((n: NoteItem) => (
 <div key={n.id} className="rounded-lg bg-[var(--bb-surface-2)] p-2.5">
 <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-[var(--bb-text)]">{n.title}</span>
 <span className="flex shrink-0 gap-1"><button onClick={() => { setEditing(n.id); setTitle(n.title); setBody(n.body); }} className="text-[11px] text-[var(--bb-accent)] hover:underline">Edit</button><button onClick={() => setState((s: AppState) => ({ ...s, notes: s.notes.filter((x: NoteItem) => x.id !== n.id) }))} className="text-[var(--bb-text-3)] hover:text-red-400"><Trash2 size={12} /></button></span></div>
 <div className="mt-1 line-clamp-3 whitespace-pre-wrap text-[11px] leading-relaxed text-[var(--bb-text-2)]">{n.body}</div>
 <div className="mt-1 text-[10px] text-[var(--bb-text-3)]">{fmtDate(n.updatedAt)}</div>
 </div>
 ))}
 </div>
 </div>
 );
}

function MemoryTab({ state, setState, showToast }: any) {
 const [draft, setDraft] = useState(""); const [editId, setEditId] = useState<string | null>(null); const [editVal, setEditVal] = useState("");
 return (
 <div>
 <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--bb-text-3)]">Memory — everything the agent knows</div>
 <p className="mb-3 text-[11px] leading-relaxed text-[var(--bb-text-3)]">No hidden profile. If it is not on this list, BlackBox does not “remember” it. Edit or delete anything, any time.</p>
 <div className="mb-3 flex gap-1.5">
 <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a memory manually…" className="min-w-0 flex-1 rounded-lg bg-[var(--bb-surface-2)] px-2 py-1.5 text-xs outline-none" />
 <button onClick={() => { if (!draft.trim()) return; setState((s: AppState) => ({ ...s, memories: [{ id: uid(), text: draft.trim(), source: "Added manually", at: Date.now() }, ...s.memories] })); setDraft(""); showToast("Memory saved"); }} className="rounded-lg bg-[var(--bb-surface-3)] px-2.5 text-xs hover:bg-[var(--bb-surface-4)]">Add</button>
 </div>
 {state.memories.length === 0 && <Empty text="No memories yet. Say “remember that …” in a thread and approve the card." />}
 <div className="space-y-2">
 {state.memories.map((m: MemoryItem) => (
 <div key={m.id} className="rounded-lg bg-[var(--bb-surface-2)] p-2.5">
 {editId === m.id ? <>
 <textarea value={editVal} onChange={(e) => setEditVal(e.target.value)} rows={2} className="w-full rounded bg-[var(--bb-surface-2)] p-1.5 text-xs outline-none" />
 <button onClick={() => { setState((s: AppState) => ({ ...s, memories: s.memories.map((x: MemoryItem) => x.id === m.id ? { ...x, text: editVal } : x) })); setEditId(null); }} className="mt-1 rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">Save</button>
 </> : <>
 <div className="text-xs leading-relaxed text-[var(--bb-text)]">{m.text}</div>
 <div className="mt-1 flex items-center justify-between text-[10px] text-[var(--bb-text-3)]"><span>{m.source} · {fmtDate(m.at)}</span>
 <span className="flex gap-2"><button onClick={() => { setEditId(m.id); setEditVal(m.text); }} className="text-[var(--bb-accent)] hover:underline">Edit</button><button onClick={() => setState((s: AppState) => ({ ...s, memories: s.memories.filter((x: MemoryItem) => x.id !== m.id) }))} className="hover:text-red-400">Delete</button></span></div>
 </>}
 </div>
 ))}
 </div>
 </div>
 );
}
