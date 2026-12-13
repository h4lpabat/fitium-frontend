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

describe("DatePicker - long dates do not overflow the trigger", () => {
  const longDate = new Date(2026, 11, 13);
  // Some ICU builds abbreviate with a trailing dot ("dic."): accept both.
  const compactDatePattern = /^13 dic\.? 2026$/;

  it("shows the compact date in the trigger and announces the full date only once", () => {
    renderWithProviders(
      <>
        <Label id="until-label" htmlFor="until">
          Hasta
        </Label>
        <DatePicker id="until" aria-labelledby="until-label" value={longDate} />
      </>,
    );

    const trigger = screen.getByRole("button", {
      name: "Hasta 13 de diciembre de 2026",
    });

    // A title would be exposed as the accessible description and make screen
    // readers read the date twice.
    expect(trigger).not.toHaveAttribute("title");
    expect(trigger).toHaveAccessibleDescription("");
    expect(screen.getByText(compactDatePattern)).toBeInTheDocument();
  });

  it("uses the full date as the accessible name when no label is linked", () => {
    renderWithProviders(<DatePicker value={longDate} />);

    expect(
      screen.getByRole("button", { name: "13 de diciembre de 2026" }),
    ).toBeInTheDocument();
  });

  it("lets the trigger shrink with its column and truncates the visible text", () => {
    renderWithProviders(<DatePicker value={longDate} />);

    const trigger = screen.getByRole("button");
    const visibleDate = screen.getByText(compactDatePattern);

    expect(trigger).toHaveClass("min-w-0", "max-w-full");
    expect(visibleDate).toHaveClass("min-w-0", "truncate");
  });

  it("does not set a tooltip while empty", () => {
    renderWithProviders(<DatePicker placeholder="Sin límite" />);

    expect(screen.getByRole("button")).not.toHaveAttribute("title");
  });
});
