import { act, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { Link, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { renderWithProviders } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { RegisterPaymentPage } from "./register-payment-page";
import { SaleDetailPage } from "./sale-detail-page";

const { getSaleById, registerPayment, getOpenCashRegister, getCustomerById } =
  vi.hoisted(() => ({
    getSaleById: vi.fn(),
    registerPayment: vi.fn(),
    getOpenCashRegister: vi.fn(),
    getCustomerById: vi.fn(),
  }));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("@/features/sales/api/register-payment.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/sales/api/register-payment.api")
  >()),
  registerPayment,
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister,
}));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  getCustomerById,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const pendingSale = parseSaleDetailResponse(buildSaleDetailPayload());
const saleWithNewPayment = parseSaleDetailResponse(
  buildSaleDetailPayload({
    pendingBalance: 30_000,
    payments: [
      ...buildSaleDetailPayload().payments,
      {
        id: "payment-3",
        saleId: "sale-1",
        cashRegisterId: "cash-9",
        userId: "user-1",
        amount: 20_000,
        method: "CASH",
        createdAt: "2026-12-08T15:00:00.000Z",
      },
    ],
  }),
);

function buildTimeoutError() {
  return new AxiosError("timeout of 15000ms exceeded", "ECONNABORTED", {
    method: "post",
    url: "/payments",
    headers: new AxiosHeaders(),
  });
}

/** The app menu stays on screen while the page changes (like the sidebar). */
function renderPageWithMenu() {
  return renderWithProviders(
    <>
      <nav aria-label="Menú">
        <Link to="/ventas/sale-1">Detalle desde el menú</Link>
        <Link to="/ventas/sale-1/abono">Abono desde el menú</Link>
      </nav>
      <Routes>
        <Route path="/ventas/:id/abono" element={<RegisterPaymentPage />} />
        <Route path="/ventas/:id" element={<SaleDetailPage />} />
      </Routes>
    </>,
    { route: "/ventas/sale-1/abono" },
  );
}

async function submitTwentyThousandInCash(
  user: ReturnType<typeof renderPageWithMenu>["user"],
) {
  await user.type(
    await screen.findByRole("textbox", { name: "Monto del abono" }),
    "20000",
  );
  await user.click(screen.getByRole("button", { name: "Registrar abono" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getSaleById.mockResolvedValue(pendingSale);
  getOpenCashRegister.mockResolvedValue({
    id: "cash-9",
    registerNumber: 12,
    initialAmount: 100_000,
    openedAt: "2026-12-08T13:00:00.000Z",
  });
  getCustomerById.mockResolvedValue({
    id: "customer-1",
    firstName: "María",
    lastName: "López",
    email: null,
    phone: null,
    status: true,
  });
});

describe("RegisterPaymentPage - leaving while a payment is being sent", () => {
  it("locks «Volver a la venta» while the payment is being sent", async () => {
    registerPayment.mockReturnValue(new Promise(() => {}));
    const { user } = renderPageWithMenu();

    await submitTwentyThousandInCash(user);

    const backLink = await screen.findByRole("link", { name: /volver a la venta/i });
    await waitFor(() => expect(backLink).toHaveAttribute("aria-disabled", "true"));
  });

  it("does not offer a new payment on the detail nor a fresh form when coming back", async () => {
    registerPayment.mockReturnValue(new Promise(() => {}));
    const { user } = renderPageWithMenu();

    await submitTwentyThousandInCash(user);
    await screen.findByRole("button", { name: "Registrando…" });

    await user.click(screen.getByRole("link", { name: "Detalle desde el menú" }));
    expect(
      await screen.findByText("Registrando un abono…"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Registrar abono" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Abono desde el menú" }));
    await screen.findByRole("textbox", { name: "Monto del abono" });
    const lockedButton = await screen.findByRole("button", {
      name: "Registrando…",
    });
    expect(lockedButton).toHaveAttribute("aria-disabled", "true");
    await user.click(lockedButton);

    expect(registerPayment).toHaveBeenCalledTimes(1);
  });

  it("does not show the old «does not appear» notice again after leaving and coming back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      registerPayment.mockRejectedValueOnce(buildTimeoutError());
      const { user } = renderPageWithMenu();

      await submitTwentyThousandInCash(user);
      await screen.findByRole("button", { name: "Comprobando…" });
      await act(() => vi.advanceTimersByTimeAsync(30_000));
      const notInPaymentsMessage =
        "El abono no aparece en los pagos de la venta. Puedes intentarlo de nuevo.";
      await screen.findByText(notInPaymentsMessage);

      await user.click(screen.getByRole("link", { name: "Detalle desde el menú" }));
      await user.click(screen.getByRole("link", { name: "Abono desde el menú" }));

      await screen.findByRole("button", { name: "Registrar abono" });
      expect(screen.queryByText(notInPaymentsMessage)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("resumes the check of an uncertain payment when coming back to the page", async () => {
    registerPayment.mockRejectedValue(buildTimeoutError());
    // Every read of the sale waits until the test answers them all at once.
    const pendingReadResolvers: Array<(sale: typeof pendingSale) => void> = [];
    const { user } = renderPageWithMenu();

    await user.type(
      await screen.findByRole("textbox", { name: "Monto del abono" }),
      "20000",
    );
    getSaleById.mockImplementation(
      () =>
        new Promise((resolve) => {
          pendingReadResolvers.push(resolve);
        }),
    );
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });

    await user.click(screen.getByRole("link", { name: "Detalle desde el menú" }));
    await user.click(screen.getByRole("link", { name: "Abono desde el menú" }));

    for (const resolvePendingRead of pendingReadResolvers) {
      resolvePendingRead(saleWithNewPayment);
    }

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    expect(registerPayment).toHaveBeenCalledTimes(1);
  });
});
