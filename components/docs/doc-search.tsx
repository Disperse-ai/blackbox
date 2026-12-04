"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { docCategories } from "@/lib/docs";

/**
 * Client-side docs search. Filters the section titles/categories defined in
 * lib/docs.ts and links straight to the matching doc page — no backend needed,
 * which keeps it working with the static export.
 * v6 L4: token styling only (surfaces, radii, accent) — behaviour unchanged.
 */
export function DocSearch({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return docCategories.flatMap((category) =>
      category.sections
        .filter(
          (section) =>
            section.title.toLowerCase().includes(q) ||
            category.title.toLowerCase().includes(q),
        )
        .map((section) => ({ section, category })),
    );
  }, [query]);

  return (
    <div style={{ position: "relative" }}>
      <Search
        size={compact ? 16 : 20}
        style={{
          position: "absolute",
          left: compact ? "var(--space-2)" : "var(--space-3)",
          top: "50%",
          transform: "translateY(-50%)",
          color: "var(--color-ink-muted)",
          pointerEvents: "none",
        }}
      />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={compact ? "Search docs..." : "Search documentation..."}
        aria-label="Search documentation"
        style={{
          width: "100%",
          height: compact ? "var(--btn-h-sm)" : "var(--btn-h-lg)",
          paddingLeft: compact ? 36 : 48,
          paddingRight: "var(--space-3)",
          borderRadius: compact ? "var(--radius-sm)" : 999,
          background: "var(--color-surface-2)",
          border: "1px solid var(--color-border)",
          color: "var(--color-ink)",
          fontFamily: "var(--font-sans)",
          fontSize: compact ? 14 : 15,
          outline: "none",
          transition:
            "border-color var(--motion-standard) var(--motion-ease)",
        }}
      />
      {query.trim() && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "100%",
            marginTop: "var(--space-2)",
            zIndex: 20,
            borderRadius: "var(--radius-md)",
            background: "var(--color-surface)",
            boxShadow: "var(--shadow-lift)",
            overflow: "hidden",
            textAlign: "left",
          }}
        >
          {results.length === 0 ? (
            <p
              style={{
                padding: "var(--space-2) var(--space-3)",
                fontSize: 14,
                color: "var(--color-ink-muted)",
                margin: 0,
              }}
            >
              No docs match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul
              style={{
                maxHeight: 256,
                overflowY: "auto",
                padding: "var(--space-1) 0",
                margin: 0,
                listStyle: "none",
              }}
            >
              {results.map(({ section, category }) => (
                <li key={`${category.title}-${section.slug}`}>
                  <Link
                    href={`/docs/${section.slug}`}
                    onClick={() => setQuery("")}
                    className="bb-doc-hover"
                    style={{
                      display: "block",
                      padding: "var(--space-2) var(--space-3)",
                      textDecoration: "none",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        fontSize: 14,
                        fontWeight: 500,
                        color: "var(--color-ink)",
                      }}
                    >
                      {section.title}
                    </span>
                    <span
                      style={{
                        display: "block",
                        fontSize: 12,
                        color: "var(--color-ink-muted)",
                      }}
                    >
                      {category.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
