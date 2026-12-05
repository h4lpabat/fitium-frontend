import { Layers, Tag } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import type { Category } from "@/features/categories/types/category";

function CategoryStats({ categories }: { categories: Category[] }) {
  const activeCount = categories.filter((category) => category.status).length;

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Total de categorías"
        value={categories.length}
        hint="Categorías registradas"
        icon={Layers}
      />
      <StatCard
        label="Categorías activas"
        value={activeCount}
        hint="Disponibles en inventario"
        icon={Tag}
      />
      <StatCard
        label="Categorías inactivas"
        value={categories.length - activeCount}
        hint="Ocultas o pausadas"
        icon={Tag}
      />
    </section>
  );
}

export { CategoryStats };
