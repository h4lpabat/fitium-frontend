import { screen } from "@testing-library/react";
import { useParams } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

function ShowId() {
  const { id } = useParams();
  return <p>id: {id}</p>;
}

describe("renderWithProviders", () => {
  it("expone los params de la ruta indicada", () => {
    renderWithProviders(<ShowId />, { route: "/cerrar/abc", path: "/cerrar/:id" });
    expect(screen.getByText("id: abc")).toBeInTheDocument();
  });
});
