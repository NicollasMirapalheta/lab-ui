import Link from "next/link";
import { getDemoBySlug } from "@/lib/demos-registry";
import { Badge } from "@/components/ui/badge";
import { HeroSection } from "@/components/demos/hero-globe/HeroSection";

export default function HeroGlobePage() {
  const demo = getDemoBySlug("hero-globe")!;

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <nav className="mb-8 text-sm text-slate-400">
          <Link href="/" className="transition-colors hover:text-slate-700">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-slate-700">{demo.title}</span>
        </nav>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900">{demo.title}</h1>
          <p className="mt-2 text-slate-500">{demo.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {demo.tags.map((tag) => (
              <Badge key={tag} variant="secondary">{tag}</Badge>
            ))}
          </div>
        </div>
      </div>

      {/* Full-width hero preview */}
      <div className="border-t border-slate-100">
        <HeroSection />
      </div>
    </main>
  );
}
