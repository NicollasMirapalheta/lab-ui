import { DemoConfig } from "@/types/demo";

export const demosRegistry: DemoConfig[] = [
  {
    slug: "framer-motion",
    title: "Framer Motion",
    description:
      "Showcase de animações com fade, slide, scale, hover, stagger e controles interativos.",
    tags: ["animação", "framer-motion", "interativo"],
    status: "stable",
    createdAt: "2026-02-26",
  },
  {
    slug: "hero-globe",
    title: "Hero Globe",
    description: "Seção hero com globo 3D interativo em Canvas, animações de entrada com Framer Motion e callouts responsivos.",
    tags: ["hero", "canvas", "3d", "framer-motion", "animação"],
    status: "wip",
    createdAt: "2026-02-26",
  },
  {
    slug: "interactive-globe",
    title: "Interactive Globe",
    description: "Globo mapa-múndi rotacionável com dados geográficos reais. Arraste para girar em qualquer eixo. Base extensível para marcadores.",
    tags: ["canvas", "d3", "geography", "3d", "interativo"],
    status: "wip",
    createdAt: "2026-02-26",
  },
  // Para adicionar um novo demo:
  // {
  //   slug: "meu-novo-demo",
  //   title: "Meu Novo Demo",
  //   description: "...",
  //   tags: ["tag1"],
  //   status: "wip",
  //   createdAt: "2026-03-01",
  // },
];

export function getDemoBySlug(slug: string): DemoConfig | undefined {
  return demosRegistry.find((d) => d.slug === slug);
}
