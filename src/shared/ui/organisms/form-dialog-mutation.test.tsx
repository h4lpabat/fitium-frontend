import { screen } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionExpiredError } from "@/shared/api/http";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { renderWithProviders } from "@/shared/test/render";

import { FormDialog } from "./form-dialog";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  }),
}));

function conflict(message: string) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("conflict", "ERR_BAD_REQUEST", config, undefined, {
    status: 409,
    statusText: "Conflict",
    headers: {},
    config,
    data: { message },
  });
}

function Page({ failWith }: { failWith: Error }) {
  const mutation = useToastMutation({
    mutationFn: () => Promise.reject(failWith),
    errorTitle: "No pudimos crear la categoría",
    errorDisplay: "inline",
  });

  return (
    <FormDialog
      open
      onOpenChange={() => {}}
      title="Nueva categoría"
      description="Crea una categoría."
      formId="cat-form"
      submitLabel="Crear"
      pending={mutation.isPending}
      errorTitle="No pudimos crear la categoría"
      errorMessage={mutation.errorMessage}
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
    >
      <input aria-label="Nombre" />
    </FormDialog>
  );
}

describe("FormDialog + useToastMutation (errorDisplay inline)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("el error aparece una sola vez, dentro del formulario y sin toast", async () => {
    const { user } = renderWithProviders(
      <Page failWith={conflict("Ya existe una categoría con ese nombre.")} />,
    );

    await user.click(screen.getByRole("button", { name: "Crear" }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("Ya existe una categoría con ese nombre.");
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("con sesión expirada no se muestra ningún error", async () => {
    const { user } = renderWithProviders(
      <Page failWith={new SessionExpiredError()} />,
    );

    await user.click(screen.getByRole("button", { name: "Crear" }));

    await screen.findByRole("button", { name: "Crear" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("la prop `error` cruda ya no existe: se ignora aunque se pase", () => {
    renderWithProviders(
      <FormDialog
        open
        onOpenChange={() => {}}
        title="Nueva categoría"
        description="Crea una categoría."
        formId="cat-form"
        submitLabel="Crear"
        pending={false}
        errorTitle="Error"
        onSubmit={(event) => event.preventDefault()}
        {...({ error: new SessionExpiredError() } as object)}
      >
        <input aria-label="Nombre" />
      </FormDialog>,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
