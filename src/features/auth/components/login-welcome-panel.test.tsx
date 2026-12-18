import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoginWelcomePanel } from "./login-welcome-panel";

describe("LoginWelcomePanel", () => {
  it("is a complementary region named by its heading", () => {
    render(<LoginWelcomePanel />);

    const panel = screen.getByRole("complementary", {
      name: "Abre la caja y empieza el día",
    });
    expect(
      within(panel).getByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
  });

  it("lists what the owner can do after signing in", () => {
    render(<LoginWelcomePanel />);

    const tasks = screen.getAllByRole("listitem");
    expect(tasks).toHaveLength(3);
    expect(tasks[0]).toHaveTextContent("Caja y ventas");
    expect(tasks[1]).toHaveTextContent("Membresías");
    expect(tasks[2]).toHaveTextContent("Inventario");
  });
});
