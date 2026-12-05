import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth/store/auth.store";
import { createTestQueryClient } from "@/shared/test/render";

import { useChangeUserPasswordMutation } from "./use-change-user-password-mutation";

const { changePassword } = vi.hoisted(() => ({ changePassword: vi.fn() }));

vi.mock("@/features/auth/api/auth.api", () => ({ changePassword, logout: vi.fn() }));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const passwordValues = {
  currentPassword: "abcdefgh",
  newPassword: "nueva1234",
  confirmPassword: "nueva1234",
};

function setSignedInUser(user: { id: string; name: string } | null) {
  useAuthStore.setState({
    accessToken: user ? "a" : null,
    refreshToken: user ? "r" : null,
    user,
    sessionUpdatedAt: 1,
    endReason: null,
  });
}

function renderChangePasswordMutation() {
  const queryClient = createTestQueryClient();
  const onChanged = vi.fn();
  const onFailed = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useChangeUserPasswordMutation({ onChanged, onFailed }),
    { wrapper },
  );
  return { result, onChanged, onFailed };
}

describe("useChangeUserPasswordMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setSignedInUser({ id: "u-1", name: "Ana" });
  });

  it("sends the signed-in user id with the current and new passwords and notifies success", async () => {
    changePassword.mockResolvedValue(null);
    const { result, onChanged, onFailed } = renderChangePasswordMutation();

    act(() => result.current.mutate(passwordValues));

    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(changePassword).toHaveBeenCalledWith("u-1", "abcdefgh", "nueva1234");
    expect(onFailed).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("keeps the error inline with the fallback message, without a toast, and notifies the failure", async () => {
    changePassword.mockRejectedValue({});
    const { result, onChanged, onFailed } = renderChangePasswordMutation();

    act(() => result.current.mutate(passwordValues));

    await waitFor(() => expect(onFailed).toHaveBeenCalledTimes(1));
    expect(result.current.errorMessage).toBe(
      "Verifica tu contraseña actual e inténtalo de nuevo.",
    );
    expect(onChanged).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("fails without calling the API when there is no signed-in user", async () => {
    setSignedInUser(null);
    const { result, onFailed } = renderChangePasswordMutation();

    act(() => result.current.mutate(passwordValues));

    await waitFor(() => expect(onFailed).toHaveBeenCalledTimes(1));
    expect(changePassword).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBe(
      "No se identificó el usuario que intenta cambiar la contraseña.",
    );
  });
});
