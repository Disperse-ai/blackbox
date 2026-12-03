"use client";
import React from "react";
import Link from "next/link";

export type BtnLevel = "primary" | "secondary" | "tertiary" | "ghost" | "link";
export type BtnSize = "sm" | "md" | "lg";

interface BBButtonProps {
  level?: BtnLevel;
  size?: BtnSize;
  danger?: boolean;
  loading?: boolean;
  disabled?: boolean;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
  type?: "button" | "submit";
  style?: React.CSSProperties;
  title?: string;
}

/** The guide §2.1 ladder as one component. All 6 states come from .btn CSS:
 *  default / hover / :focus-visible / active / disabled / loading (spinner
 *  replaces the label's leading icon slot; width is kept). */
export function BBButton({
  level = "secondary", size = "md", danger, loading, disabled, href,
  onClick, children, className = "", ariaLabel, type = "button", style, title,
}: BBButtonProps) {
  const cls = `btn btn-${level}${size !== "md" ? ` btn-${size}` : ""}${danger ? " btn-danger" : ""} ${className}`.trim();
  const content = (
    <>
      {loading && <span className="btn-spinner" aria-hidden="true" />}
      <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-2)" }}>{children}</span>
    </>
  );
  const isDisabled = disabled || loading;
  if (href && !isDisabled) {
    return (
      <Link href={href} className={cls} aria-label={ariaLabel} onClick={onClick} style={style} title={title}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={isDisabled} aria-busy={loading || undefined}
      aria-label={ariaLabel} onClick={onClick} style={style} title={title}>
      {content}
    </button>
  );
}
