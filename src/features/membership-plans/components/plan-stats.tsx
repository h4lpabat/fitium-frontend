import { Layers, Tag } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";

import type { MembershipPlan } from "../types/membership-plan";

function PlanStats({ plans }: { plans: MembershipPlan[] }) {
  const activeCount = plans.filter((plan) => plan.status).length;

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Total de planes"
        value={plans.length}
        hint="Planes registrados"
        icon={Layers}
      />
      <StatCard
        label="Planes activos"
        value={activeCount}
        hint="Disponibles para vender"
        icon={Tag}
      />
      <StatCard
        label="Planes inactivos"
        value={plans.length - activeCount}
        hint="Ocultos o pausados"
        icon={Tag}
      />
    </section>
  );
}

export { PlanStats };
