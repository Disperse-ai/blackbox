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
import {
  ActionProposal, ActivityEvent, ChangeEntry, ChatMessage, MemoryItem, ModeId, NoteItem,
  PLUGINS, PROMPT_LIBRARY, PermissionMode, ProviderId, ScheduledTask, Thread,
  buildImagePrompt, buildSongBlueprint, demoResponse, draftProposals, estimateTokens,
  fmtDate, fmtTime, summarizeText, uid,
} from "@/lib/blackbox/engine";

const LS_KEY = "blackbox-v1-state-v1";
type View = "chat" | "plugins" | "schedules" | "settings" | "image" | "voice" | "music" | "library" | "summarizer" | "translator";
type InspectorTab = "activity" | "changes" | "browser" | "workspace" | "memory" | "usage";

interface SettingsState { ollamaUrl: string; ollamaModels: string[]; ollamaStatus: string; openaiUrl: string; openaiKey: string; openaiModels: string[]; openaiStatus: string; }
interface AppState {
  threads: Thread[]; activeId: string | null; memories: MemoryItem[]; notes: NoteItem[];
  tasks: ScheduledTask[]; enabledPlugins: string[]; activity: ActivityEvent[]; changes: ChangeEntry[];
  settings: SettingsState; testedProvider: boolean;
}
const DEFAULT_SETTINGS: SettingsState = { ollamaUrl: "http://localhost:11434", ollamaModels: [], ollamaStatus: "Not tested", openaiUrl: "https://api.openai.com/v1", openaiKey: "", openaiModels: [], openaiStatus: "Not tested" };
const EMPTY: AppState = { threads: [], activeId: null, memories: [], notes: [], tasks: [], enabledPlugins: ["prompt-library", "voice-studio"], activity: [], changes: [], settings: DEFAULT_SETTINGS, testedProvider: false };

const STATUS_META: Record<Thread["status"], { label: string; cls: string }> = {
  idle: { label: "Idle", cls: "bg-slate-500" },
  working: { label: "Working", cls: "bg-emerald-400 animate-pulse" },
  "waiting-approval": { label: "Waiting approval", cls: "bg-amber-400 animate-pulse" },
  "waiting-input": { label: "Waiting input", cls: "bg-sky-400" },
  done: { label: "Done", cls: "bg-purple-400" },
  error: { label: "Error", cls: "bg-red-400" },
};
const PROVIDER_LABEL: Record<ProviderId, string> = { demo: "Demo (offline)", ollama: "Ollama (local)", openai: "OpenAI-compatible" };

function modelsFor(s: AppState, p: ProviderId): string[] {
  if (p === "demo") return ["blackbox-demo-1"];
  if (p === "ollama") return s.settings.ollamaModels.length ? s.settings.ollamaModels : ["llama3.1", "qwen2.5", "mistral"];
  return s.settings.openaiModels.length ? s.settings.openaiModels : ["gpt-4o-mini", "gpt-4o"];
}

