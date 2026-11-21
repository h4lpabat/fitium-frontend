import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { closeCashRegister, getByIdCashRegister } from "@/api/cash-register.api";
import { CloseCashRegister } from "@/pages/cash-register-close";
import { renderWithProviders } from "@/test/render";
import type {
  CashRegister,
  CashRegisterDetail,
} from "@/types/cash-register.type";

vi.mock("@/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/api/cash-register.api")>();

  return {
    ...original,
    getByIdCashRegister: vi.fn(),
    closeCashRegister: vi.fn(),
  };
});

const getByIdMock = vi.mocked(getByIdCashRegister);
const closeMock = vi.mocked(closeCashRegister);

function makeRegister(
  overrides: Partial<CashRegisterDetail> = {},
): CashRegisterDetail {
  return {
    id: "1",
    initialAmount: 100_000,
    openedAt: "2026-11-20T13:00:00.000Z",
    status: "OPEN",
    closedAt: null,
    expectedAmount: 150_000,
    countedAmount: null,
    ...overrides,
  };
}

const closedResult: CashRegister = {
  id: "1",
  initialAmount: 100_000,
  openedAt: "2026-11-20T13:00:00.000Z",
};

function renderPage() {
  return renderWithProviders(<CloseCashRegister />, {
    route: "/cerrar/1",
    path: "/cerrar/:id",
  });
}

async function fillAndSubmit(
  user: ReturnType<typeof renderPage>["user"],
  amount: string,
) {
  const input = await screen.findByLabelText(/monto contado físicamente/i);
  await user.click(input);
  await user.type(input, amount);
  await user.click(
    screen.getByRole("button", { name: /confirmar cierre de caja/i }),
  );
}

