// BlackBox v5 Relay export — agent configs in a Relay-ready shape.
//
// Relay is Adam's agent platform ("Discord for agents"). There is no Relay
// agent-import API yet, so this module only produces/consumes a portable
// JSON document — no Relay API is called.

import { uid } from "./engine";
import { AgentProfile, BoxDef, normalizeAgent } from "./harness";

/**
 * Serialize an agent (and optionally its box) as pretty, Relay-ready JSON.
 *
 * Agents hold NO secrets: provider API keys live only in the local Vault,
 * never on an AgentProfile — so nothing sensitive is included here and
 * nothing needs to be stripped.
 */
export function exportAgentConfig(agent: AgentProfile, box?: BoxDef | null): string {
  const doc = {
    kind: "blackbox.agent",
    version: 1,
    exportedAt: new Date().toISOString(),
    agent: { ...agent },
    box: box ? { id: box.id, name: box.name, kind: box.kind } : null,
    relay: {
      ready: true,
      note: "Import into Relay when its agent-import lands; no Relay API is called.",
    },
  };
  return JSON.stringify(doc, null, 2);
}

/**
 * Parse a document produced by exportAgentConfig back into an AgentProfile.
 * Returns null for anything that is not a valid blackbox.agent document.
 * The imported agent always gets a NEW id and is marked custom, so an
 * import never overwrites an existing agent.
 */
export function importAgentConfig(json: string): AgentProfile | null {
  try {
    const parsed = JSON.parse(json) as {
      kind?: unknown;
      agent?: unknown;
    };
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.kind !== "blackbox.agent") return null;
    const raw = parsed.agent;
    if (!raw || typeof raw !== "object") return null;
    const candidate = raw as Partial<AgentProfile>;
    if (typeof candidate.name !== "string" || !candidate.name.trim()) return null;
    const agent = normalizeAgent({
      ...(candidate as AgentProfile),
      id: uid(),
      custom: true,
    });
    return agent;
  } catch {
    return null;
  }
}
