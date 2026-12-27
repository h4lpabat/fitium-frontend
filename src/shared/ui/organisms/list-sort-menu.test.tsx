import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { useListTable } from "@/shared/hooks/use-list-table";
import {
  people,
  personColumns,
  personFeatures,
} from "@/shared/ui/molecules/test-fixtures";

import { ListSortMenu } from "./list-sort-menu";

function Harness({ data = people }: { data?: typeof people }) {
  const { table } = useListTable({
    features: personFeatures,
    columns: personColumns,
    data,
    getRowId: (row) => row.id,
  });

  return (
    <>
      <ListSortMenu table={table} />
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

const sortedNames = people
  .map((person) => person.name)
  .toSorted((first, second) => first.localeCompare(second, "es"));

describe("ListSortMenu", () => {
  it("is disabled when there is nothing to sort", () => {
    render(<Harness data={people.slice(0, 1)} />);

    expect(screen.getByRole("button", { name: "Ordenar" })).toBeDisabled();
  });

  it("sorts in both directions from the first page and marks the current order", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Segunda página" }));

    await user.click(screen.getByRole("button", { name: "Ordenar" }));
    expect(
      screen.getAllByRole("menuitemradio").map((option) => option.textContent),
    ).toEqual(["Nombre, ascendente", "Nombre, descendente"]);
    await user.click(screen.getByRole("menuitemradio", { name: "Nombre, descendente" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(sortedNames.at(-1)!);

    await user.click(screen.getByRole("button", { name: "Ordenar" }));
    expect(screen.getByRole("menuitemradio", { name: "Nombre, descendente" })).toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "Nombre, ascendente" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(sortedNames[0]);
  });
});
