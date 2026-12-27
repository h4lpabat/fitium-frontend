import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BucketDataTable } from "./bucket-data-table";

describe("BucketDataTable", () => {
  // A table ignores the 1px width of `sr-only` and would widen the page on
  // phones; a block around it does clip it.
  it("is hidden by a wrapper, not by its own class", () => {
    render(
      <BucketDataTable
        caption="Ingresos por semana"
        granularity="week"
        period={{ startDate: "2026-12-01", endDate: "2026-12-30" }}
        valueHeaders={["Cobrado"]}
        rows={[{ bucketDate: "2026-12-07", values: ["$ 1.000"] }]}
      />,
    );
    const table = screen.getByRole("table", { name: "Ingresos por semana" });

    expect(table).not.toHaveClass("sr-only");
    expect(table.parentElement).toHaveClass("sr-only");
  });
});
