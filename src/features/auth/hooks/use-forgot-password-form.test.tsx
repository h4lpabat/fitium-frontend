import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestPasswordReset } from "@/features/auth/api/auth.api";
import { buildApiError } from "@/features/auth/test/api-error";
import { renderWithProviders } from "@/shared/test/render";

import { useForgotPasswordForm } from "./use-forgot-password-form";

vi.mock("@/features/auth/api/auth.api", () => ({
  requestPasswordReset: vi.fn(),
}));

function Harness() {
  const { register, isRequestSent, errorMessage, handleFormSubmit } =
    useForgotPasswordForm();

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <label htmlFor="email">Correo</label>
      <input id="email" {...register("email")} />
      <button type="submit">Enviar</button>
      <output aria-label="sent">{isRequestSent ? "yes" : "no"}</output>
      <output aria-label="server error">{errorMessage}</output>
    </form>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

async function submitEmail() {
  const rendered = renderWithProviders(<Harness />);
  await rendered.user.type(screen.getByLabelText("Correo"), "ana@fitium.app");
  await rendered.user.click(screen.getByRole("button", { name: "Enviar" }));
  return rendered;
}

describe("useForgotPasswordForm", () => {
  it("requests the reset link and reports it as sent", async () => {
    vi.mocked(requestPasswordReset).mockResolvedValue({ message: "ok" });

    await submitEmail();

    await waitFor(() =>
      expect(screen.getByLabelText("sent")).toHaveTextContent("yes"),
    );
    expect(requestPasswordReset).toHaveBeenCalledWith("ana@fitium.app");
  });

  it("exposes the server message when the request fails", async () => {
    vi.mocked(requestPasswordReset).mockRejectedValue(
      buildApiError(503, "UNAVAILABLE", "Servicio no disponible."),
    );

    await submitEmail();

    await waitFor(() =>
      expect(screen.getByLabelText("server error")).toHaveTextContent(
        "Servicio no disponible.",
      ),
    );
    expect(screen.getByLabelText("sent")).toHaveTextContent("no");
  });
});
