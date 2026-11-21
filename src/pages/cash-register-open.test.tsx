import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { openCashRegister } from "@/api/cash-register.api";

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

  describe("importes con decimales o ambiguos", () => {
    beforeEach(() => {
      vi.mocked(openCashRegister).mockReset();
    });

    it("vacío muestra 'Ingresa el monto inicial.' y no abre la caja", async () => {
      const { user } = renderWithProviders(<OpenCashRegister />);

      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );

      expect(
        await screen.findByText("Ingresa el monto inicial."),
      ).toBeInTheDocument();
      expect(openCashRegister).not.toHaveBeenCalled();
    });

    it.each([["45.00"], ["4500,50"], ["1.500,000"], ["1.500.00"]])(
      "con %s no abre la caja y pide pesos enteros",
      async (text) => {
        const { user } = renderWithProviders(<OpenCashRegister />);
        const input = screen.getByLabelText(/monto inicial/i);

        await user.type(input, text);
        await user.click(
          screen.getByRole("button", { name: /confirmar apertura/i }),
        );

        expect(
          await screen.findByText(
            "Escribe un monto inicial válido en pesos enteros, sin centavos.",
          ),
        ).toBeInTheDocument();
        expect(input).toHaveValue(text);
        expect(openCashRegister).not.toHaveBeenCalled();
      },
    );

    it("marca el campo como inválido antes de enviar (al salir del campo)", async () => {
      const { user } = renderWithProviders(<OpenCashRegister />);
      const input = screen.getByLabelText(/monto inicial/i);

      await user.type(input, "4500,50");
      // NumericInput marca aria-invalid al salir del campo, no al teclear.
      await user.tab();

      expect(input).toHaveAttribute("aria-invalid", "true");
    });
  });
});
