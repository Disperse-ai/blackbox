import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.1),rgba(139,92,246,0)_50%)]"></div>

      <PageTransition>
        <div className="container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-12 gap-8">
              {/* Sidebar */}
              <div className="col-span-12 md:col-span-3">
                <div className="sticky top-24 space-y-6">
                  <DocSearch compact />

                  <div className="space-y-6">
                    {docCategories.map((category, index) => (
                      <div key={index} className="space-y-2">
                        <h3 className="font-medium text-sm uppercase tracking-wider text-muted-foreground">{category.title}</h3>
                        <ul className="space-y-1">
                          {category.sections.map((section, i) => (
                            <li key={i}>
                              <Link
                                href={`/docs/${section.slug}`}
                                className={`text-sm ${
                                  slug === section.slug
                                    ? "text-purple-400 font-medium"
                                    : "text-muted-foreground hover:text-foreground"
                                } transition-colors block py-1 px-2 rounded-md ${
                                  slug === section.slug ? "bg-purple-500/10" : ""
                                }`}
                              >
                                {section.title}
                              </Link>
                            </li>
                          ))}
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
                    <div className="text-center mb-16">
                      <h1 style={{ fontSize: 44, fontWeight: 300, letterSpacing: "-0.02em", color: "var(--color-ink)", marginBottom: "var(--space-3)" }}>
                        Documentation
                      </h1>
                      <p className="text-xl text-muted-foreground">
                        Everything you need to build with BlackBox.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                      {docCategories.map((category, index) => {
                        const iconMap = { Book, Code, Puzzle, Zap, GraduationCap };
                        const IconComponent =
                          iconMap[category.icon as keyof typeof iconMap];

                        return (
                          <div
                            key={index}
                            className={`bg-card/50 border border-border/50 rounded-xl p-8 hover:border-${category.color}-500/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.2)] transition-all duration-300`}
                          >
                            <div
                              className={`bg-${category.color}-500/10 text-${category.color}-400 w-12 h-12 rounded-lg flex items-center justify-center mb-6`}
                            >
                              {IconComponent && <IconComponent className="w-6 h-6" />}
                            </div>
                            <h3 className="text-xl font-semibold mb-2">
                              {category.title}
                            </h3>
                            <p className="text-muted-foreground mb-6">
                              {category.description}
                            </p>
                            <ul className="space-y-2 mb-6">
                              {category.sections.slice(0, 3).map((section, i) => (
                                <li key={i} className="flex items-center text-sm">
                                  <ChevronRight className="h-4 w-4 text-muted-foreground mr-2" />
                                  <Link
                                    href={`/docs/${section.slug}`}
                                    className="text-muted-foreground hover:text-foreground transition-colors"
                                  >
                                    {section.title}
                                  </Link>
                                </li>
                              ))}
                              {category.sections.length > 3 && (
                                <li className="text-sm text-muted-foreground pl-6">
                                  +{category.sections.length - 3} more
                                </li>
                              )}
                            </ul>
                            <Link href={`/docs/${category.sections[0].slug}`} className="btn btn-secondary" style={{ width: "100%" }}>
                                Start this guide
                                <ArrowRight className="ml-2 h-4 w-4" />
                              </Link>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)", boxShadow: "var(--shadow-card)" }}>
                        <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink)", margin: "0 0 var(--space-2)" }}>
                          Start running BlackBox
                        </h2>
                        <p style={{ color: "var(--color-ink-muted)", fontSize: 14.5, lineHeight: 1.65, margin: "0 0 var(--space-3)" }}>
                          The fastest way to learn BlackBox is to run it. The quick start takes you from opening the app to your first approved action.
                        </p>
                        <Link href="/docs/getting-started" className="btn btn-secondary" style={{ width: "100%" }}>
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
                  <div className="lg:grid lg:grid-cols-4 lg:gap-8">
                    <div className="lg:col-span-3">
                      {/* Breadcrumb */}
                      <div className="mb-6 flex items-center text-sm text-muted-foreground">
                        <Link href="/docs" className="hover:text-foreground transition-colors">
                          Docs
                        </Link>
                        <ChevronRight className="h-4 w-4 mx-2" />
                        {currentDoc && (
                          <>
                            <span className="text-muted-foreground">{currentDoc.category.title}</span>
                            <ChevronRight className="h-4 w-4 mx-2" />
                            <span className="text-foreground">{currentDoc.doc.title}</span>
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
