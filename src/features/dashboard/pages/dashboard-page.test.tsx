import { onlineManager } from "@tanstack/react-query";
import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OFFLINE_MESSAGE } from "@/shared/api/http";
import { renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import { dashboardApiMock, resolveEveryWidget } from "../test/dashboard-api-mock";
import {
  buildRevenueSeries,
  buildStockOverview,
  buildSummary,
} from "../test/dashboard-fixtures";
import { Dashboard } from "./dashboard-page";

vi.mock("@/features/dashboard/api/dashboard.api", async () => {
  const { dashboardApiMock: mocks } = await import("../test/dashboard-api-mock");
  return mocks;
});

function money(amount: number): string {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function never<T>() {
  return new Promise<T>(() => {});
}

// 10:00 in Bogota on 2026-12-11.
const MORNING_IN_BOGOTA = new Date("2026-12-11T15:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers({ now: MORNING_IN_BOGOTA, shouldAdvanceTime: true });
  for (const mock of Object.values(dashboardApiMock)) mock.mockReset();
  resolveEveryWidget();
});

afterEach(() => {
  vi.useRealTimers();
  onlineManager.setOnline(true);
});

describe("Dashboard page", () => {
  it("shows the KPIs and every widget with money values", async () => {
    renderWithProviders(<Dashboard />);

    const kpis = await screen.findByRole("region", { name: "Indicadores del periodo" });
    expect(within(kpis).getByText("Dinero cobrado").closest("div.rounded-2xl")).toHaveTextContent(
      money(1_500_000),
    );
    expect(await screen.findByRole("table", { name: "Ingresos por día" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Pagos por método" })).toBeInTheDocument();
    expect(screen.getByText("Proteína")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Productos por reponer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Membresías" })).toBeInTheDocument();
  });

  it("has a single primary action", async () => {
    renderWithProviders(<Dashboard />);

    expect(screen.getByRole("link", { name: "Ir a caja" })).toHaveAttribute("href", "/cajas");
    await screen.findByRole("region", { name: "Indicadores del periodo" });
  });

  it("asks for the last 30 Bogota days (today included) and stock without dates", async () => {
    renderWithProviders(<Dashboard />);
    await screen.findByRole("region", { name: "Indicadores del periodo" });

    const lastThirtyDays = { startDate: "2026-11-12", endDate: "2026-12-11" };
    expect(dashboardApiMock.getDashboardSummary).toHaveBeenCalledWith(lastThirtyDays);
    expect(dashboardApiMock.getDashboardRevenue).toHaveBeenCalledWith(lastThirtyDays, "day");
    expect(dashboardApiMock.getDashboardMemberships).toHaveBeenCalledWith(lastThirtyDays);
    expect(dashboardApiMock.getDashboardStock).toHaveBeenCalledWith();
  });

  it("shows sized skeletons while loading", () => {
    for (const mock of Object.values(dashboardApiMock)) mock.mockReturnValue(never());
    renderWithProviders(<Dashboard />);

    expect(screen.getByText("Cargando indicadores…")).toBeInTheDocument();
    expect(screen.getByText("Cargando ingresos…")).toBeInTheDocument();
    expect(screen.getByText("Cargando inventario…")).toBeInTheDocument();
  });

  it("changing the period requests the new dates", async () => {
    const { user } = renderWithProviders(<Dashboard />);
    await screen.findByRole("region", { name: "Indicadores del periodo" });

    await user.click(screen.getByRole("radio", { name: "7 días" }));

    const lastSevenDays = { startDate: "2026-12-05", endDate: "2026-12-11" };
    expect(dashboardApiMock.getDashboardSummary).toHaveBeenLastCalledWith(lastSevenDays);
    expect(dashboardApiMock.getDashboardPaymentsByMethod).toHaveBeenLastCalledWith(lastSevenDays);
    expect(dashboardApiMock.getDashboardStock).toHaveBeenCalledTimes(1);
  });

  it("changing the grouping only reloads the time series", async () => {
    const { user } = renderWithProviders(<Dashboard />);
    await screen.findByRole("region", { name: "Indicadores del periodo" });

    await user.click(screen.getByRole("radio", { name: "Mes" }));

    const range = { startDate: "2026-11-12", endDate: "2026-12-11" };
    expect(dashboardApiMock.getDashboardRevenue).toHaveBeenLastCalledWith(range, "month");
    expect(dashboardApiMock.getDashboardNewCustomers).toHaveBeenLastCalledWith(range, "month");
    expect(dashboardApiMock.getDashboardSummary).toHaveBeenCalledTimes(1);
  });

  it("one failing widget does not break the others and the failure is announced once", async () => {
    dashboardApiMock.getDashboardRevenue
      .mockRejectedValueOnce(new Error("Serie de ingresos no disponible."))
      .mockResolvedValueOnce(buildRevenueSeries());
    const { user } = renderWithProviders(<Dashboard />);

    const revenueError = await screen.findByRole("region", { name: "No pudimos cargar ingresos" });
    expect(revenueError).toHaveTextContent("Serie de ingresos no disponible.");
    expect(screen.getByText("Proteína")).toBeInTheDocument();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se pudo cargar 1 sección del dashboard.",
    );

    await user.click(within(revenueError).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("table", { name: "Ingresos por día" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("the KPIs fail with Retry", async () => {
    dashboardApiMock.getDashboardSummary
      .mockRejectedValueOnce(new Error("Resumen no disponible."))
      .mockResolvedValueOnce(buildSummary());
    const { user } = renderWithProviders(<Dashboard />);

    const summaryError = await screen.findByRole("region", {
      name: "No pudimos cargar los indicadores",
    });
    await user.click(within(summaryError).getByRole("button", { name: "Reintentar" }));

    const kpis = await screen.findByRole("region", { name: "Indicadores del periodo" });
    await vi.waitFor(() => expect(kpis).toHaveFocus());
  });

  it("an empty period shows the empty state with a way forward", async () => {
    dashboardApiMock.getDashboardRevenue.mockResolvedValue(
      buildRevenueSeries({
        points: [{ date: "2026-11-12", payments: 0, salesTotal: 0, salesCount: 0 }],
        totals: { payments: 0, salesTotal: 0, salesCount: 0 },
      }),
    );
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("Sin ventas en el periodo")).toBeInTheDocument();
    const revenueCard = screen.getByRole("region", { name: "Ingresos" });
    expect(within(revenueCard).getByRole("link", { name: "Registrar venta" })).toHaveAttribute(
      "href",
      "/ventas/nueva",
    );
  });

  it("counts the restock products that did not fit, out of stock included", async () => {
    const lowStock = Array.from({ length: 6 }, (_, index) => ({
      id: `p-${index}`,
      name: `Producto ${index}`,
      stock: 0,
      price: 1_000,
      categoryName: "Bebidas",
    }));
    dashboardApiMock.getDashboardStock.mockResolvedValue(
      buildStockOverview({ outOfStockCount: 6, lowStockCount: 4, lowStock }),
    );
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("Y 4 productos más por reponer.")).toBeInTheDocument();
  });

  it("after midnight the dashboard asks for the new day without user action", async () => {
    vi.setSystemTime(new Date("2026-12-12T04:59:58.000Z")); // 23:59:58 in Bogota
    renderWithProviders(<Dashboard />);
    await screen.findByRole("region", { name: "Indicadores del periodo" });
    expect(dashboardApiMock.getDashboardSummary).toHaveBeenLastCalledWith({
      startDate: "2026-11-12",
      endDate: "2026-12-11",
    });

    await act(async () => {
      vi.advanceTimersByTime(3_000);
    });

    expect(dashboardApiMock.getDashboardSummary).toHaveBeenLastCalledWith({
      startDate: "2026-11-13",
      endDate: "2026-12-12",
    });
    expect(screen.getByText("13 nov 2026 – 12 dic 2026")).toBeInTheDocument();
  });
  it("going offline before a period change is announced as failed sections", async () => {
    const { user } = renderWithProviders(<Dashboard />);
    await screen.findByRole("table", { name: "Ingresos por día" });

    onlineManager.setOnline(false);
    await user.click(screen.getByRole("radio", { name: "7 días" }));

    // Every period widget (7) is paused; stock does not depend on the period.
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudieron cargar 7 secciones del dashboard.",
    );
    // The KPIs and the six period cards each explain it next to the stale data.
    expect(screen.getAllByText(OFFLINE_MESSAGE)).toHaveLength(7);
  });
});
