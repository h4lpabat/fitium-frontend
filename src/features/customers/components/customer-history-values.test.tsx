import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CustomerHistoryDate,
  CustomerMembershipStatusBadge,
  CustomerSaleStatusBadge,
  CustomerSaleTypeBadge,
} from "@/features/customers/components/customer-history-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("CustomerMembershipStatusBadge", () => {
  it("muestra la membresía activa", () => {
    render(<CustomerMembershipStatusBadge status="ACTIVE" />);
    expect(screen.getByText("Activa")).toHaveClass(
      "bg-success/10",
      "text-success",
    );
  });

  it("muestra la membresía vencida", () => {
    render(<CustomerMembershipStatusBadge status="EXPIRED" />);
    expect(screen.getByText("Vencida")).toHaveClass(...MUTED);
  });

  it("muestra la membresía cancelada", () => {
    render(<CustomerMembershipStatusBadge status="CANCELLED" />);
    expect(screen.getByText("Cancelada")).toHaveClass(
      "bg-destructive/10",
      "text-destructive",
    );
  });
});

describe("CustomerSaleStatusBadge", () => {
  it.each([
    ["PAID", "Pagada", ["bg-success/10", "text-success"]],
    ["PENDING", "Pendiente", ["bg-warning/15"]],
    ["CANCELLED", "Cancelada", ["bg-destructive/10", "text-destructive"]],
  ] as const)("traduce el estado %s", (status, label, classes) => {
    render(<CustomerSaleStatusBadge status={status} />);
    expect(screen.getByText(label)).toHaveClass(...classes);
  });
});

describe("CustomerSaleTypeBadge", () => {
  it("distingue contado y cuotas", () => {
    const { rerender } = render(<CustomerSaleTypeBadge type="CASH" />);
    expect(screen.getByText("Contado")).toHaveClass(...MUTED);

    rerender(<CustomerSaleTypeBadge type="INSTALLMENTS" />);
    expect(screen.getByText("Cuotas")).toHaveClass("bg-info/10", "text-info");
  });
});

describe("CustomerHistoryDate", () => {
  it("muestra la fecha y un guion si es inválida", () => {
    const { rerender } = render(
      <CustomerHistoryDate value="2026-11-20T15:30:00.000Z" />,
    );
    expect(screen.getByText(/noviembre de 2026/)).toBeInTheDocument();

    rerender(<CustomerHistoryDate value="" />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
