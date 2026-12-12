import { useQuery } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { QueryStateView } from "./query-state-view";

function FailingWidget({ announceError }: { announceError?: boolean }) {
  const query = useQuery<string>({
    queryKey: ["failing-widget"],
    queryFn: () => Promise.reject(new Error("Sin datos de ventas.")),
    retry: false,
  });

  return (
    <QueryStateView
      query={query}
      loadingTitle="Cargando ventas"
      errorTitle="No pudimos cargar las ventas"
      titleAs="h3"
      compact
      announceError={announceError}
    >
      {(sales) => <p>{sales}</p>}
    </QueryStateView>
  );
}

describe("QueryStateView error announcement", () => {
  it("announces the error as an alert by default", async () => {
    renderWithProviders(<FailingWidget />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Sin datos de ventas.");
  });

  it("can render a quiet error (a labelled region, no live alert) with a level-3 heading", async () => {
    renderWithProviders(<FailingWidget announceError={false} />);

    const errorRegion = await screen.findByRole("region", {
      name: "No pudimos cargar las ventas",
    });

    expect(errorRegion).toHaveTextContent("Sin datos de ventas.");
    expect(
      screen.getByRole("heading", { level: 3, name: "No pudimos cargar las ventas" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
