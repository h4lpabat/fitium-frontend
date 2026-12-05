import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

type RenderWithProvidersOptions = Omit<RenderOptions, "wrapper"> & {
  /** Ruta inicial del MemoryRouter (por defecto "/"). */
  route?: string;
  /** Patrón de ruta para leer params con useParams (ej. "/cerrar/:id"). */
  path?: string;
  queryClient?: QueryClient;
};

/**
 * Renderiza con QueryClient (sin reintentos) y MemoryRouter.
 * Devuelve también `user` (userEvent) y el `queryClient` usado.
 */
export function renderWithProviders(
  ui: ReactElement,
  {
    route = "/",
    path,
    queryClient = createTestQueryClient(),
    ...options
  }: RenderWithProvidersOptions = {},
) {
  const user = userEvent.setup();
  const content = path ? (
    <Routes>
      <Route path={path} element={ui} />
      <Route path="*" element={<div data-testid="other-route" />} />
    </Routes>
  ) : (
    ui
  );

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>{content}</MemoryRouter>
    </QueryClientProvider>,
    options,
  );

  return { ...result, user, queryClient };
}
