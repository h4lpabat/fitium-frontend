import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  buildMembershipsOverview,
  buildSalesByCategory,
  buildStockOverview,
  buildTopProducts,
} from "../test/dashboard-fixtures";
import { MembershipsOverviewContent } from "./memberships-overview";
import { SalesByCategoryChart, TopProductsChart } from "./product-rankings";
import { StockOverviewContent } from "./stock-overview";

describe("dashboard display names", () => {
  it("top products show names in sentence case word by word and keep intentionally mixed words", () => {
    render(
      <TopProductsChart
        topProducts={buildTopProducts({
          items: [
            { productId: "p1", name: "PROTEÍNA WHEY  10KG", quantity: 7, revenue: 350_000 },
            { productId: "p2", name: "Proteína ON Gold", quantity: 3, revenue: 150_000 },
            { productId: "p3", name: "Cuerda CrossFit", quantity: 2, revenue: 90_000 },
          ],
        })}
      />,
    );

    const ranking = screen.getByRole("list", { name: "Productos más vendidos" });
    expect(within(ranking).getByText("Proteína whey 10kg")).toBeInTheDocument();
    expect(within(ranking).getByText("Proteína on gold")).toBeInTheDocument();
    expect(within(ranking).getByText("Cuerda CrossFit")).toBeInTheDocument();
    expect(within(ranking).queryByText("PROTEÍNA WHEY  10KG")).not.toBeInTheDocument();
  });

  it("sales by category show formatted category names", () => {
    render(
      <SalesByCategoryChart
        salesByCategory={buildSalesByCategory({
          items: [
            { categoryId: "c1", name: "suplementos", quantity: 7, revenue: 350_000 },
            { categoryId: "c2", name: "CLASES DE CROSSFIT", quantity: 2, revenue: 80_000 },
          ],
        })}
      />,
    );

    const ranking = screen.getByRole("list", { name: "Ventas por categoría" });
    expect(within(ranking).getByText("Suplementos")).toBeInTheDocument();
    expect(within(ranking).getByText("Clases de CrossFit")).toBeInTheDocument();
  });

  it("revenue by plan shows formatted plan names and leaves mixed case unchanged", () => {
    render(
      <MembershipsOverviewContent
        memberships={buildMembershipsOverview({
          revenueByPlan: [
            { planId: "pl1", name: "PLAN MENSUAL", count: 5, revenue: 400_000 },
            { planId: "pl2", name: "PLAN VIP", count: 1, revenue: 200_000 },
            { planId: "pl3", name: "CrossFit", count: 2, revenue: 100_000 },
          ],
        })}
      />,
    );

    const plans = screen.getByRole("list", { name: "Ingresos por plan" });
    expect(within(plans).getByText("Plan mensual")).toBeInTheDocument();
    expect(within(plans).getByText("Plan VIP")).toBeInTheDocument();
    expect(within(plans).getByText("CrossFit")).toBeInTheDocument();
  });

  it("restock list shows formatted product and category names", () => {
    render(
      <StockOverviewContent
        stock={buildStockOverview({
          lowStock: [
            { id: "s1", name: "AGUA CRISTAL", stock: 0, price: 2_000, categoryName: "BEBIDAS" },
            { id: "s2", name: "barra de cereal", stock: 3, price: 5_000, categoryName: "snacks" },
          ],
        })}
      />,
    );

    const restockList = screen.getByRole("list", { name: "Productos por reponer" });
    expect(within(restockList).getByText("Agua cristal")).toBeInTheDocument();
    expect(within(restockList).getByText("Bebidas")).toBeInTheDocument();
    expect(within(restockList).getByText("Barra de cereal")).toBeInTheDocument();
    expect(within(restockList).getByText("Snacks")).toBeInTheDocument();
  });
});
