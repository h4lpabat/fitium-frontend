import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getCashRegisterShift,
  getOpenCashRegister,
} from "@/features/cash-register/api/cash-register.api";
import { CashRegister } from "@/features/cash-register/pages/cash-register-status-page";
import type { CashRegisterShift } from "@/features/cash-register/types/cash-register.type";
import { renderWithProviders } from "@/shared/test/render";

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>();

  return {
    ...original,
    getOpenCashRegister: vi.fn(),
    getCashRegisterShift: vi.fn(),
  };
});

const OPEN_REGISTER = {
  id: "caja-1",
  registerNumber: 12,
  initialAmount: 150000,
  openedAt: "2026-11-21T15:30:00Z",
};

const SHIFT: CashRegisterShift = {
  summary: {
    id: "caja-1",
    status: "OPEN",
    openedAt: "2026-11-21T15:30:00Z",
    closedAt: null,
    registerNumber: 12,
    initialAmount: 150000,
    paymentsByMethod: { CASH: 50000, CARD: 0, TRANSFER: 30000 },
    expectedCashNow: 200000,
    expectedAmount: null,
    countedAmount: null,
    difference: null,
    salesCount: 2,
    cancelledSalesCount: 0,
    pendingBalanceTotal: 40000,
  },
  movements: [
    {
      id: "payment-2",
      kind: "INSTALLMENT_PAYMENT",
      saleId: "bbbbbbbb-0000-4000-8000-000000000002",
      saleNumber: 45,
      occurredAt: "2026-11-21T16:00:00Z",
      amount: 30000,
      method: "TRANSFER",
      isExcludedFromTotals: false,
    },
    {
      id: "payment-1",
      kind: "CASH_SALE",
      saleId: "aaaaaaaa-0000-4000-8000-000000000001",
      saleNumber: 46,
      occurredAt: "2026-11-21T15:45:00Z",
      amount: 50000,
      method: "CASH",
      isExcludedFromTotals: false,
    },
  ],
  areSalesComplete: true,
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
    vi.mocked(getCashRegisterShift).mockReset();
    vi.mocked(getCashRegisterShift).mockResolvedValue(SHIFT);
  });

  it("shows the loading state while it checks", () => {
    vi.mocked(getOpenCashRegister).mockReturnValue(new Promise(() => {}));

    renderWithProviders(<CashRegister />);

    expect(screen.getByRole("heading", { name: "Caja" })).toBeInTheDocument();
    expect(screen.getByText("Verificando la caja")).toBeInTheDocument();
  });

  it("without an open register offers Abrir caja and Historial", async () => {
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

  it("with an open register shows the register totals, the movements and the actions", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(OPEN_REGISTER);

    renderWithProviders(<CashRegister />);

    expect(await screen.findByText("Turno activo")).toBeInTheDocument();
    expect(screen.getByText("La caja C-0012 está abierta")).toBeInTheDocument();
    expect(screen.getByText(/Abierta el /)).toBeInTheDocument();
    expect(await screen.findByText("Efectivo esperado")).toBeInTheDocument();
    expect(screen.getByText(/200\.000/)).toBeInTheDocument();
    expect(screen.getByText(/150\.000/)).toBeInTheDocument();
    expect(screen.getByText(/80\.000/)).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Movimientos del turno" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver venta V-000046" })).toHaveAttribute(
      "href",
      "/ventas/aaaaaaaa-0000-4000-8000-000000000001",
    );
    expect(screen.getByText("Abono")).toBeInTheDocument();
    expect(screen.queryByText("Próximamente")).not.toBeInTheDocument();
    expect(getCashRegisterShift).toHaveBeenCalledWith("caja-1", expect.any(AbortSignal));
    expect(screen.getByRole("link", { name: /cerrar caja/i })).toHaveAttribute(
      "href",
      "/cerrar/caja-1",
    );
    expect(
      screen.getByRole("link", { name: /historial de cajas/i }),
    ).toHaveAttribute("href", "/cajas/historial");
  });

  it("shows a skeleton, not a blank screen, while the shift loads", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(OPEN_REGISTER);
    vi.mocked(getCashRegisterShift).mockReturnValue(new Promise(() => {}));

    renderWithProviders(<CashRegister />);

    expect(
      await screen.findByRole("status", { name: "Cargando los movimientos del turno" }),
    ).toBeInTheDocument();
  });

  it("without movements offers to register the first sale", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(OPEN_REGISTER);
    vi.mocked(getCashRegisterShift).mockResolvedValue({
      summary: {
        ...SHIFT.summary,
        paymentsByMethod: { CASH: 0, CARD: 0, TRANSFER: 0 },
        expectedCashNow: 150000,
        salesCount: 0,
        pendingBalanceTotal: 0,
      },
      movements: [],
      areSalesComplete: true,
    });

    renderWithProviders(<CashRegister />);

    expect(
      (await screen.findAllByText("Aún no hay movimientos en este turno")).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /registrar venta/i })).toHaveAttribute(
      "href",
      "/ventas/nueva",
    );
  });

  it("when the movements fail it says so and Reintentar asks for them again", async () => {
    vi.mocked(getOpenCashRegister).mockResolvedValue(OPEN_REGISTER);
    vi.mocked(getCashRegisterShift)
      .mockRejectedValueOnce(new Error("fallo"))
      .mockResolvedValueOnce(SHIFT);

    const { user } = renderWithProviders(<CashRegister />);

    expect(
      await screen.findByText("No pudimos cargar los movimientos"),
    ).toBeInTheDocument();
    expect(screen.getByText("Turno activo")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(await screen.findByText("Efectivo esperado")).toBeInTheDocument();
    expect(getCashRegisterShift).toHaveBeenCalledTimes(2);
  });

  it("on error shows the message and Reintentar checks again", async () => {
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

  // --- Fixes ---

  it("Reintentar is not disabled while it retries (keeps the focus)", async () => {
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

  it("an invalid opening date neither breaks nor shows 'Invalid Date'", async () => {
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
