import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OpenCashRegister } from "@/pages/cash-register-open";
import { renderWithProviders } from "@/test/render";

vi.mock("@/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/api/cash-register.api")>();

  return { ...original, openCashRegister: vi.fn() };
});

describe("OpenCashRegister", () => {
  it("enviar vacío mueve el foco al monto inicial", async () => {
    const { user } = renderWithProviders(<OpenCashRegister />);

    await user.click(screen.getByRole("button", { name: /confirmar apertura/i }));

    await waitFor(() =>
      expect(screen.getByLabelText(/monto inicial/i)).toHaveFocus(),
    );
  });
});
