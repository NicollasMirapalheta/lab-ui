export interface DemoConfig {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  status: "stable" | "wip" | "experimental";
  createdAt: string;
}
