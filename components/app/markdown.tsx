"use client";
// Tiny, safe markdown renderer (headings, bold, italic, code blocks, lists, quotes, rules).
// No dangerouslySetInnerHTML: everything renders as React nodes.
import React from "react";

function inline(text: string, keyBase: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    const k = `${keyBase}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={k} className="font-semibold text-slate-100">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={k} className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em] text-cyan-300">{part.slice(1, -1)}</code>;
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
        <div key={key++} className="my-3 overflow-hidden rounded-lg border border-slate-800">
          {lang ? <div className="border-b border-slate-800 bg-slate-900 px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-slate-500">{lang}</div> : null}
          <pre className="overflow-x-auto bg-[#0b0f16] p-3 font-mono text-[13px] leading-relaxed text-slate-200">{code.join("\n")}</pre>
        </div>
      );
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const cls = level === 1 ? "text-lg" : level === 2 ? "text-base" : "text-sm";
      blocks.push(<div key={key++} className={`mb-2 mt-4 font-semibold text-slate-50 ${cls}`}>{inline(line.replace(/^#+\s/, ""), `h${key}`)}</div>);
      i++; continue;
    }
    if (/^\s*---\s*$/.test(line)) { blocks.push(<hr key={key++} className="my-4 border-slate-800" />); i++; continue; }
    if (/^>\s?/.test(line)) { blocks.push(<blockquote key={key++} className="my-2 border-l-2 border-purple-500/60 pl-3 text-slate-300">{inline(line.replace(/^>\s?/, ""), `q${key}`)}</blockquote>); i++; continue; }
    if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s/, "")); i++; }
      blocks.push(<ul key={key++} className="my-2 space-y-1.5 pl-1">{items.map((it, j) => <li key={j} className="flex gap-2 text-slate-200"><span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-purple-400" /><span>{inline(it, `li${key}-${j}`)}</span></li>)}</ul>);
      continue;
    }
    if (line.trim() === "") { i++; continue; }
    blocks.push(<p key={key++} className="my-1.5 leading-relaxed text-slate-200">{inline(line, `p${key}`)}</p>);
    i++;
  }
  return <div className="text-[15px]">{blocks}</div>;
}
