import { BarChart3, PieChart } from "lucide-react";

import type { DashboardQueries } from "../hooks/use-dashboard-queries";
import { DashboardWidget } from "./dashboard-widget";
import { BarChartSkeleton, DonutChartSkeleton } from "./dashboard-skeletons";
import { PaymentsByMethodChart } from "./payments-by-method-chart";
import { RevenueChart } from "./revenue-chart";

type RevenueSectionProps = Pick<DashboardQueries, "revenueQuery" | "paymentsByMethodQuery">;

/** Money of the period: revenue series and payment methods. */
function RevenueSection({ revenueQuery, paymentsByMethodQuery }: RevenueSectionProps) {
  return (
    <section aria-label="Ingresos del periodo" className="grid gap-4 xl:grid-cols-3">
      <DashboardWidget
        title="Ingresos"
        description="Dinero cobrado frente a lo facturado."
        icon={BarChart3}
        query={revenueQuery}
        className="xl:col-span-2"
        errorFallback="No se pudo cargar la serie de ingresos."
        isEmpty={(series) => series.totals.payments === 0 && series.totals.salesTotal === 0}
        empty={{
          title: "Sin ventas en el periodo",
          description: "Prueba con otro periodo o registra la primera venta.",
          actionLabel: "Registrar venta",
          actionTo: "/ventas/nueva",
        }}
        skeleton={<BarChartSkeleton />}
      >
        {(series) => <RevenueChart series={series} />}
      </DashboardWidget>

      <DashboardWidget
        title="Métodos de pago"
        description="Cómo recibiste el dinero."
        icon={PieChart}
        query={paymentsByMethodQuery}
        errorFallback="No se pudo cargar la distribución de pagos."
        isEmpty={(payments) => payments.total <= 0}
        empty={{
          title: "Sin pagos registrados",
          description: "Cuando cobres ventas en este periodo, verás aquí su distribución.",
          actionLabel: "Ver ventas",
          actionTo: "/ventas",
        }}
        skeleton={<DonutChartSkeleton />}
      >
        {(payments) => <PaymentsByMethodChart payments={payments} />}
      </DashboardWidget>
    </section>
  );
}

export { RevenueSection };
