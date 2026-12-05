import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth/store/auth.store";
import { renderWithProviders } from "@/shared/test/render";

import { useLoginForm } from "./use-login-form";

const { login, getLoginErrorMessage } = vi.hoisted(() => ({
  login: vi.fn(),
  getLoginErrorMessage: vi.fn(() => "Correo o contraseña incorrectos."),
}));

vi.mock("@/features/auth/api/auth.api", () => ({
  login,
  getLoginErrorMessage,
}));

function LoginFormHarness() {
  const {
    register,
    errors,
    isPending,
    shouldShowSessionExpiredNotice,
    handleFormSubmit,
  } = useLoginForm();

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <label htmlFor="email">Correo</label>
      <input id="email" {...register("email")} />
      <label htmlFor="password">Clave</label>
      <input id="password" type="password" {...register("password")} />
      <button type="submit">Enviar</button>
      <output aria-label="notice">
        {shouldShowSessionExpiredNotice ? "expired" : "none"}
      </output>
      <output aria-label="pending">{isPending ? "yes" : "no"}</output>
      <output aria-label="email error">{errors.email?.message ?? ""}</output>
      <output aria-label="server error">
        {errors.root?.server?.message ?? ""}
      </output>
    </form>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    user: null,
    sessionUpdatedAt: 0,
    endReason: null,
  });
});

describe("useLoginForm", () => {
  it("shows the session expired notice only when the last session expired", () => {
    useAuthStore.getState().clearSession("expired");
    renderWithProviders(<LoginFormHarness />);

    expect(screen.getByLabelText("notice")).toHaveTextContent("expired");
  });

  it("hides the session expired notice when there was no expiration", () => {
    renderWithProviders(<LoginFormHarness />);

    expect(screen.getByLabelText("notice")).toHaveTextContent("none");
  });

  it("does not call the server when the values are invalid", async () => {
    const { user } = renderWithProviders(<LoginFormHarness />);

    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(screen.getByLabelText("email error")).toHaveTextContent(
        "Ingresa un correo electrónico válido.",
      ),
    );
    expect(login).not.toHaveBeenCalled();
  });

  it("on a server error stores the message, hides the expired notice and focuses the password", async () => {
    useAuthStore.getState().clearSession("expired");
    login.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<LoginFormHarness />);

    await user.type(screen.getByLabelText("Correo"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Clave"), "secreto123");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(screen.getByLabelText("server error")).toHaveTextContent(
        "Correo o contraseña incorrectos.",
      ),
    );
    expect(screen.getByLabelText("notice")).toHaveTextContent("none");
    expect(screen.getByLabelText("Clave")).toHaveFocus();
    expect(login).toHaveBeenCalledWith("ana@fitium.app", "secreto123");
  });

  it("clears the previous server error on a new attempt", async () => {
    login.mockRejectedValueOnce(new Error("boom"));
    const { user } = renderWithProviders(<LoginFormHarness />);

    await user.type(screen.getByLabelText("Correo"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Clave"), "secreto123");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    await waitFor(() =>
      expect(screen.getByLabelText("server error")).not.toBeEmptyDOMElement(),
    );

    login.mockImplementation(() => new Promise(() => {}));
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(screen.getByLabelText("server error")).toBeEmptyDOMElement(),
    );
    expect(screen.getByLabelText("pending")).toHaveTextContent("yes");
  });
});
