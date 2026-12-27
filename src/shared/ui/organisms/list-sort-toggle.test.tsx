import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { useListTable } from "@/shared/hooks/use-list-table";
import {
  people,
  personColumns,
  personFeatures,
} from "@/shared/ui/molecules/test-fixtures";

import { ListSortToggle } from "./list-sort-toggle";

function Harness({ data = people }: { data?: typeof people }) {
  const { table } = useListTable({
    features: personFeatures,
    columns: personColumns,
    data,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "name", desc: false }],
  });

  return (
    <>
      <ListSortToggle table={table} columnId="name" />
      <button type="button" onClick={() => table.setSorting([])}>
        Quitar orden
      </button>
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

describe("ListSortToggle", () => {
  it("reverses the order in one press, from the first page, and says the current one", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Segunda página" }));

    await user.click(screen.getByRole("button", { name: "A–Z, cambiar el orden" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(sortedNames.at(-1)!);

    await user.click(screen.getByRole("button", { name: "Z–A, cambiar el orden" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(sortedNames[0]);
  });

  it("does not claim an order while the list is sorted by something else", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Quitar orden" }));

    await user.click(screen.getByRole("button", { name: "Ordenar" }));

    expect(screen.getByRole("button", { name: "A–Z, cambiar el orden" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(sortedNames[0]);
  });

  it("is disabled when there is nothing to sort", () => {
    render(<Harness data={people.slice(0, 1)} />);

    expect(screen.getByRole("button", { name: /cambiar el orden/ })).toBeDisabled();
  });
});
