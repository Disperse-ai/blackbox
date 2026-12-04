// BlackBox v5 Providers — live model providers behind the local Vault.
//
// API keys live ONLY in the user's local Vault (localStorage on this
// machine). They are sent only to the endpoint for the provider they belong
// to, and are never logged here. Demo is the built-in offline provider and
// is labelled as such everywhere.

import { ProviderId } from "./engine";

export interface ProviderDef {
  id: ProviderId;
  name: string;
  kind: "demo" | "local" | "apikey" | "custom";
  baseUrl: string;
  keyLabel?: string;
  models: string[];
  note: string;
}

export const PROVIDER_DEFS: ProviderDef[] = [
  {
    id: "demo",
    name: "Demo (offline)",
    kind: "demo",
    baseUrl: "",
    models: ["blackbox-demo-1"],
    note: "Built-in offline provider. No network calls, no key — answers are generated locally by BlackBox's demo engine and are labelled as demo output.",
  },
  {
    id: "ollama",
    name: "Ollama",
    kind: "local",
    baseUrl: "http://localhost:11434",
    models: [],
    note: "Local models via Ollama on this machine. No API key. Model list is discovered from /api/tags — pull a model with `ollama pull <model>` first.",
  },
  {
    id: "openai",
    name: "OpenAI",
    kind: "apikey",
    baseUrl: "https://api.openai.com/v1",
    keyLabel: "OpenAI API key",
    models: ["gpt-5", "gpt-5-mini", "gpt-4.1", "gpt-4o"],
    note: "OpenAI API via your own key, stored only in the local Vault. Model list is refreshed from /models when you test the connection.",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    kind: "apikey",
    baseUrl: "https://api.anthropic.com/v1",
    keyLabel: "Anthropic API key",
    models: ["claude-sonnet-4-5", "claude-haiku-4-5", "claude-opus-4-5"],
    note: "Anthropic API via your own key, stored only in the local Vault. Browser calls require Anthropic's direct-browser-access header (anthropic-dangerous-direct-browser-access: true), which BlackBox sends; your key is exposed to this browser only, never to a BlackBox server (there is none).",
  },
  {
    id: "xai",
    name: "xAI (Grok)",
    kind: "apikey",
    baseUrl: "https://api.x.ai/v1",
    keyLabel: "xAI API key",
    models: ["grok-4", "grok-4-fast", "grok-3", "grok-3-mini"],
    note: "xAI Grok models via your own key, stored only in the local Vault. OpenAI-compatible API.",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    kind: "apikey",
    baseUrl: "https://openrouter.ai/api/v1",
    keyLabel: "OpenRouter API key",
    models: [
      "openai/gpt-5",
      "anthropic/claude-sonnet-4-5",
      "google/gemini-2.5-pro",
      "x-ai/grok-4",
      "meta-llama/llama-3.3-70b-instruct",
    ],
    note: "OpenRouter via your own key, stored only in the local Vault. One key routes to many providers; the full catalogue is refreshed from /models when you test the connection.",
  },
  {
    id: "custom",
    name: "Custom (OpenAI-compatible)",
    kind: "custom",
    baseUrl: "http://localhost:1234/v1",
    keyLabel: "API key (optional)",
    models: [],
    note: "Any OpenAI-compatible endpoint you point BlackBox at (LM Studio, vLLM, a hosted gateway…). Set your own base URL; models are discovered from /models when you test the connection. Key is optional for local servers.",
  },
];

export function providerDef(id: ProviderId): ProviderDef {
  return PROVIDER_DEFS.find((d) => d.id === id) ?? PROVIDER_DEFS[0];
}

export interface ProviderSettings {
  baseUrl: string;
  apiKey: string;
  models: string[];
  status: string;
}

export function defaultProviderSettings(): Record<string, ProviderSettings> {
  const out: Record<string, ProviderSettings> = {};
  for (const def of PROVIDER_DEFS) {
    out[def.id] = {
      baseUrl: def.baseUrl,
      apiKey: "",
      models: [...def.models],
      status:
        def.id === "demo"
          ? "Ready — built-in offline provider, no connection to test."
          : "Not tested yet.",
    };
  }
  return out;
}

