import type { LucideIcon } from "lucide-react";
import { Dumbbell, Tags } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QuickLinkCard } from "@/shared/ui/molecules/quick-link-card";

type AdminSection = {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const adminSections: AdminSection[] = [
  {
    to: "/categorias",
    title: "Categorías",
    description: "Organiza los productos y servicios del gimnasio.",
    icon: Tags,
  },
  {
    to: "/rutinas",
    title: "Rutinas",
    description: "Administra el catálogo de rutinas de entrenamiento.",
    icon: Dumbbell,
  },
];

function Administration() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Administración"
        description="Gestiona los catálogos y la configuración operativa del sistema."
      />

      <section aria-labelledby="admin-sections-title" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="admin-sections-title"
            className="text-lg font-semibold tracking-tight"
          >
            Configuración del sistema
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Accede a los catálogos que alimentan la operación diaria.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {adminSections.map((section) => (
            <QuickLinkCard key={section.to} {...section} />
          ))}
        </div>
      </section>
    </div>
  );
}

export { Administration };
