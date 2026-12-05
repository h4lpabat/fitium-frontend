import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { Label } from "@/shared/ui/atoms/label";
import { formatDate } from "@/shared/utils/format";
import { renderWithProviders } from "@/shared/test/render";

describe("DatePicker - nombre accesible", () => {
  it("incluye la etiqueta y la fecha seleccionada", () => {
    const date = new Date(2026, 2, 12);
    renderWithProviders(
      <>
        <Label id="desde-label" htmlFor="desde">
          Desde
        </Label>
        <DatePicker id="desde" aria-labelledby="desde-label" value={date} />
      </>,
    );

    expect(
      screen.getByRole("button", { name: `Desde ${formatDate(date)}` }),
    ).toBeInTheDocument();
  });

  it("sin fecha incluye la etiqueta y el texto de vacío", () => {
    renderWithProviders(
      <>
        <Label id="hasta-label" htmlFor="hasta">
          Hasta
        </Label>
        <DatePicker
          id="hasta"
          aria-labelledby="hasta-label"
          placeholder="Sin límite"
        />
      </>,
    );

    expect(
      screen.getByRole("button", { name: "Hasta Sin límite" }),
    ).toBeInTheDocument();
  });
});
