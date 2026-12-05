import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getOpenCashRegister } from "@/features/cash-register/api/cash-register.api";
import { CashRegister } from "@/features/cash-register/pages/cash-register-status-page";
import { renderWithProviders } from "@/shared/test/render";

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>();

  return { ...original, getOpenCashRegister: vi.fn() };
});

const OPEN_REGISTER = {
  id: "caja-1",
  initialAmount: 150000,
  openedAt: "2026-11-21T15:30:00Z",
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe("CashRegister", () => {
  beforeEach(() => {
    vi.mocked(getOpenCashRegister).mockReset();
  });

  it("muestra el estado de carga mientras consulta", () => {
    vi.mocked(getOpenCashRegister).mockReturnValue(new Promise(() => {}));

    renderWithProviders(<CashRegister />);

    expect(screen.getByRole("heading", { name: "Caja" })).toBeInTheDocument();
    expect(screen.getByText("Verificando la caja")).toBeInTheDocument();
  });

  it("sin caja abierta ofrece Abrir caja e Historial", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(null);

    renderWithProviders(<CashRegister />);

    expect(await screen.findByText("No hay caja abierta")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /abrir caja/i })).toHaveAttribute(
      "href",
      "/abrir",
    );
    expect(
      screen.getByRole("link", { name: /historial de cajas/i }),
    ).toHaveAttribute("href", "/cajas/historial");
  });

  it("con caja abierta muestra monto inicial, turno activo y acciones", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(OPEN_REGISTER);

    renderWithProviders(<CashRegister />);

    expect(await screen.findByText("Turno activo")).toBeInTheDocument();
    expect(screen.getByText("La caja está abierta")).toBeInTheDocument();
    expect(screen.getByText(/150\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Abierta el /)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cerrar caja/i })).toHaveAttribute(
      "href",
      "/cerrar/caja-1",
    );
    expect(
      screen.getByRole("link", { name: /historial de cajas/i }),
    ).toHaveAttribute("href", "/cajas/historial");
  });

  it("con error muestra el mensaje y Reintentar vuelve a consultar", async () => {
    vi.mocked(getOpenCashRegister)
      .mockRejectedValueOnce(new Error("fallo"))
      .mockResolvedValueOnce(null);

    const { user } = renderWithProviders(<CashRegister />);

    expect(
      await screen.findByText("No pudimos consultar la caja"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /volver al inicio/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(await screen.findByText("No hay caja abierta")).toBeInTheDocument();
    expect(getOpenCashRegister).toHaveBeenCalledTimes(2);
  });

  // --- Arreglos ---

  it("Reintentar no se deshabilita mientras reintenta (conserva el foco)", async () => {
    const retry = deferred<null>();
    vi.mocked(getOpenCashRegister)
      .mockRejectedValueOnce(new Error("fallo"))
      .mockReturnValueOnce(retry.promise);

    const { user } = renderWithProviders(<CashRegister />);

    const button = await screen.findByRole("button", { name: /reintentar/i });
    await user.click(button);

    await waitFor(() => expect(getOpenCashRegister).toHaveBeenCalledTimes(2));
    expect(
      screen.getByRole("button", { name: /reintentar|cargando/i }),
    ).not.toBeDisabled();

    retry.resolve(null);
    await screen.findByText("No hay caja abierta");
    expect(document.body).not.toHaveFocus();
  });

  it("una fecha de apertura inválida no rompe ni muestra 'Invalid Date'", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue({
      ...OPEN_REGISTER,
      openedAt: "no-es-fecha",
    });

    renderWithProviders(<CashRegister />);

    expect(await screen.findByText("Turno activo")).toBeInTheDocument();
    expect(screen.queryByText(/invalid date/i)).not.toBeInTheDocument();
    expect(screen.getByText(/El turno está en curso\./)).toBeInTheDocument();
  });
});
