"use client";

import { useEffect, useState } from "react";

interface Heading {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  className?: string;
}

/** v6 L4: token styling only — heading scan, IntersectionObserver active
 *  tracking and smooth-scroll behaviour are unchanged. */
export function TableOfContents({ className }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll("h2, h3, h4")).map(
      (element) => ({
        id: element.id,
        text: element.textContent || "",
        level: Number(element.tagName.substring(1)),
      }),
    );
    setHeadings(elements);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-100px 0px -80% 0px" },
    );

    elements.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      elements.forEach(({ id }) => {
        const element = document.getElementById(id);
        if (element) {
          observer.unobserve(element);
        }
      });
    };
  }, []);

  if (headings.length === 0) {
    return null;
  }

  return (
    <div
      className={className}
      style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}
    >
      <p
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "var(--color-ink)",
          margin: 0,
        }}
      >
        On This Page
      </p>
      <ul
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-1)",
          fontSize: 14,
          listStyle: "none",
          margin: 0,
          padding: 0,
        }}
      >
        {headings.map((heading) => {
          const active = activeId === heading.id;
          return (
            <li
              key={heading.id}
              style={{ paddingLeft: `${(heading.level - 2) * 12}px` }}
            >
              <a
                href={`#${heading.id}`}
                className="bb-doc-hover"
                style={{
                  display: "inline-block",
                  borderRadius: "var(--radius-xs)",
                  padding: "2px 6px",
                  marginLeft: -6,
                  textDecoration: "none",
                  color: active
                    ? "var(--color-accent)"
                    : "var(--color-ink-muted)",
                  fontWeight: active ? 600 : 400,
                }}
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector(`#${heading.id}`)?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                    inline: "nearest",
                  });
                }}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
