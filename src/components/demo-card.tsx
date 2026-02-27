import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DemoConfig } from "@/types/demo";

const statusColors: Record<DemoConfig["status"], string> = {
  stable: "bg-green-500/10 text-green-700 border-green-500/20",
  wip: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
  experimental: "bg-purple-500/10 text-purple-700 border-purple-500/20",
};

const statusLabels: Record<DemoConfig["status"], string> = {
  stable: "Estável",
  wip: "Em desenvolvimento",
  experimental: "Experimental",
};

interface DemoCardProps {
  demo: DemoConfig;
}

export function DemoCard({ demo }: DemoCardProps) {
  return (
    <Link href={`/demos/${demo.slug}`} className="group block">
      <Card className="h-full transition-all duration-200 hover:shadow-md hover:border-slate-300 group-hover:-translate-y-0.5">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg">{demo.title}</CardTitle>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[demo.status]}`}
            >
              {statusLabels[demo.status]}
            </span>
          </div>
          <CardDescription>{demo.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {demo.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Criado em{" "}
            {new Date(demo.createdAt).toLocaleDateString("pt-BR")}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
