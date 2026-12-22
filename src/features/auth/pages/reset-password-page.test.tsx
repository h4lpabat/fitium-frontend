import { screen } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resetPassword } from "@/features/auth/api/auth.api";
import { buildApiError } from "@/features/auth/test/api-error";
import { renderWithProviders } from "@/shared/test/render";

import { ResetPasswordPage } from "./reset-password-page";

vi.mock("@/features/auth/api/auth.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/auth/api/auth.api")>()),
  resetPassword: vi.fn(),
}));

const TOKEN = "a".repeat(43);
const INVALID_LINK = "El enlace no es válido o ya venció";

function renderPage(query = `?token=${TOKEN}`) {
  return renderWithProviders(
    <Routes>
      <Route
        path="/restablecer-contrasena"
        element={
          <>
            <ResetPasswordPage />
            <Link to={`/restablecer-contrasena?token=${"b".repeat(43)}`}>
              other link
            </Link>
          </>
        }
      />
      <Route path="/login" element={<p>login screen</p>} />
    </Routes>,
    { route: `/restablecer-contrasena${query}` },
  );
}

async function fillAndSave(
  user: ReturnType<typeof renderPage>["user"],
  confirmation = "Nueva123!",
) {
  await user.type(screen.getByLabelText("Nueva contraseña"), "Nueva123!");
  await user.type(screen.getByLabelText("Confirmar contraseña"), confirmation);
  await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("ResetPasswordPage", () => {
  it.each(["", "?token=", "?token=cut-off", `?token=%20${"a".repeat(42)}`])(
    "shows the invalid link notice for the query %j",
    (query) => {
      renderPage(query);

      expect(screen.getByText(INVALID_LINK)).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Pedir un enlace nuevo" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByLabelText("Nueva contraseña"),
      ).not.toBeInTheDocument();
    },
  );

  it("shows the title and the form for a well formed token", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Nueva contraseña" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Confirmar contraseña")).toBeInTheDocument();
  });

  it("rejects mismatching passwords without calling the server", async () => {
    const { user } = renderPage();

    await fillAndSave(user, "Otra1234!");

    expect(
      await screen.findByText("Las contraseñas no coinciden"),
    ).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("goes to login after saving", async () => {
    vi.mocked(resetPassword).mockResolvedValue();
    const { user } = renderPage();

    await fillAndSave(user);

    expect(await screen.findByText("login screen")).toBeInTheDocument();
    expect(resetPassword).toHaveBeenCalledWith(TOKEN, "Nueva123!");
  });

  it("shows the invalid link notice when the server rejects the token, until another link is opened", async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      buildApiError(400, "AUTH_PASSWORD_RESET_TOKEN_INVALID", "Vencido."),
    );
    const { user } = renderPage();

    await fillAndSave(user);
    expect(await screen.findByText(INVALID_LINK)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveFocus();

    await user.click(screen.getByRole("link", { name: "other link" }));
    expect(screen.getByLabelText("Nueva contraseña")).toHaveValue("");
  });

  it("keeps the typed passwords after any other error", async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      buildApiError(503, "UNAVAILABLE", "Servicio no disponible."),
    );
    const { user } = renderPage();

    await fillAndSave(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Servicio no disponible.",
    );
    expect(screen.getByLabelText("Nueva contraseña")).toHaveValue("Nueva123!");
  });
});
