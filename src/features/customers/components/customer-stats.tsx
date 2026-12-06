import { UserCheck, UserX, Users } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import type { Customer } from "@/features/customers/types/customer";

function CustomerStats({ customers }: { customers: Customer[] }) {
  const activeCount = customers.filter((customer) => customer.status).length;

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Total de clientes"
        value={customers.length}
        hint="Clientes registrados"
        icon={Users}
      />
      <StatCard
        label="Clientes activos"
        value={activeCount}
        hint="Disponibles en la lista"
        icon={UserCheck}
      />
      <StatCard
        label="Clientes inactivos"
        value={customers.length - activeCount}
        hint="Ocultos o pausados"
        icon={UserX}
      />
    </section>
  );
}

export { CustomerStats };