describe("CloseCashRegister", () => {
  beforeEach(() => {
    getByIdMock.mockReset();
    closeMock.mockReset();
    closeMock.mockResolvedValue(closedResult);
  });

  it("pide confirmación aunque el conteo cuadre exacto y no cierra hasta confirmar", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/cuadra/i);
    expect(dialog).toHaveTextContent(/\$\s?150\.000/);
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("pide confirmación cuando no hay monto esperado y menciona el monto contado", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: null }));
    const { user } = renderPage();

    await fillAndSubmit(user, "80000");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/monto esperado/i);
    expect(dialog).toHaveTextContent(/\$\s?80\.000/);
    expect(
      screen
        .getByText("Monto esperado no disponible")
        .closest("[data-slot=alert]"),
    ).toHaveAttribute("role", "alert");
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("pide confirmación con el mensaje de diferencia cuando hay faltante", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "140000");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/faltante/i);
    expect(dialog).toHaveTextContent(/\$\s?10\.000/);
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("confirmar llama al cierre una sola vez aunque se pulse dos veces", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    closeMock.mockImplementation(() => new Promise<CashRegister>(() => {}));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", {
      name: /confirmar cierre/i,
    });
    await user.click(confirm);
    await user.click(confirm);

    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(closeMock).toHaveBeenCalledWith("1", 150_000);
  });

  it("no permite cerrar el diálogo con Cancelar ni Esc mientras se cierra la caja", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    closeMock.mockImplementation(() => new Promise<CashRegister>(() => {}));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );
    await waitFor(() => expect(closeMock).toHaveBeenCalledTimes(1));

    await user.click(within(dialog).getByRole("button", { name: /cancelar/i }));
    await user.keyboard("{Escape}");

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("cancelar no llama al cierre y cierra el diálogo", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /cancelar/i }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("muestra la confirmación de éxito tras confirmar el cierre", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(closeMock).toHaveBeenCalledTimes(1);
  });

  it("si la caja ya está cerrada muestra un estado informativo y no el formulario", async () => {
    getByIdMock.mockResolvedValue(
      makeRegister({
        status: "CLOSED",
        closedAt: "2026-11-20T23:00:00.000Z",
        countedAmount: 150_000,
      }),
    );
    renderPage();

    expect(
      await screen.findByRole("heading", { name: /ya está cerrada/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/monto contado físicamente/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /ver historial/i }),
    ).toHaveAttribute("href", "/cajas/historial");
  });

  it("trata como cerrada una caja con fecha de cierre aunque no traiga estado", async () => {
    getByIdMock.mockResolvedValue(
      makeRegister({ status: undefined, closedAt: "2026-11-20T23:00:00.000Z" }),
    );
    renderPage();

    expect(
      await screen.findByRole("heading", { name: /ya está cerrada/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/monto contado físicamente/i),
    ).not.toBeInTheDocument();
  });

  it("si el cierre falla cierra el diálogo, muestra el error y permite reintentar", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    closeMock.mockRejectedValueOnce(new Error("Fallo de red"));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(
      (await screen.findAllByText(/no se pudo cerrar la caja/i)).length,
    ).toBeGreaterThan(0);
    expect(closeMock).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /confirmar cierre de caja/i }),
    );
    const retryDialog = await screen.findByRole("alertdialog");
    await user.click(
      within(retryDialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
    expect(closeMock).toHaveBeenCalledTimes(2);
  });

  it("tras cerrar con éxito sigue mostrando el éxito aunque la nueva consulta traiga la caja CERRADA", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockResolvedValue(
        makeRegister({
          status: "CLOSED",
          closedAt: "2026-11-20T23:00:00.000Z",
          countedAmount: 150_000,
        }),
      );
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
    await waitFor(() => expect(getByIdMock.mock.calls.length).toBeGreaterThan(1));
    expect(
      screen.queryByRole("heading", { name: /ya está cerrada/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
  });

  it("tras cerrar con éxito sigue mostrando el éxito aunque la nueva consulta falle", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockRejectedValue(new Error("Sin conexión"));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
    await waitFor(() => expect(getByIdMock.mock.calls.length).toBeGreaterThan(1));
    expect(
      screen.queryByText(/no pudimos consultar la caja/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
  });

  it("si el cierre falla porque otra persona ya cerró la caja, vuelve a consultar y lo informa", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockResolvedValue(
        makeRegister({
          status: "CLOSED",
          closedAt: "2026-11-20T23:00:00.000Z",
          countedAmount: 150_000,
        }),
      );
    closeMock.mockRejectedValueOnce(new Error("La caja ya está cerrada"));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /esta caja ya está cerrada/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/monto contado físicamente/i),
    ).not.toBeInTheDocument();
  });
});

describe("CloseCashRegister - foco en errores", () => {
  it("enviar vacío mueve el foco al monto contado", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    const { user } = renderPage();

    const input = await screen.findByLabelText(/monto contado físicamente/i);
    await user.click(
      screen.getByRole("button", { name: /confirmar cierre de caja/i }),
    );

    await waitFor(() => expect(input).toHaveFocus());
  });

  describe("importes con decimales o ambiguos", () => {
    it("vacío muestra 'Ingresa el monto contado.' y no pide confirmar", async () => {
      getByIdMock.mockResolvedValue(makeRegister());
      const { user } = renderPage();

      await screen.findByLabelText(/monto contado físicamente/i);
      await user.click(
        screen.getByRole("button", { name: /confirmar cierre de caja/i }),
      );

      expect(
        await screen.findByText("Ingresa el monto contado."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(closeMock).not.toHaveBeenCalled();
    });

    it.each([["45.00"], ["4500,50"], ["1.500,000"], ["1.500.00"]])(
      "con %s no pide confirmar ni cierra, y pide pesos enteros",
      async (text) => {
        getByIdMock.mockResolvedValue(makeRegister());
        const { user } = renderPage();

        await fillAndSubmit(user, text);

        expect(
          await screen.findByText(
            "Escribe un monto contado válido en pesos enteros, sin centavos.",
          ),
        ).toBeInTheDocument();
        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
        expect(closeMock).not.toHaveBeenCalled();
      },
    );
  });
});
