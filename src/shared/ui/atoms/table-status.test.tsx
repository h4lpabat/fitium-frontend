import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TableStatus } from "@/shared/ui/atoms/table-status";
import { formatResultCount } from "@/shared/utils/table/format-result-count";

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

  it("una recarga en segundo plano con la misma clave no vacía la región ni la vuelve a anunciar", () => {
    const { rerender } = render(<TableStatus count={3} announceKey="a" />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("3 resultados");

    rerender(<TableStatus count={3} announceKey="a" busy />);
    expect(status.textContent).toBe("3 resultados");

    rerender(<TableStatus count={3} announceKey="a" />);
    expect(status.textContent).toBe("3 resultados");
  });

  it("al cambiar la clave (p. ej. filtros) vacía la región y anuncia aunque el número coincida", () => {
    const { rerender } = render(<TableStatus count={3} announceKey="a" />);
    const status = screen.getByRole("status");

    rerender(<TableStatus count={3} announceKey="b" busy />);
    expect(status.textContent).toBe("");

    rerender(<TableStatus count={3} announceKey="b" />);
    expect(status.textContent).toBe("3 resultados");
  });

  it("una recarga en segundo plano que cambia el número anuncia el nuevo valor", () => {
    const { rerender } = render(<TableStatus count={3} announceKey="a" />);
    const status = screen.getByRole("status");

    rerender(<TableStatus count={3} announceKey="a" busy />);
    rerender(<TableStatus count={4} announceKey="a" />);
    expect(status.textContent).toBe("4 resultados");
  });
});

describe("formatResultCount", () => {
  it("es la única fuente del texto «N resultados»", () => {
    expect(formatResultCount(1)).toBe("1 resultado");
    expect(formatResultCount(12)).toBe("12 resultados");
  });
});
