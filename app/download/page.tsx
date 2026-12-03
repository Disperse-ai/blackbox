import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Apple,
  Link as Linux,
  AppWindow as Windows,
  Github,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/layout/navbar";
import { PageTransition } from "@/components/ui/page-transition";

const platforms = [
  {
    name: "macOS",
    detail: "Intel & Apple Silicon",
    icon: Apple,
    iconClass: "bg-blue-500/10 text-blue-400",
    cardClass:
      "hover:border-blue-500/50 hover:shadow-[0_0_30px_rgba(56,189,248,0.2)]",
  },
  {
    name: "Windows",
    detail: "Windows 10/11 64-bit",
    icon: Windows,
    iconClass: "bg-purple-500/10 text-purple-400",
    cardClass:
      "hover:border-purple-500/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.2)]",
  },
  {
    name: "Linux",
    detail: "AppImage & .deb",
    icon: Linux,
    iconClass: "bg-cyan-500/10 text-cyan-400",
    cardClass:
      "hover:border-cyan-500/50 hover:shadow-[0_0_30px_rgba(34,211,238,0.2)]",
  },
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.1),rgba(56,189,248,0)_50%)]"></div>

      <PageTransition>
        <div className="container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <Badge className="mb-4 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors border-blue-500/20">
              Alpha Release Coming Soon
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400">
              Download BlackBox
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              BlackBox is currently in alpha — there are no public installers
              yet. When the alpha ships it will be available for macOS,
              Windows, and Linux from this page. Until then, follow the project
              on GitHub and get set up with the docs.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {platforms.map((platform) => (
                <div
                  key={platform.name}
                  className={`bg-card/50 border border-border/50 rounded-xl p-8 transition-all duration-300 ${platform.cardClass}`}
                >
                  <div
                    className={`${platform.iconClass} w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6`}
                  >
                    <platform.icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-semibold mb-4">{platform.name}</h3>
                  <p className="text-muted-foreground mb-6">{platform.detail}</p>
                  <Button disabled className="w-full opacity-70">
                    Alpha Coming Soon
                  </Button>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="https://github.com/Disperse-ai/blackbox"
                target="_blank"
                rel="noreferrer"
              >
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium"
                >
                  <Github className="mr-2 h-5 w-5" />
                  Follow on GitHub
                </Button>
              </a>
              <Link href="/docs/quick-start">
                <Button size="lg" variant="outline">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Read the Quick Start
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="mt-16 p-8 bg-card/50 border border-border/50 rounded-xl text-left">
              <h2 className="text-2xl font-semibold mb-4 text-center">
                System Requirements
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="font-medium mb-2">Minimum</h3>
                  <ul className="text-muted-foreground space-y-2">
                    <li>8GB RAM</li>
                    <li>4-core CPU</li>
                    <li>2GB free storage</li>
                    <li>OpenGL 3.3+</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-medium mb-2">Recommended</h3>
                  <ul className="text-muted-foreground space-y-2">
                    <li>16GB RAM</li>
                    <li>8-core CPU</li>
                    <li>NVIDIA GPU (8GB+ VRAM)</li>
                    <li>10GB free storage</li>
                  </ul>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-6 text-center">
                Model size is the biggest factor: larger models need more RAM
                and VRAM than the base app. See the{" "}
                <Link href="/docs/installation" className="underline hover:text-foreground">
                  installation guide
                </Link>{" "}
                for details.
              </p>
            </div>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
