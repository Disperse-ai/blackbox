"use client";
// Tiny, safe markdown renderer (headings, bold, italic, code blocks, lists, quotes, rules).
// No dangerouslySetInnerHTML: everything renders as React nodes.
import React from "react";

function inline(text: string, keyBase: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    const k = `${keyBase}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={k} className="font-semibold" style={{ color: "var(--bb-text)" }}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={k} className="sq-sm surface-3 px-1.5 py-0.5 font-mono text-[0.85em]" style={{ color: "var(--bb-text)" }}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={k}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={k}>{part}</React.Fragment>;
  });
}

export default function Markdown({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split("\n");
  let i = 0; let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3);
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) { code.push(lines[i]); i++; }
      i++;
      blocks.push(
        <div key={key++} className="sq-md surface-2 my-3 overflow-hidden">
          {lang ? <div className="surface-3 px-3 py-1 font-mono text-[11px] uppercase tracking-wide" style={{ color: "var(--bb-text-3)" }}>{lang}</div> : null}
          <pre className="surface-1 overflow-x-auto p-3 font-mono text-[13px] leading-relaxed" style={{ color: "var(--bb-text)" }}>{code.join("\n")}</pre>
        </div>
      );
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const cls = level === 1 ? "text-lg" : level === 2 ? "text-base" : "text-sm";
      blocks.push(<div key={key++} className={`mb-2 mt-4 font-semibold ${cls}`} style={{ color: "var(--bb-text)" }}>{inline(line.replace(/^#+\s/, ""), `h${key}`)}</div>);
      i++; continue;
    }
    if (/^\s*---\s*$/.test(line)) { blocks.push(<hr key={key++} className="my-4" style={{ borderColor: "var(--bb-surface-4)" }} />); i++; continue; }
    if (/^>\s?/.test(line)) { blocks.push(<blockquote key={key++} className="my-2 border-l-2 pl-3" style={{ borderColor: "var(--bb-accent)", color: "var(--bb-text-2)" }}>{inline(line.replace(/^>\s?/, ""), `q${key}`)}</blockquote>); i++; continue; }
    if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s/, "")); i++; }
      blocks.push(<ul key={key++} className="my-2 space-y-1.5 pl-1">{items.map((it, j) => <li key={j} className="flex gap-2" style={{ color: "var(--bb-text)" }}><span className="mt-[9px] h-1 w-1 shrink-0 rounded-full" style={{ background: "var(--bb-accent)" }} /><span>{inline(it, `li${key}-${j}`)}</span></li>)}</ul>);
      continue;
    }
    if (line.trim() === "") { i++; continue; }
    blocks.push(<p key={key++} className="my-1.5 leading-relaxed" style={{ color: "var(--bb-text)" }}>{inline(line, `p${key}`)}</p>);
    i++;
  }
  return <div className="text-[15px]">{blocks}</div>;
}