function trimBase(baseUrl: string, fallback: string): string {
  const b = (baseUrl || "").trim().replace(/\/+$/, "");
  return b || fallback;
}

async function errorSnippet(res: Response): Promise<string> {
  try {
    const text = await res.text();
    return text ? ` — ${text.replace(/\s+/g, " ").trim().slice(0, 200)}` : "";
  } catch {
    return "";
  }
}

/**
 * REAL connection test. Returns an honest result — a failure is a failure,
 * with the HTTP status included. Never logs (or returns) the API key.
 */
export async function testProvider(
  id: ProviderId,
  s: ProviderSettings,
): Promise<{ ok: boolean; message: string; models: string[] }> {
  const def = providerDef(id);
  const fallbackModels = s.models && s.models.length ? s.models : [...def.models];

  if (id === "demo") {
    return {
      ok: true,
      message: "Demo provider is built in and offline — no network call was made and no model server is involved.",
      models: [...def.models],
    };
  }

  const base = trimBase(s.baseUrl, def.baseUrl);

  try {
    if (id === "ollama") {
      const res = await fetch(`${base}/api/tags`);
      if (!res.ok) {
        return {
          ok: false,
          message: `Ollama test failed: HTTP ${res.status} ${res.statusText} from ${base}/api/tags${await errorSnippet(res)}`,
          models: fallbackModels,
        };
      }
      const data = (await res.json()) as { models?: { name?: string }[] };
      const models = (data.models || []).map((m) => m.name).filter((x): x is string => !!x);
      return {
        ok: true,
        message: models.length
          ? `Connected to Ollama at ${base} — ${models.length} local model${models.length === 1 ? "" : "s"} found.`
          : `Connected to Ollama at ${base}, but no models are installed yet — run \`ollama pull <model>\` first.`,
        models,
      };
    }

    if (id === "anthropic") {
      if (!s.apiKey) {
        return { ok: false, message: "Anthropic test failed: no API key set. Add your key in the Vault first.", models: fallbackModels };
      }
      // Base URL already ends in /v1, so this is GET /v1/models.
      const res = await fetch(`${base}/models`, {
        headers: {
          "x-api-key": s.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
      });
      if (!res.ok) {
        return {
          ok: false,
          message: `Anthropic test failed: HTTP ${res.status} ${res.statusText} from ${base}/models${await errorSnippet(res)}`,
          models: fallbackModels,
        };
      }
      const data = (await res.json()) as { data?: { id?: string }[] };
      const models = (data.data || []).map((m) => m.id).filter((x): x is string => !!x);
      return {
        ok: true,
        message: `Connected to Anthropic — ${models.length || def.models.length} model${(models.length || def.models.length) === 1 ? "" : "s"} available.`,
        models: models.length ? models : [...def.models],
      };
    }

    // OpenAI-compatible: openai | xai | openrouter | custom
    const headers: Record<string, string> = {};
    if (s.apiKey) headers["Authorization"] = `Bearer ${s.apiKey}`;
    const res = await fetch(`${base}/models`, { headers });
    if (!res.ok) {
      return {
        ok: false,
        message: `${def.name} test failed: HTTP ${res.status} ${res.statusText} from ${base}/models${await errorSnippet(res)}`,
        models: fallbackModels,
      };
    }
    const data = (await res.json()) as { data?: { id?: string }[] };
    const models = (data.data || []).map((m) => m.id).filter((x): x is string => !!x);
    return {
      ok: true,
      message: models.length
        ? `Connected to ${def.name} at ${base} — ${models.length} model${models.length === 1 ? "" : "s"} available.`
        : `Connected to ${def.name} at ${base}, but /models returned no models.`,
      models: models.length ? models : fallbackModels,
    };
  } catch (err) {
    return {
      ok: false,
      message: `${def.name} test failed: could not reach ${base} — ${err instanceof Error ? err.message : String(err)}`,
      models: fallbackModels,
    };
  }
}

/** Read an SSE stream, invoking onData for each `data:` payload. */
async function readSSE(
  res: Response,
  onData: (payload: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!res.body) throw new Error("Provider response had no stream body.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    if (signal?.aborted) throw new Error("Request aborted.");
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line.startsWith("data:")) onData(line.slice(5).trim());
    }
  }
  const tail = buffer.trim();
  if (tail.startsWith("data:")) onData(tail.slice(5).trim());
}

