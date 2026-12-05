import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import {
  isNotFoundError,
  useSafeStatusToggle,
} from "./use-safe-status-toggle";

function setup(getCurrentStatus: (id: string) => Promise<boolean | null>) {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const toggleStatus = vi.fn().mockResolvedValue({});
  const onToggled = vi.fn();
  const onAlreadyInTarget = vi.fn();
  const onNotFound = vi.fn();
  const onError = vi.fn();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(
    () =>
      useSafeStatusToggle({
        queryKey: ["things"],
        getCurrentStatus,
        toggleStatus,
        onToggled,
        onAlreadyInTarget,
        onNotFound,
        onError,
      }),
    { wrapper },
  );

  return {
    result,
    invalidate,
    toggleStatus,
    onToggled,
    onAlreadyInTarget,
    onNotFound,
    onError,
  };
}

describe("useSafeStatusToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("si el estado actual coincide con el visto, cambia el estado una vez", async () => {
    const ctx = setup(vi.fn().mockResolvedValue(true));

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: true }));

    await waitFor(() => expect(ctx.onToggled).toHaveBeenCalledTimes(1));
    expect(ctx.toggleStatus).toHaveBeenCalledTimes(1);
    expect(ctx.toggleStatus).toHaveBeenCalledWith("a");
    expect(ctx.invalidate).toHaveBeenCalledWith({ queryKey: ["things"] });
  });

  it("si ya está en el estado deseado, no cambia nada y avisa", async () => {
    const ctx = setup(vi.fn().mockResolvedValue(false));

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: true }));

    await waitFor(() => expect(ctx.onAlreadyInTarget).toHaveBeenCalledTimes(1));
    expect(ctx.toggleStatus).not.toHaveBeenCalled();
    expect(ctx.onToggled).not.toHaveBeenCalled();
    expect(ctx.invalidate).toHaveBeenCalledWith({ queryKey: ["things"] });
  });

  it("si el elemento ya no existe, no cambia nada y avisa", async () => {
    const ctx = setup(vi.fn().mockResolvedValue(null));

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: false }));

    await waitFor(() => expect(ctx.onNotFound).toHaveBeenCalledTimes(1));
    expect(ctx.toggleStatus).not.toHaveBeenCalled();
    expect(ctx.invalidate).toHaveBeenCalledWith({ queryKey: ["things"] });
  });

  it("si no se puede consultar el estado actual, no cambia nada y reporta error", async () => {
    const ctx = setup(vi.fn().mockRejectedValue(new Error("red")));

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: true }));

    await waitFor(() => expect(ctx.onError).toHaveBeenCalledTimes(1));
    expect(ctx.toggleStatus).not.toHaveBeenCalled();
  });

  it("si el cambio queda en incertidumbre (timeout tras enviar), invalida la lista y reporta el error", async () => {
    const ctx = setup(vi.fn().mockResolvedValue(true));
    const config = {
      method: "post",
      url: "/things/a/change-status",
      headers: new AxiosHeaders(),
    };
    ctx.toggleStatus.mockRejectedValue(
      new AxiosError("timeout", "ECONNABORTED", config),
    );

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: true }));

    await waitFor(() => expect(ctx.onError).toHaveBeenCalledTimes(1));
    expect(ctx.invalidate).toHaveBeenCalledWith({ queryKey: ["things"] });
  });

  it("un error normal (p. ej. 409) no invalida la lista", async () => {
    const ctx = setup(vi.fn().mockResolvedValue(true));
    ctx.toggleStatus.mockRejectedValue(new Error("boom"));

    act(() => ctx.result.current.mutate({ id: "a", seenStatus: true }));

    await waitFor(() => expect(ctx.onError).toHaveBeenCalledTimes(1));
    expect(ctx.invalidate).not.toHaveBeenCalled();
  });
});

describe("isNotFoundError", () => {
  it("reconoce un 404 de axios y nada más", () => {
    const make = (status: number) =>
      new AxiosError("x", "ERR", undefined, undefined, {
        status,
        statusText: "",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {},
      });

    expect(isNotFoundError(make(404))).toBe(true);
    expect(isNotFoundError(make(500))).toBe(false);
    expect(isNotFoundError(new Error("x"))).toBe(false);
  });
});
