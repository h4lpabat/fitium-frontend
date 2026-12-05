import { render, screen, within } from "@testing-library/react";
import { Package } from "lucide-react";
import { describe, expect, it } from "vitest";

import { DetailItem } from "@/shared/ui/atoms/detail-item";
import { IconTile } from "@/shared/ui/atoms/icon-tile";
import { Badge } from "@/shared/ui/atoms/badge";
import { formatCurrency } from "@/shared/utils/format";
import { ActiveStatusBadge } from "@/shared/ui/molecules/active-status-badge";
import { DateTimeStack } from "@/shared/ui/atoms/date-time-stack";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";

describe("MoneyAmount", () => {
  it("formatea con tabular-nums y tono neutro sin color", () => {
    render(<MoneyAmount amount={45900} className="extra" />);
    const el = screen.getByText(/45\.900/);
    expect(el.textContent).toBe(formatCurrency(45900));
    expect(el).toHaveClass("tabular-nums", "extra");
    expect(el.className).not.toMatch(/text-(success|info|destructive)/);
  });

  it("aplica tonos", () => {
    const a = render(<MoneyAmount amount={1} tone="positive" />);
    expect(a.container.firstElementChild).toHaveClass("text-success");
    a.unmount();
    const b = render(<MoneyAmount amount={1} tone="info" />);
    expect(b.container.firstElementChild).toHaveClass("text-info");
    b.unmount();
    const c = render(<MoneyAmount amount={1} tone="negative" />);
    expect(c.container.firstElementChild).toHaveClass("text-destructive");
  });

  it("con signo usa formatSignedCurrency", () => {
    const a = render(<MoneyAmount amount={500} signed />);
    expect(a.container.textContent).toMatch(/^\+.*500/);
    a.unmount();
    const b = render(<MoneyAmount amount={-500} signed />);
    expect(b.container.textContent).toMatch(/^-.*500/);
  });

  it("vacío muestra guion o etiqueta", () => {
    const a = render(<MoneyAmount amount={null} />);
    expect(screen.getByText("—")).toHaveClass("text-muted-foreground");
    a.unmount();
    render(<MoneyAmount amount={Number.NaN} emptyLabel="Sin dato" />);
    expect(screen.getByText("Sin dato")).toHaveClass("text-muted-foreground");
  });
});

describe("ActiveStatusBadge", () => {
  it("activo con texto y token success", () => {
    render(<ActiveStatusBadge active />);
    expect(screen.getByText("Activo")).toHaveClass("bg-success/10", "text-success");
  });

  it("inactivo con texto y token muted", () => {
    render(<ActiveStatusBadge active={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass("bg-muted", "text-muted-foreground");
  });

  it("acepta etiquetas propias", () => {
    render(<ActiveStatusBadge active activeLabel="Activa" />);
    expect(screen.getByText("Activa")).toBeInTheDocument();
  });
});

describe("Badge muted", () => {
  it("tiene variante muted", () => {
    render(<Badge variant="muted">X</Badge>);
    expect(screen.getByText("X")).toHaveClass("bg-muted", "text-muted-foreground", "border-transparent");
  });
});

describe("DateTimeStack", () => {
  it("apila fecha y hora dentro de time", () => {
    const date = new Date(2026, 10, 21, 15, 30);
    const { container } = render(<DateTimeStack date={date} />);
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", date.toISOString());
    expect(time).toHaveTextContent(/21 de noviembre de 2026/);
    expect(time).toHaveTextContent(/15:30/);
  });

  it("respeta dateTime explícito", () => {
    const { container } = render(
      <DateTimeStack date={new Date(2026, 0, 1)} dateTime="2026-01-01" />,
    );
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-01-01");
  });
});

describe("IconTile", () => {
  it("renderiza contenedor 7.1 con icono decorativo", () => {
    const { container } = render(<IconTile icon={Package} className="extra" />);
    const tile = container.firstElementChild;
    expect(tile).toHaveClass("size-10", "rounded-2xl", "bg-accent", "text-accent-foreground", "extra");
    expect(tile).toHaveAttribute("aria-hidden", "true");
    expect(tile?.querySelector("svg")).toBeInTheDocument();
  });
});

describe("DateTimeStack con fecha inválida (M4)", () => {
  it("no lanza y muestra un guion", () => {
    expect(() =>
      render(<DateTimeStack date={new Date("no-es-fecha")} />),
    ).not.toThrow();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("no emite atributo datetime inválido", () => {
    const { container } = render(<DateTimeStack date={new Date("x")} />);
    expect(container.querySelector("time")).toBeNull();
  });
});

describe("IconTile tamaño (M8)", () => {
  it("size='sm' usa size-9 rounded-xl y icono size-4", () => {
    const { container } = render(<IconTile icon={Package} size="sm" />);
    const tile = container.firstElementChild;
    expect(tile).toHaveClass("size-9", "rounded-xl");
    expect(tile).not.toHaveClass("size-10");
    expect(tile?.querySelector("svg")).toHaveClass("size-4");
  });

  it("por defecto sigue siendo size-10 rounded-2xl con icono size-5", () => {
    const { container } = render(<IconTile icon={Package} />);
    const tile = container.firstElementChild;
    expect(tile).toHaveClass("size-10", "rounded-2xl");
    expect(tile?.querySelector("svg")).toHaveClass("size-5");
  });
});

describe("DetailItem", () => {
  it("usa dt/dd semánticos", () => {
    const { container } = render(
      <dl>
        <DetailItem label="Nombre" value="Ana" />
      </dl>,
    );
    const dl = container.querySelector("dl")!;
    expect(within(dl).getByText("Nombre").tagName).toBe("DT");
    expect(within(dl).getByText("Ana").tagName).toBe("DD");
  });
});
