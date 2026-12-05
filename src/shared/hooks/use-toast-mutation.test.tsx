import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionExpiredError, UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import { createTestQueryClient } from "@/shared/test/render";

import { useToastMutation, type UseToastMutationOptions } from "./use-toast-mutation";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function serverError(message: string) {
  const config = { method: "post", url: "/categories", headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status: 409,
    statusText: "Conflict",
    headers: {},
    config,
    data: { message },
  });
}

function uncertainWriteError() {
  const config = { method: "post", url: "/categories", headers: new AxiosHeaders() };
  return new AxiosError("timeout", "ECONNABORTED", config);
}

function setup(
  options: Partial<UseToastMutationOptions<string, { name: string }>> = {},
) {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const mutationFn = vi.fn<(variables: { name: string }) => Promise<string>>();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(
    () =>
      useToastMutation({
        mutationFn,
        errorTitle: "No se pudo crear la categoría",
        ...options,
      }),
    { wrapper },
  );

  return { result, mutationFn, invalidate, queryClient };
}

describe("useToastMutation", () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.warning).mockClear();
  });

  it("al tener éxito muestra el toast de éxito, invalida las claves y llama a onSuccess", async () => {
    const onSuccess = vi.fn();
    const { result, mutationFn, invalidate } = setup({
      invalidateKeys: [["categories"], ["products"]],
      successToast: (_data, variables) => ({
        title: "Categoría creada",
        description: `"${variables.name}" ya está disponible.`,
      }),
      onSuccess,
    });
    mutationFn.mockResolvedValue("ok");

    act(() => result.current.mutate({ name: "Bebidas" }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toast.success).toHaveBeenCalledWith("Categoría creada", {
      description: '"Bebidas" ya está disponible.',
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["products"] });
    expect(onSuccess).toHaveBeenCalledWith("ok", { name: "Bebidas" });
  });

  it("acepta un título fijo como toast de éxito", async () => {
    const { result, mutationFn } = setup({ successToast: "Guardado" });
    mutationFn.mockResolvedValue("ok");

    act(() => result.current.mutate({ name: "x" }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toast.success).toHaveBeenCalledWith("Guardado", { description: undefined });
  });

  describe("errorDisplay: toast (por defecto)", () => {
    it("muestra un único toast de error con el mensaje del servidor y no expone mensaje en línea", async () => {
      const onError = vi.fn();
      const { result, mutationFn, invalidate } = setup({
        invalidateKeys: [["categories"]],
        onError,
      });
      const error = serverError("Ya existe una categoría con ese nombre.");
      mutationFn.mockRejectedValue(error);

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith("No se pudo crear la categoría", {
        description: "Ya existe una categoría con ese nombre.",
      });
      expect(result.current.errorMessage).toBeNull();
      expect(invalidate).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith(error, { name: "x" });
    });

    it("usa errorFallback cuando el error no trae mensaje", async () => {
      const { result, mutationFn } = setup({
        errorFallback: "Revisa los datos e inténtalo de nuevo.",
      });
      mutationFn.mockRejectedValue("algo raro");

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.error).toHaveBeenCalledWith("No se pudo crear la categoría", {
        description: "Revisa los datos e inténtalo de nuevo.",
      });
    });

    it("con escritura incierta avisa (sin toast de error) e invalida por si se guardó", async () => {
      const { result, mutationFn, invalidate } = setup({
        invalidateKeys: [["categories"]],
      });
      mutationFn.mockRejectedValue(uncertainWriteError());

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.error).not.toHaveBeenCalled();
      expect(toast.warning).toHaveBeenCalledTimes(1);
      expect(toast.warning).toHaveBeenCalledWith(expect.any(String), {
        description: UNCERTAIN_WRITE_MESSAGE,
      });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
    });
  });

  describe("errorDisplay: inline", () => {
    it("no exige errorTitle (solo se usa en el toast)", async () => {
      const queryClient = createTestQueryClient();
      const mutationFn = vi
        .fn<(variables: { name: string }) => Promise<string>>()
        .mockRejectedValue(serverError("Nombre duplicado."));
      const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );
      const { result } = renderHook(
        () => useToastMutation({ mutationFn, errorDisplay: "inline" }),
        { wrapper },
      );

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.errorMessage).toBe("Nombre duplicado."));
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("no muestra toast y expone el mensaje para el Alert del formulario", async () => {
      const { result, mutationFn } = setup({ errorDisplay: "inline" });
      mutationFn.mockRejectedValue(serverError("Nombre duplicado."));

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.error).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
      expect(result.current.errorMessage).toBe("Nombre duplicado.");
    });

    it("con escritura incierta expone el mensaje de escritura incierta, sin toast", async () => {
      const { result, mutationFn } = setup({ errorDisplay: "inline" });
      mutationFn.mockRejectedValue(uncertainWriteError());

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.warning).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
      expect(result.current.errorMessage).toBe(UNCERTAIN_WRITE_MESSAGE);
    });

    it("reset() borra el mensaje en línea", async () => {
      const { result, mutationFn } = setup({ errorDisplay: "inline" });
      mutationFn.mockRejectedValue(serverError("Nombre duplicado."));

      act(() => result.current.mutate({ name: "x" }));
      await waitFor(() => expect(result.current.errorMessage).toBe("Nombre duplicado."));

      act(() => result.current.reset());

      await waitFor(() => expect(result.current.errorMessage).toBeNull());
    });
  });

  it.each(["toast", "inline"] as const)(
    "con sesión expirada no muestra ningún error (%s)",
    async (errorDisplay) => {
      const { result, mutationFn } = setup({ errorDisplay });
      mutationFn.mockRejectedValue(new SessionExpiredError());

      act(() => result.current.mutate({ name: "x" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(toast.error).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
      expect(result.current.errorMessage).toBeNull();
    },
  );
});