/** Read an NDJSON stream (Ollama), invoking onLine for each JSON object. */
async function readNDJSON(
  res: Response,
  onLine: (obj: unknown) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!res.body) throw new Error("Provider response had no stream body.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const handle = (line: string) => {
    const t = line.trim();
    if (!t) return;
    try {
      onLine(JSON.parse(t));
    } catch {
      /* partial / keep-alive lines are ignored */
    }
  };
  for (;;) {
    if (signal?.aborted) throw new Error("Request aborted.");
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      handle(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 1);
    }
  }
  handle(buffer);
}

/**
 * Real streaming chat completion. Calls onToken for each chunk and resolves
 * with the full text. Throws on HTTP error, with the status in the message.
 * Never logs the API key.
 */
export async function streamChat(opts: {
  provider: ProviderId;
  baseUrl: string;
  apiKey?: string;
  model: string;
  messages: { role: string; content: string }[];
  temperature?: number;
  signal?: AbortSignal;
  onToken: (t: string) => void;
}): Promise<string> {
  const def = providerDef(opts.provider);
  const base = trimBase(opts.baseUrl, def.baseUrl);
  let full = "";
  const emit = (t: string) => {
    if (!t) return;
    full += t;
    opts.onToken(t);
  };

  if (opts.provider === "demo") {
    throw new Error("Demo provider has no streaming endpoint — it is the built-in offline provider; use demoResponse for demo turns.");
  }

  if (opts.provider === "ollama") {
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        stream: true,
        ...(opts.temperature !== undefined ? { options: { temperature: opts.temperature } } : {}),
      }),
      signal: opts.signal,
    });
    if (!res.ok) {
      throw new Error(`Ollama returned HTTP ${res.status} ${res.statusText}${await errorSnippet(res)}`);
    }
    await readNDJSON(
      res,
      (obj) => {
        const o = obj as { message?: { content?: string } };
        if (o.message?.content) emit(o.message.content);
      },
      opts.signal,
    );
    return full;
  }

  if (opts.provider === "anthropic") {
    if (!opts.apiKey) throw new Error("Anthropic requires an API key — add one in the Vault first.");
    // Anthropic takes system text in its own field, not as a message.
    const system = opts.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const messages = opts.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
    const res = await fetch(`${base}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": opts.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: opts.model,
        max_tokens: 4096,
        ...(system ? { system } : {}),
        messages,
        stream: true,
        ...(opts.temperature !== undefined ? { temperature: opts.temperature } : {}),
      }),
      signal: opts.signal,
    });
    if (!res.ok) {
      throw new Error(`Anthropic returned HTTP ${res.status} ${res.statusText}${await errorSnippet(res)}`);
    }
    await readSSE(
      res,
      (payload) => {
        if (!payload || payload === "[DONE]") return;
        try {
          const ev = JSON.parse(payload) as {
            type?: string;
            delta?: { type?: string; text?: string };
          };
          if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta" && ev.delta.text) {
            emit(ev.delta.text);
          }
        } catch {
          /* non-JSON SSE lines (pings etc.) are ignored */
        }
      },
      opts.signal,
    );
    return full;
  }

  // OpenAI-compatible: openai | xai | openrouter | custom
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (opts.apiKey) headers["Authorization"] = `Bearer ${opts.apiKey}`;
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      stream: true,
      ...(opts.temperature !== undefined ? { temperature: opts.temperature } : {}),
    }),
    signal: opts.signal,
  });
  if (!res.ok) {
    throw new Error(`${def.name} returned HTTP ${res.status} ${res.statusText}${await errorSnippet(res)}`);
  }
  await readSSE(
    res,
    (payload) => {
      if (!payload || payload === "[DONE]") return;
      try {
        const ev = JSON.parse(payload) as {
          choices?: { delta?: { content?: string } }[];
        };
        const content = ev.choices?.[0]?.delta?.content;
        if (typeof content === "string" && content) emit(content);
      } catch {
        /* non-JSON SSE lines are ignored */
      }
    },
    opts.signal,
  );
  return full;
}
