import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth/store/auth.store";
import { renderWithProviders } from "@/shared/test/render";

import { ChangePasswordForm } from "./change-password-form";

const { changePassword } = vi.hoisted(() => ({ changePassword: vi.fn() }));

vi.mock("@/features/auth/api/auth.api", () => ({ changePassword, logout: vi.fn() }));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "a",
    refreshToken: "r",
    user: { id: "u-1", name: "Ana" },
    sessionUpdatedAt: 1,
    endReason: null,
  });
});

async function fillValidPasswords(
  user: ReturnType<typeof renderWithProviders>["user"],
) {
  await user.type(screen.getByLabelText("Contraseña actual"), "abcdefgh");
  await user.type(screen.getByLabelText("Contraseña nueva"), "nueva1234");
  await user.type(
    screen.getByLabelText("Confirmar contraseña nueva"),
    "nueva1234",
  );
}

describe("ChangePasswordForm", () => {
  it("submits the passwords and notifies the change", async () => {
    changePassword.mockResolvedValue(null);
    const onPasswordChanged = vi.fn();
    const { user } = renderWithProviders(
      <ChangePasswordForm onPasswordChanged={onPasswordChanged} />,
    );

    await fillValidPasswords(user);
    await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));

    await waitFor(() => expect(onPasswordChanged).toHaveBeenCalledTimes(1));
    expect(changePassword).toHaveBeenCalledWith("u-1", "abcdefgh", "nueva1234");
  });

  it("shows the error inline, focuses the current password and does not notify", async () => {
    changePassword.mockRejectedValue(new Error("boom"));
    const onPasswordChanged = vi.fn();
    const { user } = renderWithProviders(
      <ChangePasswordForm onPasswordChanged={onPasswordChanged} />,
    );

    await fillValidPasswords(user);
    await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));

    expect(
      await screen.findByText("No pudimos cambiar la contraseña"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText("Contraseña actual")).toHaveFocus(),
    );
    expect(onPasswordChanged).not.toHaveBeenCalled();
  });
});
