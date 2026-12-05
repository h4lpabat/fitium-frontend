import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TablePagination } from "@/shared/ui/organisms/table-pagination";

const baseProps = {
  currentPage: 1,
  pageCount: 1,
  pageItems: [1],
  rangeStart: 1,
  rangeEnd: 3,
  total: 3,
  onPageChange: () => undefined,
};

describe("TablePagination", () => {
  it("por defecto anuncia el rango en una región de estado", () => {
    render(<TablePagination {...baseProps} />);

    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 1–3 de 3");
  });

  it("marca el rango visible con data-slot=table-range", () => {
    const { container } = render(<TablePagination {...baseProps} />);

    expect(container.querySelector('[data-slot="table-range"]')).toHaveTextContent(
      "Mostrando 1–3 de 3",
    );
  });

  it("con announce={false} muestra el rango sin región viva (otra fuente anuncia)", () => {
    render(<TablePagination {...baseProps} announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const text = screen.getByText(/Mostrando/);
    expect(text).toHaveTextContent("Mostrando 1–3 de 3");
    expect(text).not.toHaveAttribute("aria-live");
  });
});
