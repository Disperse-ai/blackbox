"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X, Zap } from "lucide-react";
import { BBButton } from "@/components/ui/bb-button";

/** Nav rule (§2.1): ZERO filled buttons. Ghost Sign in + tertiary CTA only. */
function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const links = [
    { label: "Features", href: "/#features" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Pricing", href: "/pricing" },
    { label: "Docs", href: "/docs" },
    { label: "Download", href: "/download" },
  ];
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 50, background: "rgba(10,11,14,0.85)", backdropFilter: "blur(12px)" }}>
      <nav style={{ maxWidth: 1200, margin: "0 auto", padding: "0 var(--space-3)", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }} aria-label="Main">
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", color: "var(--color-ink)", textDecoration: "none", fontWeight: 800, fontSize: 18 }}>
          <span style={{ width: 32, height: 32, borderRadius: "var(--radius-xs)", background: "var(--color-accent)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <Zap size={17} color="#fff" />
          </span>
          BlackBox
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }} className="hidden md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="btn btn-ghost btn-sm" style={{ fontWeight: 500 }}>{l.label}</Link>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
          <span className="hidden md:inline-flex"><BBButton level="ghost" href="/app">Sign in</BBButton></span>
          <span className="hidden md:inline-flex"><BBButton level="tertiary" href="/app">Launch BlackBox</BBButton></span>
          <button type="button" className="btn btn-ghost btn-sm md:hidden" aria-label={isOpen ? "Close menu" : "Open menu"} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} style={{ width: 44, padding: 0 }}>
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      {isOpen && (
        <div style={{ padding: "var(--space-2) var(--space-3) var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-1)" }} className="md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="btn btn-ghost" style={{ justifyContent: "flex-start" }} onClick={() => setIsOpen(false)}>{l.label}</Link>
          ))}
          <Link href="/app" className="btn btn-ghost" style={{ justifyContent: "flex-start" }} onClick={() => setIsOpen(false)}>Sign in</Link>
          <Link href="/app" className="btn btn-tertiary" style={{ justifyContent: "flex-start" }} onClick={() => setIsOpen(false)}>Launch BlackBox</Link>
        </div>
      )}
    </header>
  );
}

export default Navbar;
