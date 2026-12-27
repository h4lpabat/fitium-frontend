import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { useListTable } from "@/shared/hooks/use-list-table";
import {
  people,
  personColumns,
  personFeatures,
} from "@/shared/ui/molecules/test-fixtures";

import { ListSortControl } from "./list-sort-control";

function Harness() {
  const { table } = useListTable({
    features: personFeatures,
    columns: personColumns,
    data: people,
    getRowId: (row) => row.id,
  });

  return (
    <>
      <ListSortControl table={table} />
      <button type="button" onClick={() => table.setPageIndex(1)}>
        Segunda página
      </button>
      <ol>
        {table.getRowModel().rows.map((row) => (
          <li key={row.id}>{row.original.name}</li>
        ))}
      </ol>
    </>
  );
}

const shownNames = () =>
  screen.getAllByRole("listitem").map((listItem) => listItem.textContent);

describe("ListSortControl", () => {
  it("offers only the columns that can be sorted", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("combobox", { name: "Ordenar por" }));

    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["Nombre"]);
  });

  it("sorts by the chosen column and reverses the direction", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const ascendingNames = people
      .map((person) => person.name)
      .toSorted((first, second) => first.localeCompare(second, "es"))
      .slice(0, 10);

    await user.click(screen.getByRole("combobox", { name: "Ordenar por" }));
    await user.click(screen.getByRole("option", { name: "Nombre" }));
    expect(shownNames()).toEqual(ascendingNames);

    await user.click(
      screen.getByRole("button", { name: "Cambiar a orden descendente" }),
    );
    expect(shownNames()[0]).not.toBe(ascendingNames[0]);
    expect(
      screen.getByRole("button", { name: "Cambiar a orden ascendente" }),
    ).toBeEnabled();
  });

  it("goes back to the first page when the order changes", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const sortedNames = people
      .map((person) => person.name)
      .toSorted((first, second) => first.localeCompare(second, "es"));

    await user.click(screen.getByRole("button", { name: "Segunda página" }));
    await user.click(screen.getByRole("combobox", { name: "Ordenar por" }));
    await user.click(screen.getByRole("option", { name: "Nombre" }));
    expect(shownNames()[0]).toBe(sortedNames[0]);

    await user.click(screen.getByRole("button", { name: "Segunda página" }));
    await user.click(
      screen.getByRole("button", { name: "Cambiar a orden descendente" }),
    );
    expect(shownNames()[0]).toBe(sortedNames.at(-1));
  });

  it("cannot reverse the direction until a column is chosen", () => {
    render(<Harness />);

    expect(
      screen.getByRole("button", { name: /Cambiar a orden/ }),
    ).toBeDisabled();
  });
});
