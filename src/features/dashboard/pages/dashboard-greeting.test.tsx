import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { renderWithProviders } from "@/shared/test/render";

import { dashboardApiMock, resolveEveryWidget } from "../test/dashboard-api-mock";
import { Dashboard } from "./dashboard-page";

vi.mock("@/features/dashboard/api/dashboard.api", async () => {
  const { dashboardApiMock: mocks } = await import("../test/dashboard-api-mock");
  return mocks;
});

function signInAs(name: string) {
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "1", name } as never,
  });
}

beforeEach(() => {
  for (const mock of Object.values(dashboardApiMock)) mock.mockReset();
  resolveEveryWidget();
});

afterEach(() => {
  useAuthStore.setState({ user: null });
});

describe("Dashboard greeting", () => {
  it("greets an ALL-CAPS user by the first name in title case", async () => {
    signInAs("  JUAN PABLO PÉREZ ");
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText(/^Hola, Juan\. /)).toBeInTheDocument();
  });

  it("keeps a first name written in mixed case", async () => {
    signInAs("McKenzie López");
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText(/^Hola, McKenzie\. /)).toBeInTheDocument();
  });

  it("greets with the full name when the first word is a particle", async () => {
    signInAs("DE LA HOZ");
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText(/^Hola, De la Hoz\. /)).toBeInTheDocument();
  });

  it("greets by the initials when the name starts with them", async () => {
    signInAs("J.P. MORGAN");
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText(/^Hola, J\.P\. Este es el pulso/)).toBeInTheDocument();
    expect(screen.queryByText(/J\.P\.\./)).not.toBeInTheDocument();
  });

  it("omits the greeting for a blank name", async () => {
    signInAs("   ");
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText(/^Este es el pulso de tu gimnasio/)).toBeInTheDocument();
    expect(screen.queryByText(/Hola,/)).not.toBeInTheDocument();
  });
});
