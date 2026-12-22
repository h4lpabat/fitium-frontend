import { screen, waitFor } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resetPassword } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { buildApiError } from "@/features/auth/test/api-error";
import { renderWithProviders } from "@/shared/test/render";

import { useResetPasswordForm } from "./use-reset-password-form";

vi.mock("@/features/auth/api/auth.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/auth/api/auth.api")>()),
  resetPassword: vi.fn(),
}));

function Harness() {
  const { register, isLinkRejected, errorMessage, handleFormSubmit } =
    useResetPasswordForm("the-token");

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <label htmlFor="new">Nueva</label>
      <input id="new" {...register("newPassword")} />
      <label htmlFor="confirm">Confirmar</label>
      <input id="confirm" {...register("confirmPassword")} />
      <button type="submit">Guardar</button>
      <output aria-label="rejected">{isLinkRejected ? "yes" : "no"}</output>
      <output aria-label="server error">{errorMessage}</output>
    </form>
  );
}

function LoginProbe() {
  const location = useLocation();
  return (
    <p>
      {location.pathname} {JSON.stringify(location.state)}
    </p>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

async function submitPassword() {
  const rendered = renderWithProviders(
    <Routes>
      <Route path="/reset" element={<Harness />} />
      <Route path="/login" element={<LoginProbe />} />
    </Routes>,
    { route: "/reset" },
  );
  await rendered.user.type(screen.getByLabelText("Nueva"), "Nueva123!");
  await rendered.user.type(screen.getByLabelText("Confirmar"), "Nueva123!");
  await rendered.user.click(screen.getByRole("button", { name: "Guardar" }));
  return rendered;
}

describe("useResetPasswordForm", () => {
  it("saves the password and goes to login flagging the change", async () => {
    vi.mocked(resetPassword).mockResolvedValue();

    await submitPassword();

    expect(
      await screen.findByText('/login {"passwordReset":true}'),
    ).toBeInTheDocument();
    expect(resetPassword).toHaveBeenCalledWith("the-token", "Nueva123!");
  });

  it("marks the link as rejected on the invalid token code", async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      buildApiError(400, "AUTH_PASSWORD_RESET_TOKEN_INVALID", "Enlace vencido."),
    );

    await submitPassword();

    await waitFor(() =>
      expect(screen.getByLabelText("rejected")).toHaveTextContent("yes"),
    );
  });

  it("exposes other errors and keeps the link usable", async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      buildApiError(400, "VALIDATION_ERROR", "Contraseña débil."),
    );

    await submitPassword();

    await waitFor(() =>
      expect(screen.getByLabelText("server error")).toHaveTextContent(
        "Contraseña débil.",
      ),
    );
    expect(screen.getByLabelText("rejected")).toHaveTextContent("no");
  });
});

describe("useResetPasswordForm: local session", () => {
  function seedSession() {
    useAuthStore.getState().setSession({
      accessToken: "access",
      refreshToken: "refresh",
      user: { id: "u1", name: "Ana" },
    });
  }

  it("is closed without a reason once the password is saved", async () => {
    seedSession();
    vi.mocked(resetPassword).mockResolvedValue();

    await submitPassword();
    await screen.findByText('/login {"passwordReset":true}');

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("is kept when the password could not be saved", async () => {
    seedSession();
    vi.mocked(resetPassword).mockRejectedValue(
      buildApiError(503, "UNAVAILABLE", "Servicio no disponible."),
    );

    await submitPassword();

    await waitFor(() =>
      expect(screen.getByLabelText("server error")).not.toBeEmptyDOMElement(),
    );
    expect(useAuthStore.getState().accessToken).toBe("access");
  });
});
