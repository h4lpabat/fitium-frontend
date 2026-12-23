import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { CashRegisterFilterField } from "./sale-list-filter-fields";

describe("CashRegisterFilterField", () => {
  it("tells the user when no cash register was open that day", async () => {
    const { user } = renderWithProviders(
      <CashRegisterFilterField
        cashRegisters={[]}
        isLoading={false}
        value="all"
        onValueChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Filtrar por caja" }));

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Todas las cajas",
      "No hubo cajas abiertas este día",
    ]);
    expect(options[1]).toHaveAttribute("aria-disabled", "true");
  });
});
