import Link from "next/link";
import { getDemoBySlug } from "@/lib/demos-registry";
import { FadeDemo } from "@/components/demos/framer-motion/FadeDemo";
import { SlideDemo } from "@/components/demos/framer-motion/SlideDemo";
import { ScaleDemo } from "@/components/demos/framer-motion/ScaleDemo";
import { HoverDemo } from "@/components/demos/framer-motion/HoverDemo";
import { StaggerDemo } from "@/components/demos/framer-motion/StaggerDemo";
import { InteractiveDemo } from "@/components/demos/framer-motion/InteractiveDemo";
import { Badge } from "@/components/ui/badge";

export default function FramerMotionPage() {
  const demo = getDemoBySlug("framer-motion")!;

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
            title="Fade"
            description="Elementos aparecendo com opacidade — delay crescente entre cada caixa."
          >
            <FadeDemo />
          </DemoSection>

          <DemoSection
            title="Slide"
            description="Entrada deslizando de 4 direções com easing suave."
          >
            <SlideDemo />
          </DemoSection>

          <DemoSection
            title="Scale"
            description="Crescimento de escala com diferentes tipos de transição: spring, easeOut e spring bouncy."
          >
            <ScaleDemo />
          </DemoSection>

          <DemoSection
            title="Hover"
            description="Passe o mouse sobre os elementos para ver as animações."
          >
            <HoverDemo />
          </DemoSection>

          <DemoSection
            title="Stagger"
            description="Lista com elementos entrando em sequência usando staggerChildren."
          >
            <StaggerDemo />
          </DemoSection>

          <DemoSection
            title="Interativo"
            description="Selecione o tipo de animação e clique no botão para disparar entrada e saída com AnimatePresence."
          >
            <InteractiveDemo />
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
