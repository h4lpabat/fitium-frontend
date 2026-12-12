import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuthStore } from "@/features/auth";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { formatPersonName, isPersonNameParticle } from "@/shared/utils/display-text";

import { CatalogSection } from "../components/catalog-section";
import { CustomersSection } from "../components/customers-section";
import { DashboardFailureNotice } from "../components/dashboard-failure-notice";
import { DashboardSummarySection } from "../components/dashboard-summary-section";
import { DashboardToolbar } from "../components/dashboard-toolbar";
import { InventorySection } from "../components/inventory-section";
import { RevenueSection } from "../components/revenue-section";
import { useDashboardFilters } from "../hooks/use-dashboard-filters";
import { countFailedDashboardQueries, useDashboardQueries } from "../hooks/use-dashboard-queries";

const PAGE_DESCRIPTION =
  "Este es el pulso de tu gimnasio: dinero que entra, clientes, membresías e inventario.";

/** First name for the greeting; the full name when it starts with a particle ("De la Hoz"). */
function getGreetingName(userName: string | undefined): string {
  const formattedName = formatPersonName(userName);
  const firstWord = formattedName.split(" ")[0] ?? "";

  return isPersonNameParticle(firstWord) ? formattedName : firstWord;
}

/** "Hola, Ana." without doubling the dot of names that end in initials ("Hola, J.P."). */
function buildPageDescription(greetingName: string): string {
  if (!greetingName) return PAGE_DESCRIPTION;

  const greetingEnd = greetingName.endsWith(".") ? "" : ".";

  return `Hola, ${greetingName}${greetingEnd} ${PAGE_DESCRIPTION}`;
}

function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const greetingName = getGreetingName(user?.name);
  const { preset, setPreset, granularity, setGranularity, range } = useDashboardFilters();
  const queries = useDashboardQueries(range, granularity);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={buildPageDescription(greetingName)}
        action={
          <Button asChild>
            <Link to="/cajas">
              <Wallet />
              Ir a caja
            </Link>
          </Button>
        }
      />

      <DashboardToolbar
        preset={preset}
        onPresetChange={setPreset}
        granularity={granularity}
        onGranularityChange={setGranularity}
        range={range}
      />

      <DashboardFailureNotice failedSectionCount={countFailedDashboardQueries(queries)} />

      <DashboardSummarySection summaryQuery={queries.summaryQuery} />
      <RevenueSection
        revenueQuery={queries.revenueQuery}
        paymentsByMethodQuery={queries.paymentsByMethodQuery}
      />
      <CatalogSection
        topProductsQuery={queries.topProductsQuery}
        salesByCategoryQuery={queries.salesByCategoryQuery}
      />
      <CustomersSection
        newCustomersQuery={queries.newCustomersQuery}
        membershipsQuery={queries.membershipsQuery}
      />
      <InventorySection stockQuery={queries.stockQuery} />
    </div>
  );
}

export { Dashboard };
