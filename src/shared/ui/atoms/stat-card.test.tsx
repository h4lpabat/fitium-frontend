import { render, screen } from "@testing-library/react";
import { Wallet } from "lucide-react";
import { describe, expect, it } from "vitest";

import { StatCard } from "./stat-card";

describe("StatCard", () => {
  it("renders a plain text hint", () => {
    render(<StatCard label="Cobrado" value="$ 10" icon={Wallet} hint="En el turno." />);

    expect(screen.getByText("En el turno.")).toBeInTheDocument();
  });

  it("renders a structured hint outside a paragraph so block content stays valid HTML", () => {
    render(
      <StatCard
        label="Cobrado"
        value="$ 10"
        icon={Wallet}
        hint={
          <ul>
            <li>+12 % vs. periodo anterior</li>
            <li>Pagos de ventas no anuladas.</li>
          </ul>
        }
      />,
    );

    const hintList = screen.getByRole("list");

    expect(hintList).toHaveTextContent("+12 % vs. periodo anterior");
    expect(hintList.closest("p")).toBeNull();
  });
});
