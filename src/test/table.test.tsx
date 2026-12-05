import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TablePagination } from "@/shared/ui/organisms/table-pagination";

import { getVisibleRange } from "./table";

describe("getVisibleRange", () => {
  it("devuelve el rango visible aunque haya otra región de estado", () => {
    const { container } = render(
      <>
        <p role="status" className="sr-only">
          Mostrando 1–10 de 23 resultados
        </p>
        <TablePagination
          currentPage={1}
          pageCount={3}
          pageItems={[1]}
          rangeStart={1}
          rangeEnd={10}
          total={23}
          onPageChange={() => {}}
          announce={false}
        />
      </>,
    );
    expect(getVisibleRange(container)).toBe("Mostrando 1–10 de 23");
  });

  it("devuelve null si no hay rango", () => {
    const { container } = render(<div />);
    expect(getVisibleRange(container)).toBeNull();
  });
});
