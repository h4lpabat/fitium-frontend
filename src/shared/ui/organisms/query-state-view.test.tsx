import {
  keepPreviousData,
  onlineManager,
  useQuery,
} from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { OFFLINE_MESSAGE } from "@/shared/api/http";

import { QueryStateView } from "./query-state-view";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

type HarnessProps = {
  fetcher: (filter: string) => Promise<string[]>;
  keepDataOnError?: boolean;
  enabled?: boolean;
  idle?: ReactNode;
  loading?: ReactNode;
  getErrorMessage?: (error: unknown, fallback: string) => string;
  errorFallback?: string;
};

function Harness({
  fetcher,
  keepDataOnError,
  enabled = true,
  idle,
  loading,
  getErrorMessage,
  errorFallback,
}: HarnessProps) {
  const [filter, setFilter] = useState("a");
  const query = useQuery({
    queryKey: ["things", filter],
    queryFn: () => fetcher(filter),
    retry: false,
    placeholderData: keepPreviousData,
    enabled,
  });

  return (
    <main>
      <h1 id="things-title">Cosas</h1>
      <button type="button" onClick={() => setFilter("b")}>
        Cambiar filtro
      </button>
      <button type="button" onClick={() => void query.refetch()}>
        Recargar
      </button>
      <QueryStateView
        query={query}
        loadingTitle="Cargando las cosas"
        errorTitle="No pudimos cargar las cosas"
        focusTarget="things-title"
        retryScope={filter}
        keepDataOnError={keepDataOnError}
        idle={idle}
        loading={loading}
        getErrorMessage={getErrorMessage}
        errorFallback={errorFallback}
        isEmpty={(data) => data.length === 0}
        empty={<p>Todavía no hay cosas</p>}
      >
        {(data, { isPlaceholderData }) => (
          <ul aria-label="Lista" data-placeholder={isPlaceholderData}>
            {data.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </QueryStateView>
    </main>
  );
}

function retryButton() {
  return screen.getByRole("button", { name: "Reintentar" });
}

afterEach(() => {
  onlineManager.setOnline(true);
});

describe("QueryStateView", () => {
  it("muestra la carga y luego el contenido con los datos", async () => {
    const request = deferred<string[]>();
    renderWithProviders(<Harness fetcher={() => request.promise} />);

    expect(screen.getByRole("heading", { name: "Cargando las cosas" })).toBeInTheDocument();

    await act(async () => request.resolve(["uno", "dos"]));

    expect(await screen.findByRole("list", { name: "Lista" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows the custom loading content (e.g. a skeleton) instead of the default one", async () => {
    const request = deferred<string[]>();
    renderWithProviders(
      <Harness
        fetcher={() => request.promise}
        loading={<p role="status" aria-label="Esqueleto de cosas" />}
      />,
    );

    expect(
      screen.getByRole("status", { name: "Esqueleto de cosas" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Cargando las cosas" }),
    ).not.toBeInTheDocument();

    await act(async () => request.resolve(["uno"]));

    expect(await screen.findByRole("list", { name: "Lista" })).toBeInTheDocument();
    expect(
      screen.queryByRole("status", { name: "Esqueleto de cosas" }),
    ).not.toBeInTheDocument();
  });

  it("muestra el estado vacío cuando isEmpty devuelve true", async () => {
    renderWithProviders(<Harness fetcher={async () => []} />);

    expect(await screen.findByText("Todavía no hay cosas")).toBeInTheDocument();
  });

  it("muestra el error con su mensaje y Reintentar; el mensaje no cambia durante el reintento", async () => {
    const fetcher = vi
      .fn<(filter: string) => Promise<string[]>>()
      .mockRejectedValueOnce(new Error("El servidor no respondió."));
    const retry = deferred<string[]>();
    fetcher.mockReturnValueOnce(retry.promise);

    const { user } = renderWithProviders(<Harness fetcher={fetcher} />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No pudimos cargar las cosas");
    expect(alert).toHaveTextContent("El servidor no respondió.");

    await user.click(retryButton());

    // Durante el reintento la consulta vuelve a «pending» y su error se
    // borra: el ErrorState sigue montado con el mismo mensaje.
    expect(screen.getByRole("alert")).toHaveTextContent("El servidor no respondió.");
    expect(screen.queryByRole("heading", { name: "Cargando las cosas" })).not.toBeInTheDocument();
    expect(retryButton()).toHaveAttribute("aria-disabled", "true");

    await act(async () => retry.resolve(["uno"]));

    expect(await screen.findByRole("list", { name: "Lista" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Cosas" })).toHaveFocus(),
    );
  });

  it("pasa el error y el fallback a un getErrorMessage de la forma (error, fallback)", async () => {
    const failure = new Error("boom");
    const getErrorMessage = vi.fn(
      (_error: unknown, fallback: string) => `Módulo: ${fallback}`,
    );

    renderWithProviders(
      <Harness
        fetcher={() => Promise.reject(failure)}
        getErrorMessage={getErrorMessage}
        errorFallback="Sin datos por ahora."
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Módulo: Sin datos por ahora.");
    expect(getErrorMessage).toHaveBeenCalledWith(failure, "Sin datos por ahora.");
  });

  it("si el reintento vuelve a fallar muestra el error nuevo", async () => {
    const fetcher = vi
      .fn<(filter: string) => Promise<string[]>>()
      .mockRejectedValueOnce(new Error("Primer fallo."))
      .mockRejectedValueOnce(new Error("Segundo fallo."));

    const { user } = renderWithProviders(<Harness fetcher={fetcher} />);

    await screen.findByText("Primer fallo.");
    await user.click(retryButton());

    expect(await screen.findByText("Segundo fallo.")).toBeInTheDocument();
    expect(retryButton()).toHaveAttribute("aria-disabled", "false");
  });

  describe("con datos previos (keepPreviousData)", () => {
    it("tras un error al cambiar de filtro, el reintento no vuelve a mostrar los datos del filtro anterior", async () => {
      const retry = deferred<string[]>();
      const fetcher = vi
        .fn<(filter: string) => Promise<string[]>>()
        .mockResolvedValueOnce(["de-a"])
        .mockRejectedValueOnce(new Error("Falló el filtro b."))
        .mockReturnValueOnce(retry.promise);

      const { user } = renderWithProviders(<Harness fetcher={fetcher} />);

      await screen.findByText("de-a");
      await user.click(screen.getByRole("button", { name: "Cambiar filtro" }));
      await screen.findByText("Falló el filtro b.");

      await user.click(retryButton());

      expect(screen.getByRole("alert")).toHaveTextContent("Falló el filtro b.");
      expect(screen.queryByText("de-a")).not.toBeInTheDocument();
      expect(retryButton()).toHaveAttribute("aria-disabled", "true");

      await act(async () => retry.resolve(["de-b"]));

      expect(await screen.findByText("de-b")).toBeInTheDocument();
    });

    it("pasa isPlaceholderData al contenido y no muestra vacío con datos de relleno", async () => {
      const next = deferred<string[]>();
      const fetcher = vi
        .fn<(filter: string) => Promise<string[]>>()
        .mockResolvedValueOnce([])
        .mockReturnValueOnce(next.promise);

      const { user } = renderWithProviders(<Harness fetcher={fetcher} />);

      await screen.findByText("Todavía no hay cosas");
      await user.click(screen.getByRole("button", { name: "Cambiar filtro" }));

      expect(screen.getByRole("list", { name: "Lista" })).toHaveAttribute(
        "data-placeholder",
        "true",
      );
      expect(screen.queryByText("Todavía no hay cosas")).not.toBeInTheDocument();

      await act(async () => next.resolve(["de-b"]));
      expect(await screen.findByText("de-b")).toBeInTheDocument();
    });
  });

  describe("error en segundo plano con datos en caché", () => {
    async function renderWithBackgroundError(keepDataOnError?: boolean) {
      const fetcher = vi
        .fn<(filter: string) => Promise<string[]>>()
        .mockResolvedValueOnce(["en-cache"])
        .mockRejectedValueOnce(new Error("Falló la recarga."));

      const view = renderWithProviders(
        <Harness fetcher={fetcher} keepDataOnError={keepDataOnError} />,
      );
      await screen.findByText("en-cache");
      await view.user.click(screen.getByRole("button", { name: "Recargar" }));
      await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
      return view;
    }

    it("por defecto muestra el error (comportamiento actual de las páginas)", async () => {
      await renderWithBackgroundError();

      expect(await screen.findByText("Falló la recarga.")).toBeInTheDocument();
    });

    it("con keepDataOnError sigue mostrando los datos", async () => {
      await renderWithBackgroundError(true);

      await waitFor(() => expect(screen.getByText("en-cache")).toBeInTheDocument());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  describe("consulta deshabilitada (enabled: false)", () => {
    it("no se queda en «Cargando» para siempre: no pinta la carga ni llama al servidor", () => {
      const fetcher = vi.fn<(filter: string) => Promise<string[]>>();

      renderWithProviders(<Harness fetcher={fetcher} enabled={false} />);

      expect(
        screen.queryByRole("heading", { name: "Cargando las cosas" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(fetcher).not.toHaveBeenCalled();
    });

    it("muestra el contenido de la prop `idle` si se indica", () => {
      renderWithProviders(
        <Harness
          fetcher={vi.fn()}
          enabled={false}
          idle={<p>Elige una caja para ver el detalle</p>}
        />,
      );

      expect(
        screen.getByText("Elige una caja para ver el detalle"),
      ).toBeInTheDocument();
    });
  });

  describe("sin red (consulta en pausa)", () => {
    it("en la primera carga no se queda en «Cargando»: avisa de que no hay conexión", async () => {
      onlineManager.setOnline(false);
      const fetcher = vi
        .fn<(filter: string) => Promise<string[]>>()
        .mockResolvedValue(["uno"]);

      renderWithProviders(<Harness fetcher={fetcher} />);

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("No pudimos cargar las cosas");
      expect(alert).toHaveTextContent(OFFLINE_MESSAGE);
      expect(retryButton()).toHaveAttribute("aria-disabled", "false");
      expect(fetcher).not.toHaveBeenCalled();

      act(() => onlineManager.setOnline(true));

      expect(await screen.findByText("uno")).toBeInTheDocument();
    });

    it("al reintentar sin red el botón no queda en «Cargando» y el mensaje se mantiene", async () => {
      const fetcher = vi
        .fn<(filter: string) => Promise<string[]>>()
        .mockRejectedValueOnce(new Error("El servidor no respondió."))
        .mockResolvedValue(["uno"]);

      const { user } = renderWithProviders(<Harness fetcher={fetcher} />);

      await screen.findByText("El servidor no respondió.");
      act(() => onlineManager.setOnline(false));

      await user.click(retryButton());

      expect(screen.getByRole("alert")).toHaveTextContent("El servidor no respondió.");
      expect(retryButton()).toHaveAttribute("aria-disabled", "false");
      expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();

      act(() => onlineManager.setOnline(true));

      expect(await screen.findByText("uno")).toBeInTheDocument();
    });
  });
});
