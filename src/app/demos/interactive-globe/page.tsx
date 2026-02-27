import Link from "next/link";
import { getDemoBySlug } from "@/lib/demos-registry";
import { Badge } from "@/components/ui/badge";
import { InteractiveGlobe, DEFAULT_WAYPOINTS } from "@/components/demos/interactive-globe";
import type { AttackOrigin } from "@/components/demos/interactive-globe";

export default function InteractiveGlobePage() {
  const demo = getDemoBySlug("interactive-globe")!;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <nav className="mb-8 text-sm text-slate-400">
          <Link href="/" className="transition-colors hover:text-slate-700">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-slate-700">{demo.title}</span>
        </nav>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900">{demo.title}</h1>
          <p className="mt-2 text-slate-500">{demo.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {demo.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-10">
          <DemoSection
            title="Globo Interativo"
            description="Arraste com o mouse ou toque para girar livremente em qualquer eixo. Auto-rotação retoma ao soltar."
          >
            <div className="mx-auto h-140 w-full">
              <InteractiveGlobe  colors={{ seaFrom: "#2d5a7b", seaTo: "#0f1d2e", land: "#0d9e4d" }} />
            </div>
          </DemoSection>

          <DemoSection
            title="Com Marcadores"
            description="Instância demonstrando a prop markers[] — base para pinpoints geográficos customizáveis."
          >
            <div className="mx-auto h-140 w-full">
              <InteractiveGlobe
                waypoints={DEFAULT_WAYPOINTS}
                markers={[
                  { lat: -23.5505, lon: -46.6333, label: "São Paulo", color: "#22c55e" },
                  { lat: 40.7128, lon: -74.006, label: "New York", color: "#3b82f6" },
                  { lat: 48.8566, lon: 2.3522, label: "Paris", color: "#a855f7" },
                  { lat: 35.6762, lon: 139.6503, label: "Tokyo", color: "#f59e0b" },
                  { lat: -33.8688, lon: 151.2093, label: "Sydney", color: "#ec4899" },
                ]}
              />
            </div>
          </DemoSection>
          <DemoSection
            title="Live Attack Globe"
            description="Arcos curvos de great-circle com luz animada viajando da origem ao destino. Gire o globo para explorar as rotas de ataque. Arraste para rotacionar."
          >
            <div className="mx-auto h-140 w-full">
              <InteractiveGlobe
                mode="live-attack"
                waypoints={DEFAULT_WAYPOINTS}
                destination={{ lat: -15.78, lon: -47.93, label: "Brasília" }}
                attacks={[
                  { lat: 39.9042, lon: 116.4074, label: "Beijing", threatLevel: "critical", attackCount: 1420 },
                  { lat: 55.7558, lon: 37.6176, label: "Moscow", threatLevel: "critical", attackCount: 980 },
                  { lat: 37.5665, lon: 126.978, label: "Seoul", threatLevel: "high", attackCount: 540 },
                  { lat: 40.7128, lon: -74.006, label: "New York", threatLevel: "high", attackCount: 310 },
                  { lat: 51.5072, lon: -0.1276, label: "London", threatLevel: "medium", attackCount: 210 },
                  { lat: 48.8566, lon: 2.3522, label: "Paris", threatLevel: "medium", attackCount: 170 },
                  { lat: 1.3521, lon: 103.8198, label: "Singapore", threatLevel: "low", attackCount: 90 },
                  { lat: -33.8688, lon: 151.2093, label: "Sydney", threatLevel: "low", attackCount: 60 },
                ]}
              />
            </div>
          </DemoSection>
        </div>
      </div>
    </main>
  );
}

function DemoSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-800">{title}</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">{description}</p>
      {children}
    </section>
  );
}
