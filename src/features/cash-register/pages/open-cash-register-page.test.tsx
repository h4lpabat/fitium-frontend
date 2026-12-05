import { screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { openCashRegister } from "@/features/cash-register/api/cash-register.api";
import { SessionExpiredError, UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import { formatCurrency } from "@/shared/utils/format";
import type { CashRegister } from "@/features/cash-register/types/cash-register.type";

import { OpenCashRegister } from "@/features/cash-register/pages/open-cash-register-page";
import { renderWithProviders } from "@/shared/test/render";

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>();

  return { ...original, openCashRegister: vi.fn() };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function serverError(message: string) {
  const config = {
    method: "post",
    url: "/cash-registers/open",
    headers: new AxiosHeaders(),
  };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status: 409,
    statusText: "Conflict",
    headers: {},
    config,
    data: { message },
  });
}

function uncertainWriteError() {
  const config = {
    method: "post",
    url: "/cash-registers/open",
    headers: new AxiosHeaders(),
  };
  return new AxiosError("timeout", "ECONNABORTED", config);
}

function renderOnRoute() {
  return renderWithProviders(<OpenCashRegister />, {
    route: "/abrir",
    path: "/abrir",
  });
}

/** `formatCurrency` usa espacio duro; Testing Library normaliza el DOM a espacios simples. */
function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

const openedRegister = { id: "caja-1" } as unknown as CashRegister;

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

  describe("caracterización", () => {
    beforeEach(() => {
      vi.mocked(openCashRegister).mockReset();
      vi.mocked(toast.success).mockClear();
      vi.mocked(toast.error).mockClear();
      vi.mocked(toast.warning).mockClear();
    });

    it("muestra la vista previa del monto interpretado", async () => {
      const { user } = renderOnRoute();
      const preview = () => document.getElementById("initial-amount-preview");

      expect(preview()).toHaveTextContent(
        "Escribe el monto para ver cómo se interpretará.",
      );

      await user.type(screen.getByLabelText(/monto inicial/i), "45000");

      expect(preview()).toHaveTextContent(
        `Se guardará: ${money(45_000)}`,
      );
    });

    it("rechaza montos por debajo del mínimo sin abrir la caja", async () => {
      const { user } = renderOnRoute();

      await user.type(screen.getByLabelText(/monto inicial/i), "500");
      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );

      expect(
        await screen.findByText(
          `El monto mínimo para abrir caja es ${money(1_000)}.`,
        ),
      ).toBeInTheDocument();
      expect(openCashRegister).not.toHaveBeenCalled();
    });

    it("la fecha y hora de apertura es de solo lectura", () => {
      renderOnRoute();

      expect(
        screen.getByLabelText(/fecha y hora de apertura/i),
      ).toHaveAttribute("readonly");
    });

    it("envía el monto como número, actualiza la caché y vuelve a cajas", async () => {
      vi.mocked(openCashRegister).mockResolvedValue(openedRegister);
      const { user, queryClient } = renderOnRoute();
      const invalidate = vi.spyOn(queryClient, "invalidateQueries");

      await user.type(screen.getByLabelText(/monto inicial/i), "50000");
      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );

      expect(await screen.findByTestId("other-route")).toBeInTheDocument();
      expect(vi.mocked(openCashRegister).mock.calls[0][0]).toBe(50_000);
      expect(queryClient.getQueryData(["cash-registers", "open"])).toBe(
        openedRegister,
      );
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ["cash-registers"],
      });
      expect(toast.success).toHaveBeenCalledWith("Caja abierta", {
        description: "El turno se inició correctamente.",
      });
    });

    it("Cancelar vuelve a cajas sin abrir la caja", async () => {
      const { user } = renderOnRoute();

      await user.click(screen.getByRole("button", { name: /cancelar/i }));

      expect(await screen.findByTestId("other-route")).toBeInTheDocument();
      expect(openCashRegister).not.toHaveBeenCalled();
    });

    it("muestra el error del servidor en el formulario y sigue en la página", async () => {
      vi.mocked(openCashRegister).mockRejectedValue(
        serverError("Ya hay una caja abierta."),
      );
      const { user } = renderOnRoute();

      await user.type(screen.getByLabelText(/monto inicial/i), "50000");
      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("No se pudo abrir la caja");
      expect(alert).toHaveTextContent("Ya hay una caja abierta.");
      expect(screen.queryByTestId("other-route")).not.toBeInTheDocument();
    });

    it("en espera muestra 'Abriendo caja…' y no envía dos veces", async () => {
      vi.mocked(openCashRegister).mockReturnValue(new Promise(() => {}));
      const { user } = renderOnRoute();

      await user.type(screen.getByLabelText(/monto inicial/i), "50000");
      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );

      const pending = await screen.findByRole("button", {
        name: /abriendo caja/i,
      });
      expect(pending).toHaveAttribute("aria-disabled", "true");

      await user.click(pending);
      await user.type(screen.getByLabelText(/monto inicial/i), "{Enter}");

      expect(openCashRegister).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: /cancelar/i })).toBeDisabled();
    });
  });

  describe("una sola vía de error y estructura", () => {
    beforeEach(() => {
      vi.mocked(openCashRegister).mockReset();
      vi.mocked(toast.error).mockClear();
      vi.mocked(toast.warning).mockClear();
    });

    async function submitValidAmount(user: ReturnType<typeof renderOnRoute>["user"]) {
      await user.type(screen.getByLabelText(/monto inicial/i), "50000");
      await user.click(
        screen.getByRole("button", { name: /confirmar apertura/i }),
      );
    }

    it("el error del servidor se anuncia una sola vez (en línea, sin toast)", async () => {
      vi.mocked(openCashRegister).mockRejectedValue(
        serverError("Ya hay una caja abierta."),
      );
      const { user } = renderOnRoute();

      await submitValidAmount(user);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Ya hay una caja abierta.",
      );
      expect(screen.getAllByRole("alert")).toHaveLength(1);
      expect(toast.error).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it("con la sesión expirada no muestra ningún error", async () => {
      vi.mocked(openCashRegister).mockRejectedValue(new SessionExpiredError());
      const { user } = renderOnRoute();

      await submitValidAmount(user);

      await waitFor(() => expect(openCashRegister).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: /abriendo caja/i }),
        ).not.toBeInTheDocument(),
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("escritura incierta: avisa en línea y refresca las cajas", async () => {
      vi.mocked(openCashRegister).mockRejectedValue(uncertainWriteError());
      const { user, queryClient } = renderOnRoute();
      const invalidate = vi.spyOn(queryClient, "invalidateQueries");

      await submitValidAmount(user);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        UNCERTAIN_WRITE_MESSAGE,
      );
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ["cash-registers"],
      });
      expect(toast.error).not.toHaveBeenCalled();
      expect(screen.queryByTestId("other-route")).not.toBeInTheDocument();
    });

    it("el título de la tarjeta es un encabezado h2", () => {
      renderOnRoute();

      expect(
        screen.getByRole("heading", { level: 2, name: "Apertura de turno" }),
      ).toBeInTheDocument();
    });
  });
});
