import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/shared/utils/format";

/** Formatted money as testing-library reads it (non-breaking spaces normalised). */
function money(amount: number): string {
  return formatCurrency(amount).replace(/\s/g, " ");
}

import {
  buildMembershipsOverview,
  buildNewCustomers,
  buildPaymentsByMethod,
  buildRevenueSeries,
  buildSalesByCategory,
  buildStockOverview,
  buildTopProducts,
} from "../test/dashboard-fixtures";
import { ChangeIndicator } from "./change-indicator";
import { MembershipsOverviewContent } from "./memberships-overview";
import { NewCustomersChart } from "./new-customers-chart";
import { PaymentsByMethodChart } from "./payments-by-method-chart";
import { SalesByCategoryChart, TopProductsChart } from "./product-rankings";
import { RevenueChart } from "./revenue-chart";
import { StockOverviewContent } from "./stock-overview";

describe("ChangeIndicator", () => {
  it("shows the signed change with its direction in text, not only color", () => {
    render(<ChangeIndicator value={-12.5} previousValue={8} zeroPreviousMessage="" />);

    expect(screen.getByText("-12,5 %")).toBeInTheDocument();
    expect(screen.getByText("vs. periodo anterior")).toBeInTheDocument();
  });

  it("when the previous period was 0 it says so instead of «no data»", () => {
    render(
      <ChangeIndicator
        value={null}
        previousValue={0}
        zeroPreviousMessage="Sin ventas en el periodo anterior para comparar"
      />,
    );

    expect(
      screen.getByText("Sin ventas en el periodo anterior para comparar"),
    ).toBeInTheDocument();
  });

  it("without a percentage and with previous activity it says there is no previous data", () => {
    render(<ChangeIndicator value={null} previousValue={5} zeroPreviousMessage="x" />);

    expect(screen.getByText("Sin datos del periodo anterior")).toBeInTheDocument();
  });
});

describe("StockOverviewContent", () => {
  it("counts the restock products that did not fit in the list (out of stock included)", () => {
    const lowStock = Array.from({ length: 6 }, (_, index) => ({
      id: `p-${index}`,
      name: `Producto ${index}`,
      stock: 0,
      price: 1_000,
      categoryName: "Bebidas",
    }));
    render(
      <StockOverviewContent
        stock={buildStockOverview({ outOfStockCount: 6, lowStockCount: 4, lowStock })}
      />,
    );

    expect(screen.getByText("Y 4 productos más por reponer.")).toBeInTheDocument();
    expect(screen.getAllByText("Agotado")).toHaveLength(6);
  });

  it("shows the inventory value and the low-stock threshold", () => {
    render(<StockOverviewContent stock={buildStockOverview()} />);

    expect(screen.getByText(money(4_500_000))).toBeInTheDocument();
    expect(screen.getByText("Stock bajo (1 a 5 unidades)")).toBeInTheDocument();
    expect(screen.queryByText(/más por reponer/)).not.toBeInTheDocument();
  });
});

describe("PaymentsByMethodChart", () => {
  it("hides the card row when nothing was paid by card and shows the amounts", () => {
    render(<PaymentsByMethodChart payments={buildPaymentsByMethod()} />);

    const methodList = screen.getByRole("list", { name: "Pagos por método" });
    expect(within(methodList).getAllByRole("listitem")).toHaveLength(2);
    expect(within(methodList).queryByText("Tarjeta")).not.toBeInTheDocument();
    expect(within(methodList).getByText("Efectivo").closest("li")).toHaveTextContent(
      money(900_000),
    );
    expect(screen.getByRole("img", { name: /Efectivo 81,82 %, Transferencia 18,18 %/ }))
      .toBeInTheDocument();
  });

  it("keeps historical card payments", () => {
    const payments = buildPaymentsByMethod({
      methods: [
        { method: "CASH", amount: 900_000, count: 5, percentage: 90 },
        { method: "CARD", amount: 100_000, count: 1, percentage: 10 },
        { method: "TRANSFER", amount: 0, count: 0, percentage: 0 },
      ],
    });
    render(<PaymentsByMethodChart payments={payments} />);

    expect(screen.getByText("Tarjeta").closest("li")).toHaveTextContent(money(100_000));
  });
});

describe("RevenueChart", () => {
  it("exposes the data as a table with human dates and money", () => {
    render(<RevenueChart series={buildRevenueSeries()} />);

    const table = screen.getByRole("table", { name: "Ingresos por día" });
    const firstRow = within(table).getByRole("row", { name: /12 de noviembre de 2026/ });
    expect(firstRow).toHaveTextContent(money(100_000));
    expect(firstRow).toHaveTextContent(money(150_000));
    expect(within(table).queryByText("2026-11-12")).not.toBeInTheDocument();
  });

  it("weekly series: the first bucket starts at the period start and partial buckets are explained", () => {
    render(
      <RevenueChart
        series={buildRevenueSeries({
          granularity: "week",
          points: [
            { date: "2026-11-09", payments: 10_000, salesTotal: 10_000, salesCount: 1 },
            { date: "2026-11-16", payments: 0, salesTotal: 0, salesCount: 0 },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole("rowheader", { name: "Semana desde el 12 de noviembre de 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/La primera y la última semana pueden estar incompletas/))
      .toBeInTheDocument();
  });
});

describe("RevenueChart caption", () => {
  it("formats the sales count with thousands separators", () => {
    render(
      <RevenueChart
        series={buildRevenueSeries({
          totals: { payments: 100_000, salesTotal: 150_000, salesCount: 1234 },
        })}
      />,
    );

    expect(screen.getByText("1.234 ventas")).toBeInTheDocument();
  });
});

describe("NewCustomersChart", () => {
  it("shows the total and an accessible table", () => {
    render(<NewCustomersChart series={buildNewCustomers()} />);

    expect(screen.getByRole("img", { name: /Clientes nuevos por día: 4 en total/ }))
      .toBeInTheDocument();
    expect(
      within(screen.getByRole("table", { name: "Clientes nuevos por día" })).getByRole("row", {
        name: /13 de noviembre de 2026 3/,
      }),
    ).toBeInTheDocument();
  });
});

describe("product rankings", () => {
  it("top products show units and revenue", () => {
    render(<TopProductsChart topProducts={buildTopProducts()} />);

    const productRow = screen.getByText("Proteína").closest("li");
    expect(productRow).toHaveTextContent("7 un.");
    expect(productRow).toHaveTextContent(money(350_000));
  });

  it("sales by category show revenue", () => {
    render(<SalesByCategoryChart salesByCategory={buildSalesByCategory()} />);

    expect(screen.getByText("Suplementos").closest("li")).toHaveTextContent(
      money(350_000),
    );
  });
});

describe("MembershipsOverviewContent", () => {
  it("labels the counts as customers with access, excluding renewed customers from expiring", () => {
    render(<MembershipsOverviewContent memberships={buildMembershipsOverview()} />);

    expect(screen.getByText("Clientes con membresía activa")).toBeInTheDocument();
    expect(screen.getByText("Clientes por vencer")).toBeInTheDocument();
    expect(
      screen.getByText("En los próximos 7 días, sin contar quienes ya renovaron"),
    ).toBeInTheDocument();
    expect(screen.getByText("Mensual").closest("li")).toHaveTextContent(money(400_000));
  });
});
