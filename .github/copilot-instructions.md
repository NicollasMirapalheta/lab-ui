# lab-ui — Instruções para o GitHub Copilot

## Sobre o projeto

Next.js 15 + Tailwind CSS + shadcn/ui. Laboratório modular de demos de UI.

## Como criar uma nova demo

Sempre seguir os 3 passos abaixo, nessa ordem.

### 1. Registrar em `src/lib/demos-registry.ts`

```ts
{
  slug: "meu-novo-demo",        // usado na URL: /demos/meu-novo-demo
  title: "Meu Novo Demo",
  description: "Descrição curta do que o demo mostra.",
  tags: ["tag1", "tag2"],
  status: "wip",                // "stable" | "wip" | "experimental"
  createdAt: "2026-03-01",      // formato YYYY-MM-DD
}
```

### 2. Criar componentes em `src/components/demos/{slug}/`

- Um arquivo `.tsx` por seção/conceito demonstrado
- Adicionar `"use client"` no topo se usar hooks ou eventos do browser
- Exportar como named export: `export function NomeDemo() { ... }`

### 3. Criar a página em `src/app/demos/{slug}/page.tsx`

```tsx
import Link from "next/link";
import { getDemoBySlug } from "@/lib/demos-registry";
import { Badge } from "@/components/ui/badge";
import { MeuComponente } from "@/components/demos/{slug}/MeuComponente";

export default function MeuNovoDemoPage() {
  const demo = getDemoBySlug("{slug}")!;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl px-6 py-12">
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

        <div className="space-y-10">
          <DemoSection title="Seção A" description="O que essa seção mostra.">
            <MeuComponente />
          </DemoSection>
        </div>
      </div>
    </main>
  );
}

function DemoSection({ title, description, children }: {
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
```

## Arquivos-chave

| Arquivo | Papel |
|---|---|
| `src/lib/demos-registry.ts` | Registro central de todas as demos |
| `src/types/demo.ts` | Interface `DemoConfig` |
| `src/app/page.tsx` | Homepage — lê o registry e renderiza os cards |
| `src/components/demo-card.tsx` | Card clicável da homepage |
| `src/app/demos/{slug}/page.tsx` | Rota de cada demo |
| `src/components/demos/{slug}/` | Componentes de cada demo |
| `src/components/ui/` | Componentes shadcn/ui (Badge, Card, Button…) |

## Status dos demos

| Valor | Cor no card | Uso |
|---|---|---|
| `stable` | verde | Demo completo e funcional |
| `wip` | amarelo | Em desenvolvimento |
| `experimental` | roxo | Prova de conceito |
