import { demosRegistry } from "@/lib/demos-registry";
import { DemoCard } from "@/components/demo-card";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">
            Lab UI
          </h1>
          <p className="mt-3 text-lg text-slate-500">
            Laboratório de componentes e funcionalidades UI. Selecione um demo
            para explorar.
          </p>
          <div className="mt-4 flex items-center gap-3 text-sm text-slate-400">
            <span>
              {demosRegistry.length} demo
              {demosRegistry.length !== 1 ? "s" : ""} disponív
              {demosRegistry.length !== 1 ? "eis" : "el"}
            </span>
          </div>
        </div>

        {demosRegistry.length === 0 ? (
          <p className="py-20 text-center text-slate-400">
            Nenhum demo registrado ainda. Adicione entradas em{" "}
            <code className="rounded bg-slate-100 px-1 text-sm">
              src/lib/demos-registry.ts
            </code>
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {demosRegistry.map((demo) => (
              <DemoCard key={demo.slug} demo={demo} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
