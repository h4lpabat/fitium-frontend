import { describe, expect, it } from "vitest";

import { INVENTORY_MOVEMENT_COPY } from "./inventory-movement-form";

describe("INVENTORY_MOVEMENT_COPY success toasts", () => {
  it("uses the singular verb when a single unit is added", () => {
    expect(INVENTORY_MOVEMENT_COPY.entry.successToast("Proteína whey", 1)).toEqual({
      title: "Entrada registrada",
      description: "Se agregó 1 unidad a «Proteína whey».",
    });
  });

  it("keeps the plural verb when several units are added", () => {
    expect(
      INVENTORY_MOVEMENT_COPY.entry.successToast("Proteína whey", 4).description,
    ).toBe("Se agregaron 4 unidades a «Proteína whey».");
  });

  it.each([
    [0, "El stock de «Proteína whey» quedó en 0 unidades."],
    [1, "El stock de «Proteína whey» quedó en 1 unidad."],
    [7, "El stock de «Proteína whey» quedó en 7 unidades."],
  ])("describes an adjustment to %i units with correct number agreement", (stock, text) => {
    expect(
      INVENTORY_MOVEMENT_COPY.adjustment.successToast("Proteína whey", stock).description,
    ).toBe(text);
  });
});
