import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  Book,
  Code,
  Puzzle,
  ArrowRight,
  Zap,
  GraduationCap
} from "lucide-react";
import Navbar from "@/components/layout/navbar";
import { DocPagination } from "@/components/docs/doc-pagination";
import { TableOfContents } from "@/components/docs/table-of-contents";
import { DocContent } from "@/components/docs/doc-content";
import { PageTransition } from "@/components/ui/page-transition";
import { docCategories, getDocBySlug, getAdjacentDocs, getAllDocSlugs } from "@/lib/docs";
import { DocSearch } from "@/components/docs/doc-search";
import { AGENT_TINTS, type AgentTint } from "@/lib/blackbox/harness";

/** Category colour names in lib/docs.ts → the v4 card-system tints in lib.
 *  Tints live on the icon tile only; actions keep the one accent. */
const CATEGORY_TINT: Record<string, AgentTint> = {
  blue: "sky",
  purple: "violet",
  cyan: "cyan",
  amber: "amber",
  green: "emerald",
};

// Required for the static export (output: "export"): pre-render the docs
// index (/docs, empty slug) plus every doc slug defined in lib/docs.ts.
export function generateStaticParams() {
  const slugs = Array.from(new Set(getAllDocSlugs()));
  return [{ slug: [] }, ...slugs.map((slug) => ({ slug: [slug] }))];
}

