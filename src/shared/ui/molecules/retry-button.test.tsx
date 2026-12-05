import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { renderWithProviders } from "@/shared/test/render";

type Status = "error" | "loading" | "ok";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function Harness({
  onRetry,
  focusTarget = "loaded-title",
}: {
  onRetry: () => Promise<Status>;
  focusTarget?: string;
}) {
  const [status, setStatus] = useState<Status>("error");

  if (status === "ok") {
    return (
      <section>
        <h2 id="loaded-title" tabIndex={-1}>
          Lista cargada
        </h2>
      </section>
    );
  }

  return (
    <div role="alert">
      <p>No pudimos cargar</p>
      <RetryButton
        isRetrying={status === "loading"}
        focusTarget={focusTarget}
        onRetry={async () => {
          setStatus("loading");
          setStatus(await onRetry());
        }}
      />
    </div>
  );
}

describe("RetryButton", () => {
  it("no se deshabilita: usa aria-disabled y anuncia «Cargando…» mientras carga", async () => {
    const pending = deferred();
    const { user } = renderWithProviders(
      <Harness onRetry={() => pending.promise.then(() => "error" as const)} />,
    );

    const button = screen.getByRole("button", { name: /reintentar/i });
    await user.click(button);

    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");

    await act(async () => {
      pending.resolve();
      await pending.promise;
    });

    expect(button).toHaveAttribute("aria-disabled", "false");
    expect(button).toHaveFocus();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("no relanza la carga si ya está cargando", async () => {
    const pending = deferred();
    const onRetry = vi.fn(() => pending.promise.then(() => "error" as const));
    const { user } = renderWithProviders(<Harness onRetry={onRetry} />);

    const button = screen.getByRole("button", { name: /reintentar/i });
    await user.click(button);
    await user.click(button);
    await user.keyboard("{Enter}");

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("al terminar la carga mueve el foco a la región cargada y no lo deja en body", async () => {
    const pending = deferred();
    const { user } = renderWithProviders(
      <Harness onRetry={() => pending.promise.then(() => "ok" as const)} />,
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    await act(async () => {
      pending.resolve();
      await pending.promise;
    });

    const heading = await screen.findByRole("heading", {
      name: "Lista cargada",
    });
    expect(heading).toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  it("si el destino no existe, enfoca el primer h1 de la página", async () => {
    const pending = deferred();
    const { user } = renderWithProviders(
      <>
        <h1>Movimientos</h1>
        <Harness
          focusTarget="no-existe"
          onRetry={() => pending.promise.then(() => "ok" as const)}
        />
      </>,
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });

    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
});
