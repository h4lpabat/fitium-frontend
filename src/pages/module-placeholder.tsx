import type { LucideIcon } from "lucide-react";
import { ArrowLeft, Construction } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-view";
import { Button } from "@/components/ui";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
};

function ModulePlaceholder({
  title,
  description,
  icon = Construction,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-8">
      <PageHeader title={title} description={description} />

      <EmptyState
        icon={icon}
        title="Módulo en preparación"
        description="La navegación ya está disponible. El contenido de este módulo se incorporará en la próxima iteración."
        actions={
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft />
              Volver al dashboard
            </Link>
          </Button>
        }
      />
    </div>
  );
}

export { ModulePlaceholder };
