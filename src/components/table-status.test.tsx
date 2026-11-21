import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TableStatus } from "@/components/table-status";

describe("TableStatus", () => {
  it("anuncia «N resultados» en una región de estado siempre montada", () => {
    const { rerender } = render(<TableStatus count={3} />);
    const status = screen.getByRole("status");

    expect(status).toHaveTextContent("3 resultados");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-atomic", "true");

    rerender(<TableStatus count={1} />);
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("1 resultado");
  });

  it("anuncia «Sin resultados para <búsqueda>» cuando no hay filas", () => {
    render(<TableStatus count={0} query="  zzz " />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin resultados para «zzz»",
    );
  });

  it("usa el mensaje vacío propio cuando no hay búsqueda", () => {
    render(
      <TableStatus count={0} emptyMessage="Sin movimientos con estos filtros" />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin movimientos con estos filtros",
    );
  });

  it("mientras está ocupada no anuncia un recuento obsoleto", () => {
    const { rerender } = render(<TableStatus count={5} busy />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");

    rerender(<TableStatus count={2} />);
    expect(status).toHaveTextContent("2 resultados");
  });
});
