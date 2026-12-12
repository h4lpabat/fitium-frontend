import { CreditCard, Users } from "lucide-react";

import type { DashboardQueries } from "../hooks/use-dashboard-queries";
import { DashboardWidget } from "./dashboard-widget";
import { BarChartSkeleton, StatGridSkeleton } from "./dashboard-skeletons";
import { MembershipsOverviewContent } from "./memberships-overview";
import { NewCustomersChart } from "./new-customers-chart";

type CustomersSectionProps = Pick<DashboardQueries, "newCustomersQuery" | "membershipsQuery">;

/** Customer base: new customers and memberships. */
function CustomersSection({ newCustomersQuery, membershipsQuery }: CustomersSectionProps) {
  return (
    <section aria-label="Clientes y membresías" className="grid gap-4 lg:grid-cols-2">
      <DashboardWidget
        title="Clientes nuevos"
        description="Crecimiento de la base de clientes."
        icon={Users}
        query={newCustomersQuery}
        errorFallback="No se pudo cargar la serie de clientes nuevos."
        isEmpty={(series) => series.total === 0}
        empty={{
          title: "Sin clientes nuevos",
          description: "Las altas del periodo aparecerán en esta gráfica.",
          actionLabel: "Ver clientes",
          actionTo: "/clientes",
        }}
        skeleton={<BarChartSkeleton heightClass="h-36" />}
      >
        {(series) => <NewCustomersChart series={series} />}
      </DashboardWidget>

      <DashboardWidget
        title="Membresías"
        description="Estado del negocio recurrente."
        icon={CreditCard}
        query={membershipsQuery}
        errorFallback="No se pudo cargar el resumen de membresías."
        skeleton={<StatGridSkeleton />}
      >
        {(memberships) => <MembershipsOverviewContent memberships={memberships} />}
      </DashboardWidget>
    </section>
  );
}

export { CustomersSection };