export default function DocsPage({ params }: { params: { slug?: string[] } }) {
  const slug = params.slug?.[0];

  // If a specific doc is requested but not found, show 404
  if (
    slug &&
    !docCategories.some((category) =>
      category.sections.some((section) => section.slug === slug)
    )
  ) {
    notFound();
  }

  // Get adjacent docs for pagination
  const adjacentDocs = slug ? getAdjacentDocs(slug) : { prev: null, next: null };
  
  // Get current doc and its category
  const currentDoc = slug ? getDocBySlug(slug) : null;

  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)", color: "var(--color-ink)" }}>
      <Navbar />

      <PageTransition>
        <div className="container mx-auto px-4" style={{ paddingTop: "var(--space-8)", paddingBottom: "var(--space-8)" }}>
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-12" style={{ gap: "var(--space-5)" }}>
              {/* Sidebar */}
              <div className="col-span-12 md:col-span-3">
                <div className="sticky top-24" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                  <DocSearch compact />

                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)" }}>
                    {docCategories.map((category, index) => (
                      <div key={index} style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                        <h3 style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--color-ink-muted)", margin: 0 }}>{category.title}</h3>
                        <ul style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)", listStyle: "none", margin: 0, padding: 0 }}>
                          {category.sections.map((section, i) => {
                            const active = slug === section.slug;
                            return (
                              <li key={i}>
                                <Link
                                  href={`/docs/${section.slug}`}
                                  className="bb-doc-hover"
                                  style={{
                                    display: "block",
                                    fontSize: 14,
                                    textDecoration: "none",
                                    padding: "var(--space-1) var(--space-2)",
                                    borderRadius: "var(--radius-sm)",
                                    color: active ? "var(--color-accent)" : "var(--color-ink-muted)",
                                    fontWeight: active ? 600 : 400,
                                    background: active ? "color-mix(in srgb, var(--color-accent) 10%, transparent)" : undefined,
                                  }}
                                >
                                  {section.title}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Content */}
              <div className="col-span-12 md:col-span-9">
                {!slug ? (
                  <>
                    <div style={{ textAlign: "center", marginBottom: "var(--space-7)" }}>
                      <h1 style={{ fontSize: 44, fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", marginBottom: "var(--space-3)" }}>
                        Documentation
                      </h1>
                      <p style={{ fontSize: 20, color: "var(--color-ink-muted)", margin: 0 }}>
                        Everything you need to build with BlackBox.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style={{ gap: "var(--space-4)" }}>
                      {docCategories.map((category, index) => {
                        const iconMap = { Book, Code, Puzzle, Zap, GraduationCap };
                        const IconComponent =
                          iconMap[category.icon as keyof typeof iconMap];
                        const tint = AGENT_TINTS[CATEGORY_TINT[category.color] ?? "violet"];

                        return (
                          <div
                            key={index}
                            className="lift"
                            style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-5)", boxShadow: "var(--shadow-card)", display: "flex", flexDirection: "column" }}
                          >
                            <div
                              style={{ background: tint.bg, color: tint.fg, width: 48, height: 48, borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "var(--space-4)" }}
                            >
                              {IconComponent && <IconComponent size={24} />}
                            </div>
                            <h3 style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink)", margin: "0 0 var(--space-2)" }}>
                              {category.title}
                            </h3>
                            <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--color-ink-muted)", margin: "0 0 var(--space-4)" }}>
                              {category.description}
                            </p>
                            <ul style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", listStyle: "none", margin: "0 0 var(--space-4)", padding: 0 }}>
                              {category.sections.slice(0, 3).map((section, i) => (
                                <li key={i} style={{ display: "flex", alignItems: "center", fontSize: 14 }}>
                                  <ChevronRight size={16} style={{ color: "var(--color-ink-muted)", marginRight: "var(--space-2)", flex: "none" }} />
                                  <Link
                                    href={`/docs/${section.slug}`}
                                    className="bb-doc-hover"
                                    style={{ color: "var(--color-ink-muted)", textDecoration: "none", borderRadius: "var(--radius-xs)", padding: "0 4px", marginLeft: -4 }}
                                  >
                                    {section.title}
                                  </Link>
                                </li>
                              ))}
                              {category.sections.length > 3 && (
                                <li style={{ fontSize: 14, color: "var(--color-ink-muted)", paddingLeft: "var(--space-4)" }}>
                                  +{category.sections.length - 3} more
                                </li>
                              )}
                            </ul>
                            <Link href={`/docs/${category.sections[0].slug}`} className="btn btn-secondary" style={{ width: "100%", marginTop: "auto" }}>
                                Start this guide
                                <ArrowRight className="ml-2 h-4 w-4" />
                              </Link>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2" style={{ marginTop: "var(--space-7)", gap: "var(--space-4)" }}>
                      <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
                        <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink)", margin: "0 0 var(--space-2)" }}>
                          Start running BlackBox
                        </h2>
                        <p style={{ color: "var(--color-ink-muted)", fontSize: 14.5, lineHeight: 1.65, margin: "0 0 var(--space-3)" }}>
                          The fastest way to learn BlackBox is to run it. The quick start takes you from opening the app to your first approved action.
                        </p>
                        <Link href="/docs/quick-start" className="btn btn-secondary" style={{ width: "100%" }}>
                          Start the quick start
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </div>

                      <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
                        <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink)", margin: "0 0 var(--space-2)" }}>Work in the open</h2>
                        <p style={{ color: "var(--color-ink-muted)", fontSize: 14.5, lineHeight: 1.65, margin: "0 0 var(--space-3)" }}>
                          BlackBox is built in public. Read the source, report what breaks, and ask for what you need — in the open.
                        </p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                          <a href="https://github.com/Disperse-ai/blackbox" target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ width: "100%" }}>
                            Open the GitHub repository
                          </a>
                          <a href="https://github.com/Disperse-ai/blackbox/issues" target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ width: "100%" }}>
                            Report an issue on GitHub
                          </a>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="lg:grid lg:grid-cols-4" style={{ gap: "var(--space-5)" }}>
                    <div className="lg:col-span-3">
                      {/* Breadcrumb */}
                      <div style={{ display: "flex", alignItems: "center", fontSize: 14, color: "var(--color-ink-muted)", marginBottom: "var(--space-4)" }}>
                        <Link href="/docs" className="bb-doc-hover" style={{ color: "var(--color-ink-muted)", textDecoration: "none", borderRadius: "var(--radius-xs)", padding: "0 4px", marginLeft: -4 }}>
                          Docs
                        </Link>
                        <ChevronRight size={16} style={{ margin: "0 var(--space-2)", flex: "none" }} />
                        {currentDoc && (
                          <>
                            <span>{currentDoc.category.title}</span>
                            <ChevronRight size={16} style={{ margin: "0 var(--space-2)", flex: "none" }} />
                            <span style={{ color: "var(--color-ink)" }}>{currentDoc.doc.title}</span>
                          </>
                        )}
                      </div>
                      
                      {/* Document Content */}
                      <DocContent slug={slug} />
                      
                      {/* Pagination */}
                      <DocPagination 
                        prevDoc={adjacentDocs.prev} 
                        nextDoc={adjacentDocs.next} 
                      />
                    </div>
                    
                    {/* Table of Contents - Desktop */}
                    <div className="hidden lg:block">
                      <div className="sticky top-24">
                        <TableOfContents />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
