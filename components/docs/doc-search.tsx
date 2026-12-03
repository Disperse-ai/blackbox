"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { docCategories } from "@/lib/docs";

/**
 * Client-side docs search. Filters the section titles/categories defined in
 * lib/docs.ts and links straight to the matching doc page — no backend needed,
 * which keeps it working with the static export.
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
    <div className="relative">
      <Search
        className={`absolute left-3 ${
          compact ? "top-2.5 h-4 w-4" : "top-3.5 left-4 h-5 w-5"
        } text-muted-foreground`}
      />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={compact ? "Search docs..." : "Search documentation..."}
        aria-label="Search documentation"
        className={
          compact
            ? "w-full h-9 pl-9 pr-4 rounded-md bg-card/50 border border-border/50 focus:border-purple-500/50 focus:ring focus:ring-purple-500/20 transition-all duration-300 text-sm"
            : "w-full h-12 pl-12 pr-4 rounded-full bg-card/50 border border-border/50 focus:border-purple-500/50 focus:ring focus:ring-purple-500/20 transition-all duration-300"
        }
      />
      {query.trim() && (
        <div className="absolute left-0 right-0 top-full mt-2 z-20 rounded-xl border border-border/50 bg-card shadow-lg overflow-hidden text-left">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">
              No docs match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="max-h-64 overflow-y-auto py-2">
              {results.map(({ section, category }) => (
                <li key={`${category.title}-${section.slug}`}>
                  <Link
                    href={`/docs/${section.slug}`}
                    onClick={() => setQuery("")}
                    className="block px-4 py-2 hover:bg-purple-500/10 transition-colors"
                  >
                    <span className="block text-sm font-medium">
                      {section.title}
                    </span>
                    <span className="block text-xs text-muted-foreground">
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
