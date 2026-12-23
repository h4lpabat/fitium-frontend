import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import { SearchableSelect } from "@/shared/ui/molecules/searchable-select";

const options = [
  { value: "all", label: "Todos los productos" },
  { value: "p1", label: "Agua 600 ml" },
  { value: "p2", label: "Agua con gas" },
  { value: "p3", label: "Proteína" },
];

type HarnessProps = {
  initialValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
};

function Harness({
  initialValue = "all",
  disabled,
  onValueChange,
}: HarnessProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <>
      <label htmlFor="product">Producto</label>
      <SearchableSelect
        id="product"
        aria-label="Filtrar por producto"
        value={value}
        onValueChange={(nextValue) => {
          setValue(nextValue);
          onValueChange?.(nextValue);
        }}
        options={options}
        pinnedValues={["all"]}
        searchLabel="Buscar producto"
        searchPlaceholder="Buscar producto…"
        emptyMessage="Ningún producto coincide"
        disabled={disabled}
      />
      <button type="button">Siguiente control</button>
    </>
  );
}

function getTrigger() {
  return screen.getByRole("combobox", { name: "Filtrar por producto" });
}

function getSearchInput() {
  return screen.getByRole("combobox", { name: "Buscar producto" });
}

function getOptionLabels() {
  return screen.getAllByRole("option").map((option) => option.textContent);
}

async function openSelect(props: HarnessProps = {}) {
  const view = renderWithProviders(<Harness {...props} />);
  await view.user.click(getTrigger());

  return view;
}

describe("SearchableSelect", () => {
  it("shows the selected option on the trigger", () => {
    renderWithProviders(<Harness initialValue="p3" />);

    expect(getTrigger()).toHaveTextContent("Proteína");
    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("opens a named listbox, focuses the search and marks the selection", async () => {
    await openSelect({ initialValue: "p2" });

    const listbox = screen.getByRole("listbox", {
      name: "Filtrar por producto",
    });
    expect(getSearchInput()).toHaveFocus();
    expect(getSearchInput()).toHaveAttribute("aria-controls", listbox.id);
    expect(getTrigger()).toHaveAttribute("aria-expanded", "true");
    expect(getTrigger()).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
      "Agua con gas",
    );
  });

  it("filters options while typing and keeps pinned ones", async () => {
    const { user } = await openSelect();

    await user.type(getSearchInput(), "agu");

    expect(getOptionLabels()).toEqual([
      "Todos los productos",
      "Agua 600 ml",
      "Agua con gas",
    ]);
  });

  it("matches without accents or case", async () => {
    const { user } = await openSelect();

    await user.type(getSearchInput(), "PROTEINA");

    expect(
      screen.getByRole("option", { name: "Proteína" }),
    ).toBeInTheDocument();
  });

  it("shows the empty message when nothing matches", async () => {
    const { user } = await openSelect();

    await user.type(getSearchInput(), "zzz");

    expect(screen.getByRole("status")).toHaveTextContent(
      "Ningún producto coincide",
    );
    expect(getOptionLabels()).toEqual(["Todos los productos"]);
  });

  it("selects with the keyboard", async () => {
    const onValueChange = vi.fn();
    const { user } = await openSelect({ onValueChange });

    await user.type(getSearchInput(), "agu");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(getSearchInput()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Agua 600 ml" }).id,
    );
    await user.keyboard("{Enter}");

    expect(onValueChange).toHaveBeenCalledWith("p1");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await waitFor(() => expect(getTrigger()).toHaveFocus());
  });

  it("moves up through the options and stops at both ends", async () => {
    const onValueChange = vi.fn();
    const { user } = await openSelect({ onValueChange });

    await user.keyboard("{ArrowUp}{ArrowDown}{ArrowUp}{Enter}");

    expect(onValueChange).toHaveBeenCalledWith("p2");
  });

  it("selects with a click", async () => {
    const onValueChange = vi.fn();
    const { user } = await openSelect({ onValueChange });

    await user.click(screen.getByRole("option", { name: "Agua con gas" }));

    expect(onValueChange).toHaveBeenCalledWith("p2");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const { user } = await openSelect();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await waitFor(() => expect(getTrigger()).toHaveFocus());
  });

  it("closes on Tab and moves on to the next control", async () => {
    const { user } = await openSelect();

    await user.tab();

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    const nextControl = screen.getByRole("button", {
      name: "Siguiente control",
    });
    expect(nextControl).toHaveFocus();
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(nextControl).toHaveFocus();
  });

  it("clears the search text when reopened", async () => {
    const { user } = await openSelect();

    await user.type(getSearchInput(), "agu");
    await user.keyboard("{Escape}");
    await user.click(getTrigger());

    expect(getSearchInput()).toHaveValue("");
    expect(getOptionLabels()).toHaveLength(4);
  });

  it("cannot be opened when disabled", async () => {
    await openSelect({ disabled: true });

    expect(getTrigger()).toBeDisabled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