export default function BlackBoxApp() {
  const [state, setState] = useState<AppState>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>("chat");
  const [tab, setTab] = useState<InspectorTab>("activity");
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQ, setPaletteQ] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [contextChips, setContextChips] = useState<string[]>([]);
  const [browserUrl, setBrowserUrl] = useState("https://example.com");
  const [browserSrc, setBrowserSrc] = useState("https://example.com");
  const aborters = useRef<Map<string, AbortController>>(new Map());
  const scrollRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // ---------- persistence ----------
  useEffect(() => {
    try { const raw = localStorage.getItem(LS_KEY); if (raw) setState({ ...EMPTY, ...JSON.parse(raw), settings: { ...DEFAULT_SETTINGS, ...(JSON.parse(raw).settings || {}) } }); } catch { /* fresh start */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* quota */ } } }, [state, loaded]);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [state.threads, view]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((v) => !v); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") { e.preventDefault(); newThread(); }
      if (e.key === "Escape") { setPaletteOpen(false); setShortcutsOpen(false); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const showToast = useCallback((msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2600); }, []);

  const active = useMemo(() => state.threads.find((t) => t.id === state.activeId) || null, [state.threads, state.activeId]);
  const log = useCallback((threadId: string, label: string, kind: ActivityEvent["kind"], detail?: string) => {
    setState((s) => ({ ...s, activity: [{ id: uid(), threadId, label, detail, kind, at: Date.now() }, ...s.activity].slice(0, 300) }));
  }, []);

  // ---------- threads ----------
  const newThread = useCallback((preset?: Partial<Thread>): string => {
    const t: Thread = {
      id: uid(), title: preset?.title || "New thread", provider: preset?.provider || "demo",
      model: preset?.model || "blackbox-demo-1", mode: preset?.mode || "ask", effort: "medium",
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
  const streamInto = useCallback(async (threadId: string, assistantId: string, fullPromptThread: Thread, userText: string) => {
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
      } else if (provider === "ollama") {
        const res = await fetch(`${s.settings.ollamaUrl.replace(/\/$/, "")}/api/chat`, {
          method: "POST", signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: fullPromptThread.model, stream: true, messages: fullPromptThread.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: m.content })).concat([{ role: "user", content: userText }]) }),
        });
        if (!res.ok || !res.body) throw new Error(`Ollama returned ${res.status}`);
        const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
        for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n"); buf = lines.pop() || "";
          for (const line of lines) { if (!line.trim()) continue; try { const j = JSON.parse(line); if (j.message?.content) append(j.message.content); } catch { /* partial */ } } }
      } else {
        const res = await fetch(`${s.settings.openaiUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST", signal: controller.signal,
          headers: { "Content-Type": "application/json", ...(s.settings.openaiKey ? { Authorization: `Bearer ${s.settings.openaiKey}` } : {}) },
          body: JSON.stringify({ model: fullPromptThread.model, stream: true, messages: fullPromptThread.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: m.content })).concat([{ role: "user", content: userText }]) }),
        });
        if (!res.ok || !res.body) throw new Error(`Endpoint returned ${res.status}`);
        const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
        for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n"); buf = lines.pop() || "";
          for (const line of lines) { const l = line.trim(); if (!l.startsWith("data:")) continue; const data = l.slice(5).trim(); if (data === "[DONE]") break;
            try { const j = JSON.parse(data); const d = j.choices?.[0]?.delta?.content; if (d) append(d); } catch { /* partial */ } } }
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
    patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? { ...x, status: "executed" } : x), status: t.proposals.filter((x) => x.id !== p.id && x.status === "pending").length ? "waiting-approval" : "done" }));
    showToast(`Done: ${p.title}`);
  }, [log, patchThread, showToast]);

  const decideProposal = (thread: Thread, p: ActionProposal, decision: "approve" | "deny" | "edit", edited?: string) => {
    if (decision === "deny") { patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? { ...x, status: "denied" } : x), status: "done" })); log(thread.id, `Action denied: ${p.title}`, "action"); return; }
    const finalP = edited ? { ...p, payload: edited, detail: edited } : p;
    if (decision === "edit") patchThread(thread.id, (t) => ({ ...t, proposals: t.proposals.map((x) => x.id === p.id ? finalP : x) }));
    executeProposal(thread, finalP);
  };

  // ---------- sending ----------
  const send = useCallback(async (raw?: string, threadOverride?: Thread) => {
    const text = (raw ?? input).trim();
    if (!text) return;
    let thread = threadOverride || active;
    if (!thread) { const id = newThread(); thread = { ...(stateRef.current.threads.find((t) => t.id === id) as Thread) }; }
    if (!thread) return;
    const tid = thread.id;
    const contextPrefix = contextChips.length ? `[Context: ${contextChips.join(" · ")}]\n\n` : "";
    const userMsg: ChatMessage = { id: uid(), role: "user", content: text, tokens: estimateTokens(text), createdAt: Date.now(), kind: "chat" };
    const assistantId = uid();
    const assistantMsg: ChatMessage = { id: assistantId, role: "assistant", content: "", model: thread.model, createdAt: Date.now(), kind: thread.mode === "plan" ? "plan" : "chat" };
    const baseThread: Thread = { ...thread, title: thread.messages.length === 0 ? text.slice(0, 42) : thread.title, status: "working", messages: [...thread.messages, userMsg, assistantMsg] };
    patchThread(tid, () => baseThread);
    if (raw === undefined) { setInput(""); setContextChips([]); }
    log(tid, `Turn started (${PROVIDER_LABEL[thread.provider]} · ${thread.model})`, "turn", text.slice(0, 80));
    await streamInto(tid, assistantId, baseThread, contextPrefix + text);
    // draft proposals from intent (not in Plan mode)
    if (thread.mode !== "plan") {
      const fresh = stateRef.current.threads.find((t) => t.id === tid);
      if (fresh) {
        const props = draftProposals(text, fresh);
        if (props.length) {
          if (thread.mode === "auto") { props.forEach((p) => executeProposal(fresh, p)); }
          else { patchThread(tid, (t) => ({ ...t, proposals: [...t.proposals, ...props], status: "waiting-approval" })); log(tid, `${props.length} action(s) waiting approval`, "action"); }
        }
      }
    }
  }, [input, active, newThread, patchThread, log, streamInto, executeProposal, contextChips]);

  const stop = (id: string) => { aborters.current.get(id)?.abort(); patchThread(id, (t) => ({ ...t, status: "done" })); };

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

  // ---------- provider tests ----------
  const testOllama = async () => {
    setState((s) => ({ ...s, settings: { ...s.settings, ollamaStatus: "Testing…" } }));
    try {
      const res = await fetch(`${state.settings.ollamaUrl.replace(/\/$/, "")}/api/tags`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const models: string[] = (j.models || []).map((m: { name: string }) => m.name);
      setState((s) => ({ ...s, settings: { ...s.settings, ollamaModels: models, ollamaStatus: models.length ? `Connected — ${models.length} model(s)` : "Connected — no models pulled yet (try: ollama pull llama3.1)" }, testedProvider: true }));
      showToast("Ollama connected");
    } catch (e) { setState((s) => ({ ...s, settings: { ...s.settings, ollamaStatus: `Unreachable: ${(e as Error).message}. Is ` + "`ollama serve`" + ` running?` } })); }
  };
  const testOpenAI = async () => {
    setState((s) => ({ ...s, settings: { ...s.settings, openaiStatus: "Testing…" } }));
    try {
      const res = await fetch(`${state.settings.openaiUrl.replace(/\/$/, "")}/models`, { headers: { ...(state.settings.openaiKey ? { Authorization: `Bearer ${state.settings.openaiKey}` } : {}) } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const models: string[] = (j.data || []).map((m: { id: string }) => m.id).slice(0, 60);
      setState((s) => ({ ...s, settings: { ...s.settings, openaiModels: models, openaiStatus: `Connected — ${models.length} model(s)` }, testedProvider: true }));
      showToast("Endpoint connected");
    } catch (e) { setState((s) => ({ ...s, settings: { ...s.settings, openaiStatus: `Unreachable: ${(e as Error).message}` } })); }
  };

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

  // ---------- small render helpers ----------
  const Btn = ({ children, onClick, cls = "", title }: { children: React.ReactNode; onClick?: () => void; cls?: string; title?: string }) => (
    <button title={title} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition hover:bg-slate-800 ${cls}`}>{children}</button>
  );
  const SectionTitle = ({ children }: { children: React.ReactNode }) => <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{children}</div>;

  const filteredThreads = state.threads.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
  const paletteItems: { label: string; hint: string; run: () => void }[] = [
    { label: "New thread", hint: "Ctrl+N", run: () => newThread() },
    { label: "Load demo conversation", hint: "Demo provider", run: seedDemo },
    { label: "Open Plugins", hint: "View", run: () => setView("plugins") },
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

  if (!loaded) return <div className="flex min-h-screen items-center justify-center bg-[#07090d] text-slate-400"><Loader2 className="mr-2 animate-spin" /> Loading BlackBox…</div>;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#07090d] text-slate-200">
      {/* ===== Top bar ===== */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-slate-800/80 bg-[#0a0d13] px-3">
        <Link href="/" className="flex items-center gap-2 text-slate-400 hover:text-slate-200" title="Back to site"><ArrowLeft size={16} /></Link>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600"><Terminal size={15} className="text-white" /></div>
          <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-300 bg-clip-text text-[15px] font-bold text-transparent">BlackBox</span>
          <span className="rounded-md border border-purple-500/30 bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-300">v1 App</span>
        </div>
        <button onClick={() => setPaletteOpen(true)} className="mx-auto hidden w-full max-w-md items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-sm text-slate-500 hover:border-slate-700 md:flex">
          <Search size={14} /> Search threads, actions, plugins… <span className="ml-auto flex items-center gap-0.5 rounded border border-slate-700 px-1 text-[10px]"><Command size={10} />K</span>
        </button>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Btn onClick={() => setView("schedules")} title="Scheduled tasks"><CalendarClock size={15} /> <span className="hidden lg:inline">Schedules</span>{state.tasks.filter((t) => t.enabled).length ? <span className="rounded-full bg-purple-500/20 px-1.5 text-[10px] text-purple-300">{state.tasks.filter((t) => t.enabled).length}</span> : null}</Btn>
          <Btn onClick={() => setView("plugins")} title="Plugins"><Puzzle size={15} /> <span className="hidden lg:inline">Plugins</span></Btn>
          <Btn onClick={() => setShortcutsOpen(true)} title="Keyboard shortcuts"><Keyboard size={15} /></Btn>
          <Btn onClick={() => setView("settings")} title="Settings & providers"><Settings size={15} /></Btn>
          <Btn onClick={() => setInspectorOpen((v) => !v)} title="Toggle inspector" cls={inspectorOpen ? "bg-slate-800 text-slate-100" : ""}><PanelRight size={15} /></Btn>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ===== Left sidebar: workspaces / threads ===== */}
        <aside className="flex w-[268px] shrink-0 flex-col border-r border-slate-800/80 bg-[#090c11]">
          <div className="space-y-1 p-2">
            {([
              { id: "chat" as View, label: "Chat", icon: <Sparkles size={15} /> },
              { id: "image" as View, label: "Image Studio", icon: <ImageIcon size={15} /> },
              { id: "voice" as View, label: "Voice Studio", icon: <Mic size={15} /> },
              { id: "music" as View, label: "Music Studio", icon: <Music size={15} /> },
            ]).map((m) => (
              <button key={m.id} onClick={() => setView(m.id)} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium ${view === m.id ? "bg-gradient-to-r from-blue-600/25 to-purple-600/20 text-white" : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"}`}>{m.icon}{m.label}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 px-3 pb-1 pt-2">
            <SectionTitle>Threads — parallel, per-model</SectionTitle>
          </div>
          <div className="px-2 pb-2">
            <button onClick={() => newThread()} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-2 text-[13px] font-semibold text-white hover:from-blue-500 hover:to-purple-500"><Plus size={15} /> New thread <span className="text-[10px] opacity-70">Ctrl+N</span></button>
            <div className="relative mt-2">
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter threads…" className="w-full rounded-lg border border-slate-800 bg-slate-900/70 py-1.5 pl-8 pr-2 text-[13px] outline-none placeholder:text-slate-600 focus:border-purple-500/50" />
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
            {filteredThreads.length === 0 && <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs leading-relaxed text-slate-500">No threads yet. Start one — each thread keeps its own model, permission mode and checkpoints, and several can stream at once.</div>}
            {filteredThreads.map((t) => (
              <div key={t.id} onClick={() => { setState((s) => ({ ...s, activeId: t.id })); setView("chat"); }} className={`group cursor-pointer rounded-lg border px-2.5 py-2 ${t.id === state.activeId && view === "chat" ? "border-purple-500/40 bg-purple-500/10" : "border-transparent hover:bg-slate-900"}`}>
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_META[t.status].cls}`} />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-200">{t.title}</span>
                  <button onClick={(e) => { e.stopPropagation(); deleteThread(t.id); }} className="hidden text-slate-600 hover:text-red-400 group-hover:block" title="Delete thread"><Trash2 size={13} /></button>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pl-4 text-[11px] text-slate-500">
                  <span className="rounded bg-slate-800 px-1 py-px">{t.model}</span>
                  <span className="capitalize">{t.mode}</span>
                  <span>·</span><span>{STATUS_META[t.status].label}</span>
                  {t.proposals.some((p) => p.status === "pending") && <span className="rounded bg-amber-500/15 px-1 text-amber-300">{t.proposals.filter((p) => p.status === "pending").length} approval</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-800/80 p-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500"><span>Onboarding</span><span>{onboarding.filter((o) => o.done).length}/{onboarding.length}</span></div>
            <div className="space-y-1.5">
              {onboarding.map((o) => (
                <div key={o.label} className="flex items-start gap-2 text-xs">
                  <span className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${o.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-700 text-transparent"}`}><Check size={10} /></span>
                  <span className={o.done ? "text-slate-500 line-through" : "text-slate-300"}>{o.label}</span>
                </div>
              ))}
            </div>
            {!state.threads.length && <button onClick={seedDemo} className="mt-3 w-full rounded-lg border border-purple-500/40 bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/20">▶ Load demo conversation</button>}
          </div>
        </aside>

        {/* ===== Center ===== */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#07090d]">
          {view === "chat" && (
            !active ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 shadow-[0_0_50px_rgba(124,58,237,0.35)]"><Terminal className="text-white" size={30} /></div>
                <h1 className="text-2xl font-bold text-white">All your AI models. One control plane.</h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">T3-grade parallel threads and approvals, Nod-grade memory, schedules and an agent workspace — for chat, image, voice and music models, local-first. No account, no server: everything on this page lives in your browser.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button onClick={() => newThread()} className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white">Start a thread</button>
                  <button onClick={seedDemo} className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium hover:bg-slate-900">Load demo conversation</button>
                  <button onClick={() => setView("settings")} className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium hover:bg-slate-900">Connect a real model</button>
                </div>
                <div className="mt-8 grid max-w-2xl grid-cols-1 gap-2 text-left sm:grid-cols-3">
                  {[["Parallel threads", "Each with its own model + permissions, streaming at once."], ["Approvals, not vibes", "Memory, notes and schedules only happen with your OK."], ["Inspectable memory", "Everything the agent knows is visible, editable, deletable."]].map(([t, d]) => (
                    <div key={t} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3"><div className="text-[13px] font-semibold text-slate-100">{t}</div><div className="mt-1 text-xs leading-relaxed text-slate-500">{d}</div></div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* thread header */}
                <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-800/80 px-4 py-2">
                  <input value={active.title} onChange={(e) => patchThread(active.id, (t) => ({ ...t, title: e.target.value }))} className="min-w-[140px] flex-1 bg-transparent text-sm font-semibold text-slate-100 outline-none" />
                  <span className={`flex items-center gap-1.5 rounded-full border border-slate-800 px-2 py-1 text-[11px] text-slate-400`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[active.status].cls}`} />{STATUS_META[active.status].label}</span>
                  <select value={active.provider} onChange={(e) => { const p = e.target.value as ProviderId; patchThread(active.id, (t) => ({ ...t, provider: p, model: modelsFor(state, p)[0] })); }} className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs outline-none">
                    {(Object.keys(PROVIDER_LABEL) as ProviderId[]).map((p) => <option key={p} value={p}>{PROVIDER_LABEL[p]}</option>)}
                  </select>
                  <select value={active.model} onChange={(e) => patchThread(active.id, (t) => ({ ...t, model: e.target.value }))} className="max-w-[190px] rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs outline-none">
                    {modelsFor(state, active.provider).map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <Btn onClick={() => { if (typeof window !== "undefined" && "speechSynthesis" in window) { const last = [...active.messages].reverse().find((m) => m.role === "assistant" && m.content); if (last) { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(last.content.replace(/[#*`>]/g, "").slice(0, 600))); showToast("Reading last reply aloud"); } } }} title="Read last reply aloud (Voice Studio)"><Volume2 size={14} /> Speak</Btn>
                </div>
                {/* messages */}
                <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                  <div className="mx-auto max-w-3xl space-y-5">
                    {active.messages.length === 0 && <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">Empty thread. Ask anything — or try <button className="text-purple-300 underline" onClick={() => setInput("remember that I prefer local models and full privacy")}>“remember that…”</button> to see an approval card, or <button className="text-purple-300 underline" onClick={() => setInput("Remind me every morning to review my agent tasks — schedule it")}>ask for a schedule</button>.</div>}
                    {active.messages.map((m) => (
                      <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${m.role === "user" ? "bg-blue-600/25 text-blue-300" : "bg-gradient-to-br from-blue-600 to-purple-600 text-white"}`}>{m.role === "user" ? "You" : "BB"}</div>
                        <div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 ${m.role === "user" ? "rounded-tr-sm bg-blue-600/15" : "rounded-tl-sm border border-slate-800/80 bg-slate-900/50"}`}>
                          {m.kind === "plan" && <div className="mb-2 inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300"><ShieldCheck size={11} /> Plan mode — nothing executed</div>}
                          {m.content ? <Markdown text={m.content} /> : <div className="flex items-center gap-2 py-1 text-sm text-slate-500"><Loader2 size={14} className="animate-spin" /> Thinking…</div>}
                          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-600">
                            <span>{fmtTime(m.createdAt)}</span>{m.model && <span>· {m.model}</span>}{typeof m.tokens === "number" && m.tokens > 0 && <span>· {m.tokens} tok</span>}
                            {m.role === "assistant" && m.content && <>
                              <button onClick={() => { navigator.clipboard?.writeText(m.content); showToast("Copied"); }} className="ml-1 hover:text-slate-300" title="Copy"><Copy size={12} /></button>
                              <button onClick={() => { const prev = [...active.messages].reverse().find((x) => x.role === "user"); if (prev) { patchThread(active.id, (t) => ({ ...t, messages: t.messages.filter((x) => x.id !== m.id) })); setTimeout(() => send(prev.content, { ...active, messages: active.messages.filter((x) => x.id !== m.id) }), 30); } }} className="hover:text-slate-300" title="Regenerate"><RefreshCw size={12} /></button>
                            </>}
                          </div>
                        </div>
                      </div>
                    ))}
                    {/* approval cards */}
                    {active.proposals.filter((p) => p.status === "pending").map((p) => <ApprovalCard key={p.id} p={p} onDecide={(d, edited) => decideProposal(active, p, d, edited)} />)}
                    {active.proposals.filter((p) => p.status !== "pending").slice(-3).map((p) => (
                      <div key={p.id} className="ml-11 flex items-center gap-2 text-xs text-slate-500"><span className={p.status === "denied" ? "text-red-400" : "text-emerald-400"}>{p.status === "denied" ? <X size={13} /> : <Check size={13} />}</span>{p.title} — {p.status}</div>
                    ))}
                  </div>
                </div>
                {/* composer */}
                <div className="shrink-0 border-t border-slate-800/80 bg-[#0a0d13] px-4 py-3">
                  <div className="mx-auto max-w-3xl">
                    {contextChips.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{contextChips.map((c) => <span key={c} className="flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200">{c}<button onClick={() => setContextChips(contextChips.filter((x) => x !== c))}><X size={11} /></button></span>)}</div>}
                    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/60 focus-within:border-purple-500/60">
                      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3}
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                        placeholder="Message this thread…  (Enter to send · try “remember that …” or “schedule a daily brief”)"
                        className="w-full resize-none bg-transparent px-3.5 pt-3 text-[15px] outline-none placeholder:text-slate-600" />
                      <div className="flex flex-wrap items-center gap-1.5 px-2.5 pb-2.5">
                        <div className="flex overflow-hidden rounded-lg border border-slate-700 text-[11px] font-semibold">
                          {(["plan", "ask", "auto"] as PermissionMode[]).map((mode) => (
                            <button key={mode} onClick={() => patchThread(active.id, (t) => ({ ...t, mode }))} title={mode === "plan" ? "Plan only — no actions" : mode === "ask" ? "Ask — approve every action" : "Auto — execute + log"} className={`px-2.5 py-1.5 capitalize ${active.mode === mode ? (mode === "auto" ? "bg-emerald-600 text-white" : mode === "ask" ? "bg-amber-500 text-black" : "bg-sky-600 text-white") : "bg-slate-900 text-slate-400 hover:text-slate-200"}`}>{mode}</button>
                          ))}
                        </div>
                        <select value={active.effort} onChange={(e) => patchThread(active.id, (t) => ({ ...t, effort: e.target.value as Thread["effort"] }))} className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] outline-none" title="Reasoning effort">
                          <option value="low">Effort: Low</option><option value="medium">Effort: Med</option><option value="high">Effort: High</option>
                        </select>
                        <button onClick={() => { const items = [...state.notes.map((n) => `Note: ${n.title}`), ...state.memories.map((m) => `Memory: ${m.text.slice(0, 30)}`)]; const nxt = items.find((i) => !contextChips.includes(i)); if (nxt) setContextChips([...contextChips, nxt]); else showToast("No more notes/memory to attach — create some first"); }} className="rounded-lg border border-slate-700 px-2 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800" title="Attach a workspace note or memory as context">+ Context</button>
                        <button onClick={() => setView("library")} className="rounded-lg border border-slate-700 px-2 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800">Prompts</button>
                        <VoiceDictate onText={(txt) => setInput((v) => (v ? v + " " : "") + txt)} />
                        <div className="ml-auto flex items-center gap-2">
                          <span className="hidden text-[11px] text-slate-600 sm:block">{estimateTokens(input)} tok</span>
                          {active.status === "working" ? (
                            <button onClick={() => stop(active.id)} className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-red-500"><Square size={13} /> Stop</button>
                          ) : (
                            <button onClick={() => send()} disabled={!input.trim()} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-40"><Send size={13} /> Send</button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-1.5 text-center text-[11px] text-slate-600">{PROVIDER_LABEL[active.provider]} · {active.model} · {active.mode === "plan" ? "Plan mode: replies only, zero side-effects" : active.mode === "ask" ? "Ask mode: side-effects need your approval" : "Auto mode: side-effects execute and are logged"} · stored only in this browser</div>
                  </div>
                </div>
              </>
            )
          )}

          {view === "plugins" && <PluginsView state={state} setState={setState} setView={setView} showToast={showToast} log={log} active={active} />}
          {view === "schedules" && <SchedulesView state={state} setState={setState} runTask={runTask} newThread={newThread} showToast={showToast} />}
          {view === "settings" && <SettingsView state={state} setState={setState} testOllama={testOllama} testOpenAI={testOpenAI} />}
          {view === "image" && <ImageStudio state={state} showToast={showToast} setState={setState} />}
          {view === "music" && <MusicStudio setState={setState} showToast={showToast} />}
          {view === "voice" && <VoiceStudio messages={active?.messages || []} onUseText={(t: string) => { setView("chat"); setInput(t); }} />}
          {view === "library" && <LibraryView onPick={(p: string) => { setView("chat"); setInput(p); if (!active) newThread(); }} />}
          {view === "summarizer" && <SummarizerView setState={setState} showToast={showToast} />}
          {view === "translator" && <TranslatorView sendToThread={(t: string) => { setView("chat"); setInput(t); if (!active) newThread(); }} />}
        </main>

        {/* ===== Right inspector ===== */}
        {inspectorOpen && (
          <aside className="hidden w-[330px] shrink-0 flex-col border-l border-slate-800/80 bg-[#090c11] lg:flex">
            <div className="flex shrink-0 flex-wrap gap-1 border-b border-slate-800/80 p-2">
              {([
                { id: "activity" as InspectorTab, label: "Activity", icon: <Activity size={13} /> },
                { id: "changes" as InspectorTab, label: "Changes", icon: <FileText size={13} /> },
                { id: "browser" as InspectorTab, label: "Browser", icon: <Globe size={13} /> },
                { id: "workspace" as InspectorTab, label: "Workspace", icon: <BookOpen size={13} /> },
                { id: "memory" as InspectorTab, label: "Memory", icon: <Brain size={13} /> },
                { id: "usage" as InspectorTab, label: "Usage", icon: <BarChart3 size={13} /> },
              ]).map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium ${tab === t.id ? "bg-purple-500/20 text-purple-200" : "text-slate-400 hover:bg-slate-900"}`}>{t.icon}{t.label}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {tab === "activity" && (
                <div className="space-y-2">
                  <SectionTitle>Per-turn timeline — this thread first</SectionTitle>
                  {state.activity.length === 0 && <Empty text="No activity yet. Send a message and every turn, action and provider call lands here." />}
                  {[...state.activity.filter((a) => !active || a.threadId === active.id), ...state.activity.filter((a) => active && a.threadId !== active.id)].slice(0, 60).map((a) => (
                    <div key={a.id} className="flex gap-2.5 text-xs">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.kind === "action" ? "bg-amber-400" : a.kind === "schedule" ? "bg-cyan-400" : a.kind === "provider" ? "bg-red-400" : "bg-purple-400"}`} />
                      <div className="min-w-0"><div className="text-slate-200">{a.label}</div>{a.detail && <div className="truncate text-slate-500">{a.detail}</div>}<div className="text-[10px] text-slate-600">{fmtDate(a.at)}</div></div>
                    </div>
                  ))}
                </div>
              )}
              {tab === "changes" && (
                <div className="space-y-3">
                  <SectionTitle>Checkpoints — what each turn changed</SectionTitle>
                  {state.changes.length === 0 && <Empty text="No checkpoints yet. Approve an action and its exact changes appear here, diff-style. Delete a checkpoint's items from their tabs to roll back." />}
                  {state.changes.map((c) => (
                    <div key={c.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5">
                      <div className="text-xs font-semibold text-slate-100">{c.summary}</div>
                      <div className="text-[10px] text-slate-600">{fmtDate(c.at)}</div>
                      <div className="mt-1.5 space-y-1">{c.added.map((a, i) => <div key={i} className="rounded bg-emerald-500/10 px-2 py-1 font-mono text-[11px] text-emerald-300">+ {a}</div>)}</div>
                    </div>
                  ))}
                </div>
              )}
              {tab === "browser" && (
                <div>
                  <SectionTitle>Shared browser preview</SectionTitle>
                  <div className="mb-2 flex gap-1.5">
                    <input value={browserUrl} onChange={(e) => setBrowserUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`); }} className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs outline-none" placeholder="https://…" />
                    <button onClick={() => setBrowserSrc(browserUrl.startsWith("http") ? browserUrl : `https://${browserUrl}`)} className="rounded-lg bg-slate-800 px-2.5 text-xs hover:bg-slate-700">Go</button>
                    <a href={browserSrc} target="_blank" rel="noreferrer" className="flex items-center rounded-lg bg-slate-800 px-2 text-xs hover:bg-slate-700" title="Open in new tab"><ExternalLink size={12} /></a>
                  </div>
                  <div className="overflow-hidden rounded-lg border border-slate-800">
                    <iframe title="BlackBox browser preview" src={browserSrc} className="h-[420px] w-full bg-white" sandbox="allow-scripts allow-same-origin allow-popups" />
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">Some sites block embedding (X-Frame-Options) — use the open-in-new-tab button for those. Agents propose pages here; you always see exactly what they see.</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{[["Example", "https://example.com"], ["Wikipedia", "https://en.wikipedia.org/wiki/Artificial_intelligence"], ["Hacker News", "https://news.ycombinator.com"]].map(([l, u]) => <button key={u} onClick={() => { setBrowserUrl(u); setBrowserSrc(u); }} className="rounded-full border border-slate-800 px-2 py-1 text-[11px] hover:bg-slate-900">{l}</button>)}</div>
                </div>
              )}
              {tab === "workspace" && <WorkspaceTab state={state} setState={setState} showToast={showToast} />}
              {tab === "memory" && <MemoryTab state={state} setState={setState} showToast={showToast} />}
              {tab === "usage" && (
                <div>
                  <SectionTitle>Usage — tokens, threads, providers</SectionTitle>
                  <div className="grid grid-cols-3 gap-2">
                    {[["In", usage.inT], ["Out", usage.outT], ["Messages", usage.msgs]].map(([l, v]) => <div key={l as string} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5 text-center"><div className="text-lg font-bold text-white">{v}</div><div className="text-[10px] uppercase tracking-wider text-slate-500">{l}</div></div>)}
                  </div>
                  <div className="mt-4 space-y-2">
                    {usage.perThread.length === 0 && <Empty text="No usage yet." />}
                    {usage.perThread.map((t, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-[11px]"><span className="max-w-[180px] truncate text-slate-300">{t.title}</span><span className="text-slate-500">{t.tok} tok · {t.provider}</span></div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500" style={{ width: `${usage.total ? Math.max(4, Math.round((t.tok / Math.max(1, usage.perThread.reduce((a, b) => Math.max(a, b.tok), 0))) * 100)) : 0}%` }} /></div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-[11px] leading-relaxed text-slate-500">Token counts are estimated locally (words × 1.33) for Demo threads and provider-reported/estimated for live ones. Demo mode costs $0 — always. Local Ollama costs your electricity, nothing else.</p>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* ===== Command palette ===== */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-[12vh]" onClick={() => setPaletteOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#0d1117] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3"><Command size={16} className="text-purple-300" /><input autoFocus value={paletteQ} onChange={(e) => setPaletteQ(e.target.value)} placeholder="Jump to a thread, tab, plugin, action…" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-600" /></div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {paletteItems.length === 0 && <div className="p-3 text-sm text-slate-500">Nothing matches.</div>}
              {paletteItems.slice(0, 14).map((item, i) => (
                <button key={i} onClick={() => { item.run(); setPaletteOpen(false); setPaletteQ(""); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-800"><span>{item.label}</span><span className="text-[11px] text-slate-500">{item.hint}</span></button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== Shortcuts ===== */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShortcutsOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0d1117] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-white">Keyboard shortcuts</h3><button onClick={() => setShortcutsOpen(false)}><X size={16} /></button></div>
            {[["Ctrl/⌘ K", "Command palette"], ["Ctrl/⌘ N", "New thread"], ["Enter", "Send message"], ["Shift+Enter", "New line in composer"], ["Esc", "Close dialogs"]].map(([k, d]) => <div key={k} className="flex justify-between py-1.5 text-sm"><span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-xs">{k}</span><span className="text-slate-400">{d}</span></div>)}
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-purple-500/40 bg-[#141126] px-4 py-2 text-sm text-purple-100 shadow-xl">{toast}</div>}
    </div>
  );
}

function Empty({ text }: { text: string }) { return <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs leading-relaxed text-slate-500">{text}</div>; }

function ApprovalCard({ p, onDecide }: { p: ActionProposal; onDecide: (d: "approve" | "deny" | "edit", edited?: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(p.payload);
  return (
    <div className="ml-11 rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-3.5">
      <div className="flex items-center gap-2 text-sm font-semibold text-amber-200"><ShieldCheck size={15} /> Approval needed — {p.title}</div>
      {editing ? <textarea value={val} onChange={(e) => setVal(e.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm outline-none" /> :
        <div className="mt-1.5 text-sm leading-relaxed text-slate-300">{p.detail}</div>}
      <div className="mt-3 flex gap-2">
        {editing ? <button onClick={() => onDecide("edit", val)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Approve edited</button> :
          <button onClick={() => onDecide("approve")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Approve</button>}
        <button onClick={() => setEditing((v) => !v)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-medium">{editing ? "Cancel edit" : "Edit"}</button>
        <button onClick={() => onDecide("deny")} className="rounded-lg border border-red-500/50 px-3 py-1.5 text-xs font-medium text-red-300">Deny</button>
      </div>
      <div className="mt-2 text-[11px] text-slate-500">Policy lives outside the prompt: the model can propose, only you can dispose. Denied actions are logged, never retried silently.</div>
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
  return <button onClick={start} title="Dictate (Web Speech API)" className={`rounded-lg border px-2 py-1.5 text-[11px] ${listening ? "border-red-500 bg-red-500/15 text-red-200" : "border-slate-700 text-slate-300 hover:bg-slate-800"}`}><span className="flex items-center gap-1"><Mic size={12} />{listening ? "Listening…" : "Dictate"}</span></button>;
}

function ViewShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5"><div className="mx-auto max-w-3xl"><h2 className="text-xl font-bold text-white">{title}</h2><p className="mb-5 mt-1 text-sm text-slate-400">{sub}</p>{children}</div></div>;
}
const inputCls = "w-full rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm outline-none placeholder:text-slate-600 focus:border-purple-500/50";
const cardCls = "rounded-xl border border-slate-800 bg-slate-900/40 p-4";

function PluginsView({ state, setState, setView, showToast, log, active }: any) {
  const viewFor: Record<string, View> = { "image-studio": "image", "voice-studio": "voice", "music-studio": "music", "prompt-library": "library", summarizer: "summarizer", translator: "translator" };
  return (
    <ViewShell title="Plugins" sub="Real, bundled, and honest: every plugin below does the thing it says, locally or through your own endpoint. Enable/disable is instant and persisted.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PLUGINS.map((pl) => {
          const on = state.enabledPlugins.includes(pl.id);
          return (
            <div key={pl.id} className={cardCls}>
              <div className="flex items-start justify-between gap-2"><div className="text-sm font-semibold text-slate-100">{pl.name}</div>
                <button onClick={() => { setState((s: AppState) => ({ ...s, enabledPlugins: on ? s.enabledPlugins.filter((x: string) => x !== pl.id) : [...s.enabledPlugins, pl.id] })); if (active) log(active.id, `Plugin ${on ? "disabled" : "enabled"}: ${pl.name}`, "system"); showToast(`${pl.name} ${on ? "disabled" : "enabled"}`); }} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-purple-600" : "bg-slate-700"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} /></button></div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{pl.description}</p>
              <button disabled={!on} onClick={() => setView(viewFor[pl.id] || "chat")} className="mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-40 hover:bg-slate-800">Open {pl.name}</button>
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
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <label>Every <input type="number" min={1} value={intervalMin} onChange={(e) => setIntervalMin(Math.max(1, Number(e.target.value)))} className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1" /> minutes</label>
            <span>or daily at</span>
            <input type="time" value={dailyTime} onChange={(e) => setDailyTime(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1" />
            {dailyTime && <span className="text-slate-500">(daily time sets a 24h interval; first run in 24h or use Run now)</span>}
            <button onClick={create} disabled={!prompt.trim()} className="ml-auto rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40">Create schedule</button>
          </div>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {state.tasks.length === 0 && <Empty text="No schedules yet. Morning briefs, inbox watches and recurring summaries live here." />}
        {state.tasks.map((t: ScheduledTask) => (
          <div key={t.id} className={`${cardCls} flex flex-wrap items-center gap-3`}>
            <div className="min-w-[220px] flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><CalendarClock size={14} className="text-cyan-300" />{t.title}<span className={`rounded px-1.5 py-0.5 text-[10px] ${t.enabled ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700/40 text-slate-400"}`}>{t.enabled ? "Active" : "Paused"}</span></div>
              <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{t.prompt}</div>
              <div className="mt-0.5 text-[11px] text-slate-600">Every {t.intervalMin} min · {t.runs} run(s){t.lastRun ? ` · last ${fmtDate(t.lastRun)}` : ""}{t.nextRun && t.enabled ? ` · next ${fmtDate(t.nextRun)}` : ""}</div>
            </div>
            <button onClick={() => runTask(t)} className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700"><Play size={12} /> Run now</button>
            <button onClick={() => setState((s: AppState) => ({ ...s, tasks: s.tasks.map((x: ScheduledTask) => x.id === t.id ? { ...x, enabled: !x.enabled, nextRun: Date.now() + x.intervalMin * 60_000 } : x) }))} className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">{t.enabled ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}</button>
            <button onClick={() => setState((s: AppState) => ({ ...s, tasks: s.tasks.filter((x: ScheduledTask) => x.id !== t.id) }))} className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-red-300 hover:bg-slate-700"><Trash2 size={12} /></button>
          </div>
        ))}
      </div>
      {!state.activeId && <button onClick={() => newThread()} className="mt-3 text-xs text-purple-300 underline">Create a thread first so runs have somewhere to land</button>}
    </ViewShell>
  );
}

function SettingsView({ state, setState, testOllama, testOpenAI }: any) {
  const set = (fn: (s: SettingsState) => SettingsState) => setState((s: AppState) => ({ ...s, settings: fn(s.settings) }));
  return (
    <ViewShell title="Settings — providers" sub="Keys live only in this browser's local storage and are sent only to the endpoint you type. There is no BlackBox account and no BlackBox server.">
      <div className="space-y-3">
        <div className={cardCls}>
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Cpu size={15} className="text-emerald-300" /> Ollama — truly local models</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">Run <code className="rounded bg-slate-800 px-1">ollama serve</code>, pull a model (<code className="rounded bg-slate-800 px-1">ollama pull llama3.1</code>), then test. Tip: start Ollama with <code className="rounded bg-slate-800 px-1">OLLAMA_ORIGINS=*</code> so this page may call it.</p>
          <div className="mt-3 flex gap-2"><input value={state.settings.ollamaUrl} onChange={(e) => set((x) => ({ ...x, ollamaUrl: e.target.value }))} className={inputCls} /><button onClick={testOllama} className="shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 text-xs font-semibold text-white">Test connection</button></div>
          <div className="mt-2 text-xs text-slate-400">Status: {state.settings.ollamaStatus}</div>
          {state.settings.ollamaModels.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{state.settings.ollamaModels.map((m: string) => <span key={m} className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px]">{m}</span>)}</div>}
        </div>
        <div className={cardCls}>
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Zap size={15} className="text-amber-300" /> OpenAI-compatible endpoint</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">OpenAI, OpenRouter, LM Studio, vLLM, llama.cpp server — anything that speaks <code className="rounded bg-slate-800 px-1">/chat/completions</code> and <code className="rounded bg-slate-800 px-1">/models</code>.</p>
          <div className="mt-3 space-y-2">
            <input value={state.settings.openaiUrl} onChange={(e) => set((x) => ({ ...x, openaiUrl: e.target.value }))} placeholder="Base URL, e.g. https://api.openai.com/v1" className={inputCls} />
            <input type="password" value={state.settings.openaiKey} onChange={(e) => set((x) => ({ ...x, openaiKey: e.target.value }))} placeholder="API key (stored locally only)" className={inputCls} />
            <button onClick={testOpenAI} className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white">Test connection</button>
            <div className="text-xs text-slate-400">Status: {state.settings.openaiStatus}</div>
            {state.settings.openaiModels.length > 0 && <div className="flex flex-wrap gap-1.5">{state.settings.openaiModels.slice(0, 24).map((m: string) => <span key={m} className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px]">{m}</span>)}</div>}
          </div>
        </div>
        <div className={cardCls}>
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles size={15} className="text-purple-300" /> Demo (offline) — always available</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">No server, no key, $0. Streams honest demo answers, runs the built-in summarizer and studios, and exercises approvals, memory and schedules so the whole app is testable anywhere.</p>
        </div>
        <div className={cardCls}>
          <div className="text-sm font-semibold text-white">Danger zone</div>
          <button onClick={() => { if (confirm("Erase ALL BlackBox data in this browser (threads, memory, notes, tasks, keys)?")) { localStorage.removeItem(LS_KEY); location.reload(); } }} className="mt-2 rounded-lg border border-red-500/50 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/10">Erase all local BlackBox data</button>
        </div>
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
  const field = (k: keyof typeof f, label: string) => <label key={k} className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></label>;
  return (
    <ViewShell title="Image Prompt Studio" sub="Build a production prompt field by field. Generation calls YOUR OpenAI-compatible /images/generations endpoint if configured — otherwise the finished prompt is the (honest) output.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{(["subject", "style", "lighting", "lens", "mood", "extras"] as const).map((k) => field(k, k))}</div>
      <div className={`${cardCls} mt-4`}><div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Finished prompt</div><div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{prompt}</div>
        <div className="mt-3 flex gap-2"><button onClick={() => { navigator.clipboard?.writeText(prompt); showToast("Prompt copied"); }} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">Copy prompt</button>
        <button onClick={generate} disabled={busy} className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Generating…" : "Generate with my endpoint"}</button>
        <button onClick={() => setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Image prompt — ${f.subject.slice(0, 30)}`, body: prompt, at: Date.now(), updatedAt: Date.now() }, ...s.notes] }))} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">Save to Workspace</button></div>
        {err && <div className="mt-2 text-xs text-amber-300">{err}</div>}
        {img && <img src={img} alt="Generated by your configured endpoint" className="mt-3 w-full rounded-lg border border-slate-700" />}
      </div>
    </ViewShell>
  );
}

function MusicStudio({ setState, showToast }: any) {
  const [f, setF] = useState({ idea: "Running models locally at 2am while the city sleeps", genre: "Alt-pop / electronic", mood: "Wistful but driving", tempo: "104", keySig: "A minor", vocal: "Close-mic, intimate" });
  const blueprint = buildSongBlueprint(f);
  const field = (k: keyof typeof f, label: string) => <label key={k} className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></label>;
  return (
    <ViewShell title="Music Studio — prompt to structure" sub="Honest by design: BlackBox v1 does not synthesize audio in the browser. It builds the complete song blueprint + generation prompt that music models (and humans) actually need.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{(["idea", "genre", "mood", "tempo", "keySig", "vocal"] as const).map((k) => field(k, k === "keySig" ? "Key" : k))}</div>
      <div className={`${cardCls} mt-4`}><Markdown text={blueprint} />
        <div className="mt-3 flex gap-2"><button onClick={() => { navigator.clipboard?.writeText(blueprint); showToast("Blueprint copied"); }} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">Copy blueprint</button>
        <button onClick={() => { setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Song — ${f.idea.slice(0, 34)}`, body: blueprint, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); showToast("Saved to Workspace"); }} className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white">Save to Workspace</button></div>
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
          <button onClick={() => speak(text)} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white"><Volume2 size={13} /> Speak it</button>
          <button onClick={() => window.speechSynthesis?.cancel()} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">Stop</button>
          {lastAssistant && <button onClick={() => speak(lastAssistant.content)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700">Read last reply</button>}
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
          <button key={p.title} onClick={() => onPick(p.prompt)} className={`${cardCls} text-left hover:border-purple-500/40`}>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-100">{p.title}</span><span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">{p.tag}</span></div>
            <div className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">{p.prompt}</div>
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
        <button onClick={() => setOut(summarizeText(text, 3))} disabled={text.trim().length < 80} className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40">Summarize locally</button>
        {out && <button onClick={() => { setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: `Summary — ${new Date().toLocaleDateString()}`, body: out, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); showToast("Summary saved to Workspace"); }} className="rounded-lg bg-slate-800 px-3 py-2 text-xs hover:bg-slate-700">Save summary to Workspace</button>}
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
        <span className="text-xs text-slate-400">Translate to</span>
        <select value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs outline-none">{langs.map((l) => <option key={l}>{l}</option>)}</select>
        <button disabled={!text.trim()} onClick={() => sendToThread(`Translate the following into ${to}. Give only the translation, then one line on any idiom you had to adapt:\n\n${text}`)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"><Languages size={13} /> Translate in a thread</button>
      </div>
    </ViewShell>
  );
}

function WorkspaceTab({ state, setState, showToast }: any) {
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [editing, setEditing] = useState<string | null>(null);
  return (
    <div>
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Workspace — the agent&apos;s own files</div>
      <div className="mb-3 space-y-2 rounded-lg border border-slate-800 p-2.5">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New note title" className={inputCls} />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder="Note body (markdown ok)" className={inputCls} />
        <button onClick={() => { if (!title.trim() && !body.trim()) return; if (editing) { setState((s: AppState) => ({ ...s, notes: s.notes.map((n: NoteItem) => n.id === editing ? { ...n, title: title || n.title, body, updatedAt: Date.now() } : n) })); setEditing(null); } else setState((s: AppState) => ({ ...s, notes: [{ id: uid(), title: title || "Untitled note", body, at: Date.now(), updatedAt: Date.now() }, ...s.notes] })); setTitle(""); setBody(""); showToast("Note saved"); }} className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700"><Save size={12} />{editing ? "Save changes" : "Create note"}</button>
      </div>
      {state.notes.length === 0 && <Empty text="No files yet. Notes, summaries, image prompts and song blueprints the agent creates all live here — visible and deletable." />}
      <div className="space-y-2">
        {state.notes.map((n: NoteItem) => (
          <div key={n.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5">
            <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-slate-100">{n.title}</span>
              <span className="flex shrink-0 gap-1"><button onClick={() => { setEditing(n.id); setTitle(n.title); setBody(n.body); }} className="text-[11px] text-purple-300 hover:underline">Edit</button><button onClick={() => setState((s: AppState) => ({ ...s, notes: s.notes.filter((x: NoteItem) => x.id !== n.id) }))} className="text-slate-500 hover:text-red-400"><Trash2 size={12} /></button></span></div>
            <div className="mt-1 line-clamp-3 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-400">{n.body}</div>
            <div className="mt-1 text-[10px] text-slate-600">{fmtDate(n.updatedAt)}</div>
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
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Memory — everything the agent knows</div>
      <p className="mb-3 text-[11px] leading-relaxed text-slate-500">No hidden profile. If it is not on this list, BlackBox does not “remember” it. Edit or delete anything, any time.</p>
      <div className="mb-3 flex gap-1.5">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a memory manually…" className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs outline-none" />
        <button onClick={() => { if (!draft.trim()) return; setState((s: AppState) => ({ ...s, memories: [{ id: uid(), text: draft.trim(), source: "Added manually", at: Date.now() }, ...s.memories] })); setDraft(""); showToast("Memory saved"); }} className="rounded-lg bg-slate-800 px-2.5 text-xs hover:bg-slate-700">Add</button>
      </div>
      {state.memories.length === 0 && <Empty text="No memories yet. Say “remember that …” in a thread and approve the card." />}
      <div className="space-y-2">
        {state.memories.map((m: MemoryItem) => (
          <div key={m.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5">
            {editId === m.id ? <>
              <textarea value={editVal} onChange={(e) => setEditVal(e.target.value)} rows={2} className="w-full rounded border border-slate-700 bg-slate-900 p-1.5 text-xs outline-none" />
              <button onClick={() => { setState((s: AppState) => ({ ...s, memories: s.memories.map((x: MemoryItem) => x.id === m.id ? { ...x, text: editVal } : x) })); setEditId(null); }} className="mt-1 rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">Save</button>
            </> : <>
              <div className="text-xs leading-relaxed text-slate-200">{m.text}</div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-600"><span>{m.source} · {fmtDate(m.at)}</span>
                <span className="flex gap-2"><button onClick={() => { setEditId(m.id); setEditVal(m.text); }} className="text-purple-300 hover:underline">Edit</button><button onClick={() => setState((s: AppState) => ({ ...s, memories: s.memories.filter((x: MemoryItem) => x.id !== m.id) }))} className="hover:text-red-400">Delete</button></span></div>
            </>}
          </div>
        ))}
      </div>
    </div>
  );
}
