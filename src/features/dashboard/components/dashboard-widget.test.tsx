import { keepPreviousData, onlineManager, useQuery } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import { BarChart3 } from "lucide-react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OFFLINE_MESSAGE } from "@/shared/api/http";
import { renderWithProviders } from "@/shared/test/render";

import { DashboardWidget } from "./dashboard-widget";

type Harness = { fetchSales: (period: string) => Promise<string[]> };

function SalesWidget({ fetchSales }: Harness) {
  const [period, setPeriod] = useState("7d");
  const query = useQuery({
    queryKey: ["sales-widget", period],
    queryFn: () => fetchSales(period),
    retry: false,
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <button type="button" onClick={() => setPeriod("30d")}>
        30 días
      </button>
      <DashboardWidget
        title="Ingresos"
        description="Dinero cobrado."
        icon={BarChart3}
        query={query}
        errorFallback="No se pudo cargar la serie de ingresos."
        isEmpty={(sales) => sales.length === 0}
        empty={{
          title: "Sin ventas en el periodo",
          description: "Prueba con otro periodo o registra la primera venta.",
          actionLabel: "Registrar venta",
          actionTo: "/ventas/nueva",
        }}
        skeleton={<div data-testid="revenue-skeleton" />}
      >
        {(sales) => (
          <ul aria-label="Ventas">
            {sales.map((sale) => (
              <li key={sale}>{sale}</li>
            ))}
          </ul>
        )}
      </DashboardWidget>
    </>
  );
}

function never<T>() {
  return new Promise<T>(() => {});
}

afterEach(() => {
  onlineManager.setOnline(true);
});

describe("DashboardWidget", () => {
  it("shows the card heading and a sized skeleton while loading", () => {
    renderWithProviders(<SalesWidget fetchSales={() => never()} />);

    expect(screen.getByRole("heading", { level: 2, name: "Ingresos" })).toBeInTheDocument();
    expect(screen.getByTestId("revenue-skeleton")).toBeInTheDocument();
    expect(screen.getByText("Cargando ingresos…")).toBeInTheDocument();
  });

  it("shows the content when the data arrives", async () => {
    renderWithProviders(<SalesWidget fetchSales={async () => ["Venta 1"]} />);

    expect(await screen.findByRole("list", { name: "Ventas" })).toHaveTextContent("Venta 1");
  });

  it("shows a quiet error with Retry that recovers the card", async () => {
    const fetchSales = vi
      .fn<Harness["fetchSales"]>()
      .mockRejectedValueOnce(new Error("Falló la consulta de ingresos."))
      .mockResolvedValueOnce(["Venta 2"]);
    const { user } = renderWithProviders(<SalesWidget fetchSales={fetchSales} />);

    const errorRegion = await screen.findByRole("region", {
      name: "No pudimos cargar ingresos",
    });
    expect(errorRegion).toHaveTextContent("Falló la consulta de ingresos.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("list", { name: "Ventas" })).toHaveTextContent("Venta 2");
  });

  it("explains a period rejected by the server", async () => {
    const rejectedPeriod = new AxiosError("Bad", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      data: { message: "El rango diario no puede superar 366 días" },
    } as AxiosResponse);
    renderWithProviders(<SalesWidget fetchSales={() => Promise.reject(rejectedPeriod)} />);

    expect(
      await screen.findByText(
        /El servidor no aceptó el periodo elegido: El rango diario no puede superar 366 días/,
      ),
    ).toBeInTheDocument();
  });

  it("offline: shows the connection message with Retry instead of an endless skeleton", async () => {
    onlineManager.setOnline(false);
    renderWithProviders(<SalesWidget fetchSales={async () => ["Venta 1"]} />);

    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(screen.queryByTestId("revenue-skeleton")).not.toBeInTheDocument();
  });

  it("shows the empty state with a secondary action to create the first record", async () => {
    renderWithProviders(<SalesWidget fetchSales={async () => []} />);

    expect(await screen.findByText("Sin ventas en el periodo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Registrar venta" })).toHaveAttribute(
      "href",
      "/ventas/nueva",
    );
  });

  it("does not claim the new period is empty while it still shows the previous data", async () => {
    const pendingNewPeriod = never<string[]>();
    const fetchSales = vi
      .fn<Harness["fetchSales"]>()
      .mockResolvedValueOnce(["Venta 1"])
      .mockReturnValueOnce(pendingNewPeriod);
    const { user } = renderWithProviders(<SalesWidget fetchSales={fetchSales} />);
    await screen.findByRole("list", { name: "Ventas" });

    await user.click(screen.getByRole("button", { name: "30 días" }));

    const staleContent = screen.getByRole("list", { name: "Ventas" });
    expect(staleContent.closest("[aria-busy='true']")).not.toBeNull();
    expect(screen.queryByText("Sin ventas en el periodo")).not.toBeInTheDocument();
    await act(async () => {});
  });
  it("offline after a period change: keeps the previous data but says it is offline, with Retry", async () => {
    const fetchSales = vi.fn<Harness["fetchSales"]>().mockResolvedValue(["Venta 1"]);
    const { user } = renderWithProviders(<SalesWidget fetchSales={fetchSales} />);
    await screen.findByRole("list", { name: "Ventas" });

    onlineManager.setOnline(false);
    await user.click(screen.getByRole("button", { name: "30 días" }));

    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Ventas" })).toBeInTheDocument();
  });
});
