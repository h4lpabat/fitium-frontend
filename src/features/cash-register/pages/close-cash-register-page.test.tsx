import { screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { closeCashRegister, getCashRegisterCloseDetail } from "@/features/cash-register/api/cash-register.api";
import { SessionExpiredError, UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import { CloseCashRegister } from "@/features/cash-register/pages/close-cash-register-page";
import { renderWithProviders } from "@/shared/test/render";
import type {
  CashRegister,
  CashRegisterCloseDetail,
} from "@/features/cash-register/types/cash-register.type";

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>();

  return {
    ...original,
    getCashRegisterCloseDetail: vi.fn(),
    closeCashRegister: vi.fn(),
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const getByIdMock = vi.mocked(getCashRegisterCloseDetail);
const closeMock = vi.mocked(closeCashRegister);

function makeRegister(
  overrides: Partial<CashRegisterCloseDetail> = {},
): CashRegisterCloseDetail {
  return {
    id: "1",
    registerNumber: 12,
    initialAmount: 100_000,
    openedAt: "2026-11-20T13:00:00.000Z",
    status: "OPEN",
    closedAt: null,
    cashMovement: 50_000,
    expectedAmount: 150_000,
    countedAmount: null,
    ...overrides,
  };
}

const closedResult: CashRegister = {
  id: "1",
  registerNumber: 12,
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

  it("names the register being closed", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    renderPage();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Cerrar caja C-0012" }),
    ).toBeInTheDocument();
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

  it("vuelve a consultar los montos antes de confirmar para que la diferencia esté al día", async () => {
    // Another device registered a $20.000 cash sale while the cashier counted.
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ cashMovement: 50_000, expectedAmount: 150_000 }))
      .mockResolvedValue(makeRegister({ cashMovement: 70_000, expectedAmount: 170_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "170000");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).not.toHaveTextContent(/sobrante/i);
    expect(dialog).not.toHaveTextContent(/20\.000/);
    expect(getByIdMock).toHaveBeenCalledTimes(2);
  });

  it("si no se pueden refrescar los montos no pide confirmar ni cierra", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockRejectedValue(new Error("Sin conexión"));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    expect(
      await screen.findByText(/no pudimos consultar la caja/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("si al refrescar la caja ya fue cerrada por otra persona, lo informa y no pide confirmar", async () => {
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

    expect(
      await screen.findByRole("heading", { name: /ya está cerrada/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("si al refrescar la caja ya no existe, lo informa y no pide confirmar", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockResolvedValue(null);
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    expect(
      await screen.findByText(/no encontramos esa caja/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("mientras revisa los montos el botón dice 'Verificando montos…', no 'Cerrando caja…'", async () => {
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
      .mockImplementation(() => new Promise<CashRegisterCloseDetail>(() => {}));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");

    expect(
      await screen.findByRole("button", { name: /verificando montos/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/cerrando caja/i)).not.toBeInTheDocument();
  });

  it("tras cerrar muestra la diferencia que guardó el servidor", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    closeMock.mockResolvedValue({
      ...closedResult,
      expectedAmount: 153_000,
      countedAmount: 150_000,
      difference: -3_000,
    });
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirmar cierre/i }),
    );

    expect(
      await screen.findByText(/diferencia de -\$\s?3\.000/i),
    ).toBeInTheDocument();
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
      // Load + refresh before confirming: still open.
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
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
    // Load + refresh before confirming succeed; the read after closing fails.
    getByIdMock
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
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
    await waitFor(() => expect(getByIdMock.mock.calls.length).toBeGreaterThan(2));
    expect(
      screen.queryByText(/no pudimos consultar la caja/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /caja cerrada/i }),
    ).toBeInTheDocument();
  });

  it("si el cierre falla porque otra persona ya cerró la caja, vuelve a consultar y lo informa", async () => {
    getByIdMock
      // Load + refresh before confirming: still open.
      .mockResolvedValueOnce(makeRegister({ expectedAmount: 150_000 }))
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

function serverError(message: string) {
  const config = {
    method: "patch",
    url: "/cash-registers/1/close",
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
    method: "patch",
    url: "/cash-registers/1/close",
    headers: new AxiosHeaders(),
  };
  return new AxiosError("timeout", "ECONNABORTED", config);
}

async function confirmInDialog(user: ReturnType<typeof renderPage>["user"]) {
  const dialog = await screen.findByRole("alertdialog");
  await user.click(
    within(dialog).getByRole("button", { name: /confirmar cierre/i }),
  );
}

function resetMocks() {
  getByIdMock.mockReset();
  closeMock.mockReset();
  closeMock.mockResolvedValue(closedResult);
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.warning).mockClear();
}

describe("CloseCashRegister - caracterización de estados", () => {
  beforeEach(resetMocks);

  it("sin id en la dirección avisa y no consulta ni se queda cargando", async () => {
    renderWithProviders(<CloseCashRegister />, {
      route: "/cerrar/%20",
      path: "/cerrar/:id",
    });

    expect(
      await screen.findByRole("heading", { name: "No se identificó la caja" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /volver a caja/i })).toHaveAttribute(
      "href",
      "/cajas",
    );
    expect(screen.queryByText(/consultando la caja/i)).not.toBeInTheDocument();
    expect(getByIdMock).not.toHaveBeenCalled();
  });

  it("mientras carga muestra 'Consultando la caja'", async () => {
    getByIdMock.mockImplementation(() => new Promise(() => {}));
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Consultando la caja" }),
    ).toBeInTheDocument();
  });

  it("si la consulta falla muestra el error con Reintentar y Volver a caja, y reintentar carga el formulario", async () => {
    getByIdMock
      .mockRejectedValueOnce(new Error("Servidor caído"))
      .mockResolvedValue(makeRegister());
    const { user } = renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "No pudimos consultar la caja",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Servidor caído")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /volver a caja/i })).toHaveAttribute(
      "href",
      "/cajas",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(
      await screen.findByLabelText(/monto contado físicamente/i),
    ).toBeInTheDocument();
  });

  it("si la caja no existe muestra 'No encontramos esa caja'", async () => {
    getByIdMock.mockResolvedValue(null as unknown as CashRegisterCloseDetail);
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No encontramos esa caja" }),
    ).toBeInTheDocument();
  });

  it("con un monto inicial inválido muestra 'Los datos de la caja están incompletos'", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ initialAmount: Number.NaN }));
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "Los datos de la caja están incompletos",
      }),
    ).toBeInTheDocument();
  });

  it("la caja ya cerrada muestra la fecha de cierre y el enlace a caja", async () => {
    getByIdMock.mockResolvedValue(
      makeRegister({ status: "CLOSED", closedAt: "2026-11-20T23:00:00.000Z" }),
    );
    renderPage();

    await screen.findByRole("heading", { name: /ya está cerrada/i });
    expect(screen.getByText(/este turno se cerró el/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /volver a caja/i })).toHaveAttribute(
      "href",
      "/cajas",
    );
  });

  it("muestra el resumen: monto inicial, movimientos y esperado", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    renderPage();

    await screen.findByLabelText(/monto contado físicamente/i);
    expect(screen.getByText(/^\$\s?100\.000$/)).toBeInTheDocument();
    expect(screen.getByText(/^\+\$\s?50\.000$/)).toBeInTheDocument();
    expect(screen.getByText(/^\$\s?150\.000$/)).toBeInTheDocument();
  });

  it("con la caja abierta muestra los movimientos en efectivo y el monto esperado del turno", async () => {
    getByIdMock.mockResolvedValue(
      makeRegister({ initialAmount: 100_000, cashMovement: 80_000, expectedAmount: 180_000 }),
    );
    renderPage();

    await screen.findByLabelText(/monto contado físicamente/i);
    expect(screen.queryByText("No disponible")).not.toBeInTheDocument();
    expect(screen.getByText(/^\+\$\s?80\.000$/)).toBeInTheDocument();
    expect(screen.getByText(/^\$\s?180\.000$/)).toBeInTheDocument();
  });

  it("con montos dañados muestra 'No disponible' en movimientos y esperado", async () => {
    getByIdMock.mockResolvedValue(
      makeRegister({ cashMovement: Number.NaN, expectedAmount: null }),
    );
    renderPage();

    await screen.findByLabelText(/monto contado físicamente/i);
    expect(screen.getAllByText("No disponible")).toHaveLength(2);
  });

  it("muestra la vista previa y la diferencia en vivo (sobrante y cuadre)", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    const { user } = renderPage();

    const input = await screen.findByLabelText(/monto contado físicamente/i);
    expect(
      screen.getByText("Escribe el monto para ver cómo se interpretará."),
    ).toBeInTheDocument();

    await user.type(input, "155000");
    expect(screen.getAllByText(/se guardará:/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Sobrante en caja")).toBeInTheDocument();
    expect(screen.getByText(/^\+\$\s?5\.000$/)).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "150000");
    expect(screen.getByText("La caja cuadra perfectamente")).toBeInTheDocument();
  });

  it("pide confirmación con el mensaje de sobrante", async () => {
    getByIdMock.mockResolvedValue(makeRegister({ expectedAmount: 150_000 }));
    const { user } = renderPage();

    await fillAndSubmit(user, "155000");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/sobrante/i);
    expect(dialog).toHaveTextContent(/\$\s?5\.000/);
    expect(dialog).toHaveTextContent(/no se puede deshacer/i);
    expect(closeMock).not.toHaveBeenCalled();
  });

  it("al cancelar la confirmación el foco vuelve al botón de cierre", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /cancelar/i }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /confirmar cierre de caja/i }),
      ).toHaveFocus(),
    );
  });

  it("durante el cierre el monto es de solo lectura y el botón muestra 'Cerrando caja…'", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    closeMock.mockImplementation(() => new Promise<CashRegister>(() => {}));
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    await waitFor(() =>
      expect(
        within(screen.getByRole("alertdialog")).getByRole("button", {
          name: /cerrando caja/i,
        }),
      ).toBeInTheDocument(),
    );
    expect(document.getElementById("counted-amount")).toHaveAttribute(
      "readonly",
    );
  });

  it("al cerrar con éxito avisa, deja sin caja abierta y refresca las cajas", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    const { user, queryClient } = renderPage();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await fillAndSubmit(user, "155000");
    await confirmInDialog(user);

    await screen.findByRole("heading", { name: /caja cerrada/i });
    expect(toast.success).toHaveBeenCalledWith("Caja cerrada", {
      description: expect.stringMatching(
        /El turno se cerró con \$\s?155\.000 en efectivo\./,
      ),
    });
    expect(queryClient.getQueryData(["cash-registers", "open"])).toBeNull();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cash-registers"] });
    expect(
      screen.getByText(
        /monto contado de \$\s?155\.000 y una diferencia de \+\$\s?5\.000\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ver historial/i })).toHaveAttribute(
      "href",
      "/cajas/historial",
    );
  });

  it("si el cierre falla vuelve a consultar el detalle de la caja", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    closeMock.mockRejectedValueOnce(serverError("Error del servidor."));
    const { user, queryClient } = renderPage();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ["cash-registers", "detail", "1"],
      }),
    );
  });
});

describe("CloseCashRegister - piezas compartidas y foco", () => {
  beforeEach(resetMocks);

  it("el error del cierre se anuncia una sola vez (en línea, sin toast)", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    closeMock.mockRejectedValueOnce(
      serverError("La caja tiene ventas pendientes."),
    );
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La caja tiene ventas pendientes.",
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("con la sesión expirada no muestra ningún error", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    closeMock.mockRejectedValueOnce(new SessionExpiredError());
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("escritura incierta: avisa en línea que no sabemos si se cerró y refresca las cajas", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    closeMock.mockRejectedValueOnce(uncertainWriteError());
    const { user, queryClient } = renderPage();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      UNCERTAIN_WRITE_MESSAGE,
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cash-registers"] });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["cash-registers", "detail", "1"],
    });
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("tras confirmar el cierre el foco va al título del estado de éxito", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    const { user } = renderPage();

    await fillAndSubmit(user, "150000");
    await confirmInDialog(user);

    const heading = await screen.findByRole("heading", {
      name: /caja cerrada/i,
    });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it("el título de la tarjeta es un encabezado h2", async () => {
    getByIdMock.mockResolvedValue(makeRegister());
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Resumen y cierre del turno",
      }),
    ).toBeInTheDocument();
  });
});
