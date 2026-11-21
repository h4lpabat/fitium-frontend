import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";
import {
  INVENTORY_MOVEMENTS_QUERY_KEY,
  type InventoryMovementFilters,
  type InventoryMovementSummary,
} from "@/types/inventory.type";

import { InventoryMovements } from "./inventory-movements";

const { getInventoryMovements, getProducts } = vi.hoisted(() => ({
  getInventoryMovements: vi.fn(),
  getProducts: vi.fn(),
}));

vi.mock("@/api/inventory.api", () => ({
  getInventoryMovements,
  getInventoryErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

vi.mock("@/api/product.api", () => ({
  getProducts,
}));

const product = {
  id: "prod-1",
  name: "Proteína whey",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

const movements: InventoryMovementSummary[] = [
  {
    id: "mov-1",
    productId: "prod-1",
    quantity: 5,
    type: "IN",
    createdAt: "2026-03-12T10:00:00.000Z",
  },
  {
    id: "mov-2",
    productId: "prod-1",
    quantity: -2,
    type: "SALE",
    createdAt: "2026-03-13T10:00:00.000Z",
  },
];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function statusWithText(text: string) {
  return screen
    .getAllByRole("status")
    .find((element) => element.textContent?.trim() === text);
}

describe("InventoryMovements - accesibilidad", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getInventoryMovements.mockImplementation(
      (filters: InventoryMovementFilters = {}) =>
        Promise.resolve(
          filters.type ? [] : movements,
        ),
    );
  });

  it("anuncia el número de resultados en una región de estado", async () => {
    renderWithProviders(<InventoryMovements />);

    await screen.findByRole("heading", { name: "Movimientos registrados" });
    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
  });

  it("los selectores de fecha incluyen la etiqueta y el valor en su nombre", async () => {
    renderWithProviders(<InventoryMovements />);

    expect(
      await screen.findByRole("button", { name: "Desde Sin límite" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hasta Sin límite" }),
    ).toBeInTheDocument();
  });

  it("anuncia «sin resultados» y tras «Limpiar filtros» el foco no cae en body", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await user.click(await screen.findByRole("button", { name: "Entradas" }));
    await waitFor(() =>
      expect(
        statusWithText("Sin movimientos con estos filtros"),
      ).toBeDefined(),
    );

    const clearButtons = screen.getAllByRole("button", {
      name: /limpiar filtros/i,
    });
    await user.click(clearButtons[clearButtons.length - 1]);

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /limpiar filtros/i }),
      ).not.toBeInTheDocument(),
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("heading", { name: "Filtros" })).toHaveFocus();
  });

  it("Reintentar no se deshabilita, no relanza y al cargar enfoca la lista", async () => {
    const retry = deferred<InventoryMovementSummary[]>();
    getInventoryMovements
      .mockRejectedValueOnce(new Error("sin red"))
      .mockImplementationOnce(() => retry.promise);

    const { user } = renderWithProviders(<InventoryMovements />);

    const button = await screen.findByRole("button", { name: /reintentar/i });
    await user.click(button);

    await waitFor(() =>
      expect(button).toHaveAttribute("aria-disabled", "true"),
    );
    expect(button).toBeEnabled();
    expect(button).toHaveFocus();
    expect(statusWithText("Cargando…")).toBeDefined();

    await user.click(button);
    expect(getInventoryMovements).toHaveBeenCalledTimes(2);

    await act(async () => {
      retry.resolve(movements);
      await retry.promise;
    });

    const heading = await screen.findByRole("heading", {
      name: "Movimientos registrados",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(document.activeElement).not.toBe(document.body);
  });

  it("el número de resultados se anuncia una sola vez (la paginación no es región viva)", async () => {
    renderWithProviders(<InventoryMovements />);

    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
    const announcers = screen
      .getAllByRole("status")
      .filter((element) => /resultado|Mostrando/.test(element.textContent ?? ""));
    expect(announcers).toHaveLength(1);
    expect(screen.getByText(/Mostrando/)).toBeInTheDocument();
  });

  describe("reintentar tras un error al cambiar un filtro (datos previos)", () => {
    function failFilteredOnce(retry: ReturnType<typeof deferred<InventoryMovementSummary[]>>) {
      let filteredCalls = 0;
      getInventoryMovements.mockImplementation(
        (filters: InventoryMovementFilters = {}) => {
          if (!filters.type) return Promise.resolve(movements);
          filteredCalls += 1;
          return filteredCalls === 1
            ? Promise.reject(new Error("Fallo al filtrar"))
            : retry.promise;
        },
      );
    }

    it("mantiene el error estable, no muestra la tabla vieja y si vuelve a fallar el foco no cae en body", async () => {
      const retry = deferred<InventoryMovementSummary[]>();
      failFilteredOnce(retry);
      const { user } = renderWithProviders(<InventoryMovements />);

      await user.click(await screen.findByRole("button", { name: "Entradas" }));
      const button = await screen.findByRole("button", { name: /reintentar/i });
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Fallo al filtrar");

      await user.click(button);

      await waitFor(() =>
        expect(button).toHaveAttribute("aria-disabled", "true"),
      );
      expect(button).toBeInTheDocument();
      expect(button).toHaveFocus();
      expect(
        screen.queryByRole("heading", { name: "Movimientos registrados" }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toBe(alert);
      expect(alert).toHaveTextContent("Fallo al filtrar");

      await act(async () => {
        retry.reject(new Error("Fallo al filtrar"));
        await retry.promise.catch(() => undefined);
      });

      await waitFor(() =>
        expect(button).toHaveAttribute("aria-disabled", "false"),
      );
      expect(button).toBeInTheDocument();
      expect(document.activeElement).not.toBe(document.body);
      expect(button).toHaveFocus();
      expect(alert).toHaveTextContent("Fallo al filtrar");
    });

    it("si el reintento funciona muestra la tabla filtrada y enfoca su encabezado", async () => {
      const retry = deferred<InventoryMovementSummary[]>();
      failFilteredOnce(retry);
      const { user } = renderWithProviders(<InventoryMovements />);

      await user.click(await screen.findByRole("button", { name: "Entradas" }));
      await user.click(await screen.findByRole("button", { name: /reintentar/i }));

      await act(async () => {
        retry.resolve([movements[0]]);
        await retry.promise;
      });

      const heading = await screen.findByRole("heading", {
        name: "Movimientos registrados",
      });
      await waitFor(() => expect(heading).toHaveFocus());
      await waitFor(() => expect(statusWithText("1 resultado")).toBeDefined());
    });
  });

  it("tras limpiar filtros, los datos provisionales vacíos no muestran «Todavía no hay movimientos»", async () => {
    const { user, queryClient } = renderWithProviders(<InventoryMovements />);

    await user.click(await screen.findByRole("button", { name: "Entradas" }));
    await waitFor(() =>
      expect(statusWithText("Sin movimientos con estos filtros")).toBeDefined(),
    );

    // La consulta sin filtros ya no está en caché (p. ej. la recolectó gcTime).
    queryClient.removeQueries({
      queryKey: [...INVENTORY_MOVEMENTS_QUERY_KEY, {}],
      exact: true,
    });
    const unfiltered = deferred<InventoryMovementSummary[]>();
    getInventoryMovements.mockImplementation(() => unfiltered.promise);

    const clearButtons = screen.getAllByRole("button", {
      name: /limpiar filtros/i,
    });
    await user.click(clearButtons[clearButtons.length - 1]);

    expect(screen.queryByText("Todavía no hay movimientos")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Filtros" })).toHaveFocus();

    await act(async () => {
      unfiltered.resolve(movements);
      await unfiltered.promise;
    });
    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
    expect(document.activeElement).not.toBe(document.body);
  });
});
