import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

/** The router is created when App is imported, so the hash must be set first. */
async function renderAppAt(hash: string) {
  window.location.hash = hash;
  vi.resetModules();

  const { useAuthStore } = await import("@/features/auth/store/auth.store");
  useAuthStore.setState({
    accessToken: "access-token",
    refreshToken: "refresh-token",
    user: { id: "1", name: "Ana Pérez" },
  });
  const { default: App } = await import("./App");

  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <App />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

// The first dynamic import transforms the whole app, which can exceed 5 s.
describe("App routes", { timeout: 30_000 }, () => {
  it.each(["#/rutinas", "#/administracion"])(
    "shows the not found page on the removed route %s",
    async (hash) => {
      await renderAppAt(hash);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Página no encontrada",
        }),
      ).toBeInTheDocument();
    },
  );
});
