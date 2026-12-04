import type React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface DocPaginationProps {
  prevDoc?: {
    title: string;
    slug: string;
  } | null;
  nextDoc?: {
    title: string;
    slug: string;
  } | null;
}

const cardStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-2)",
  background: "var(--color-surface)",
  borderRadius: "var(--radius-lg)",
  boxShadow: "var(--shadow-card)",
  padding: "var(--space-3)",
  textDecoration: "none",
  flex: 1,
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  color: "var(--color-ink-muted)",
};

const titleStyle: React.CSSProperties = {
  fontSize: 14.5,
  fontWeight: 600,
  color: "var(--color-ink)",
};

/** Prev/next guide links as token cards (v6 L4): tonal surface, squircle
 *  radius, brand-tinted shadow, hover lift — no stock button chrome, no borders. */
export function DocPagination({ prevDoc, nextDoc }: DocPaginationProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: "var(--space-3)",
        marginTop: "var(--space-7)",
      }}
    >
      {prevDoc ? (
        <Link href={`/docs/${prevDoc.slug}`} className="lift" style={cardStyle}>
          <ArrowLeft size={16} style={{ color: "var(--color-accent)", flex: "none" }} />
          <span>
            <span style={{ ...labelStyle, display: "block" }}>Previous</span>
            <span style={titleStyle}>{prevDoc.title}</span>
          </span>
        </Link>
      ) : (
        <div style={{ flex: 1 }} />
      )}

      {nextDoc ? (
        <Link
          href={`/docs/${nextDoc.slug}`}
          className="lift"
          style={{ ...cardStyle, justifyContent: "flex-end", textAlign: "right" }}
        >
          <span>
            <span style={{ ...labelStyle, display: "block" }}>Next</span>
            <span style={titleStyle}>{nextDoc.title}</span>
          </span>
          <ArrowRight size={16} style={{ color: "var(--color-accent)", flex: "none" }} />
        </Link>
      ) : (
        <div style={{ flex: 1 }} />
      )}
    </div>
  );
}
