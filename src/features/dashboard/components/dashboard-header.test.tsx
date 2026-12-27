import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { formatCurrency } from "@/shared/utils/format";

import { buildSummary } from "../test/dashboard-fixtures";
import { DashboardKpis } from "./dashboard-kpis";
import { DashboardToolbar } from "./dashboard-toolbar";

function money(amount: number): string {
  return formatCurrency(amount).replace(/\s/g, " ");
}

describe("DashboardKpis", () => {
  it("shows the period money, counts and comparisons", () => {
    render(<DashboardKpis summary={buildSummary()} isPlaceholderData={false} />);

    const kpis = screen.getByRole("region", { name: "Indicadores del periodo" });
    expect(within(kpis).getByText("Dinero cobrado").closest("div.rounded-2xl")).toHaveTextContent(
      money(1_500_000),
    );
    expect(within(kpis).getByText("+25 %")).toBeInTheDocument();
    // salesTotalChangePct is null because the previous period invoiced 0.
    expect(
      within(kpis).getByText("Sin ventas en el periodo anterior para comparar"),
    ).toBeInTheDocument();
    expect(within(kpis).getByText("Cuentas por cobrar").closest("div.rounded-2xl"))
      .toHaveTextContent(money(750_000));
    expect(within(kpis).getByText("Clientes con membresía activa")).toBeInTheDocument();
    expect(
      within(kpis).getByText("3 clientes vencen en los próximos 7 días y aún no renovaron."),
    ).toBeInTheDocument();
    expect(within(kpis).getByText("Dinero cobrado").closest("[aria-busy='true']")).toBeNull();
  });

  it("marks only the period figures as busy while they still belong to the previous period", () => {
    render(<DashboardKpis summary={buildSummary()} isPlaceholderData />);

    expect(screen.getByText("Dinero cobrado").closest("[aria-busy='true']")).not.toBeNull();
    expect(screen.getByText("Clientes nuevos").closest("[aria-busy='true']")).not.toBeNull();
    // Snapshots of today: they do not change with the period, so they never dim.
    expect(screen.getByText("Cuentas por cobrar").closest("[aria-busy='true']")).toBeNull();
    expect(
      screen.getByText("Clientes con membresía activa").closest("[aria-busy='true']"),
    ).toBeNull();
    expect(screen.getByText("Cuentas por cobrar").closest(".opacity-60")).toBeNull();
  });
});

describe("DashboardToolbar", () => {
  function renderToolbar() {
    const handlers = { onPresetChange: vi.fn(), onGranularityChange: vi.fn() };
    render(
      <DashboardToolbar
        preset="30d"
        granularity="day"
        range={{ startDate: "2026-11-12", endDate: "2026-12-11" }}
        {...handlers}
      />,
    );
    return { user: userEvent.setup(), ...handlers };
  }

  it("is a single-choice period filter (radios, not tabs) with 44 px targets", async () => {
    const { user, onPresetChange } = renderToolbar();

    const periodGroup = screen.getByRole("group", { name: "Periodo" });
    expect(within(periodGroup).getByRole("radio", { name: "30 días" })).toBeChecked();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(within(periodGroup).getByText("7 días").closest("label")).toHaveClass("min-h-11");

    await user.click(within(periodGroup).getByRole("radio", { name: "7 días" }));

    expect(onPresetChange).toHaveBeenCalledWith("7d");
  });

  it("changes the grouping of the series", async () => {
    const { user, onGranularityChange } = renderToolbar();

    const groupingGroup = screen.getByRole("group", { name: "Agrupar gráficas por" });
    await user.click(within(groupingGroup).getByRole("radio", { name: "Semana" }));

    expect(onGranularityChange).toHaveBeenCalledWith("week");
  });

  it("shows the dates of the period in words", () => {
    renderToolbar();

    expect(screen.getByText("12 nov 2026 – 11 dic 2026")).toBeInTheDocument();
  });

  it("keeps the options closed on phones behind a line with the current choice", async () => {
    const { user } = renderToolbar();
    const toggle = screen.getByRole("button", {
      name: /Últimos 30 días · Por día/,
    });
    const options = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    );

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(options).toHaveClass("max-md:hidden");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(options).not.toHaveClass("max-md:hidden");
    expect(options).toContainElement(
      screen.getByRole("group", { name: "Periodo" }),
    );
  });

  it("stays open after a choice and says the new one", async () => {
    const sharedProps = {
      onPresetChange: vi.fn(),
      onGranularityChange: vi.fn(),
      range: { startDate: "2026-12-05", endDate: "2026-12-11" },
    };
    const user = userEvent.setup();
    const { rerender } = render(
      <DashboardToolbar preset="30d" granularity="day" {...sharedProps} />,
    );

    await user.click(screen.getByRole("button", { name: /Últimos 30 días/ }));
    await user.click(screen.getByRole("radio", { name: "7 días" }));
    rerender(
      <DashboardToolbar preset="7d" granularity="week" {...sharedProps} />,
    );

    expect(
      screen.getByRole("button", { name: "Últimos 7 días · Por semana" }),
    ).toHaveAttribute("aria-expanded", "true");
  });
});
