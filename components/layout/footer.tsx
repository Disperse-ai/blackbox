import Link from "next/link";
import { Terminal, Github } from "lucide-react";

const GITHUB_URL = "https://github.com/Disperse-ai/blackbox";

export default function Footer() {
  return (
    <footer className="bg-card/20 border-t border-border/20 py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center space-x-2 mb-4">
              <Terminal className="h-6 w-6 text-primary" />
              <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-400">
                BlackBox
              </span>
            </Link>
            <p className="text-muted-foreground text-sm mb-4">
              Run all your local AI models from one beautiful interface.
            </p>
            <div className="flex space-x-4">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Github className="h-5 w-5" />
                <span className="sr-only">GitHub</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Product</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/#features" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/download" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Download
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Resources</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/docs" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="/docs/installation" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Installation
                </Link>
              </li>
              <li>
                <Link href="/docs/quick-start" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Quick Start
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Project</h3>
            <ul className="space-y-2">
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  GitHub Repository
                </a>
              </li>
              <li>
                <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noreferrer" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Report an Issue
                </a>
              </li>
              <li>
                <Link href="/docs/building-a-chatbot" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Tutorials
                </Link>
              </li>
              <li>
                <Link href="/docs/plugin-architecture" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
                  Plugin Development
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/20 flex flex-col md:flex-row justify-between items-center">
          <p className="text-muted-foreground text-sm mb-4 md:mb-0">
            © 2025 BlackBox. All rights reserved.
          </p>
          <p className="text-muted-foreground text-sm">
            Local-first AI — your models, your machine, your data.
          </p>
        </div>
      </div>
    </footer>
  );
}
