import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { useProductListDialogs } from "./use-product-list-dialogs";

const product: ProductWithCategoryRow = {
  id: "prod-1",
  name: "Proteína whey",
  price: 45000,
  stock: 3,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

function renderListDialogs(isRefreshing = false) {
  return renderHook(
    ({ refreshing }) => useProductListDialogs({ isRefreshing: refreshing }),
    { initialProps: { refreshing: isRefreshing } },
  );
}

describe("useProductListDialogs", () => {
  it("starts with every dialog closed and nothing selected", () => {
    const { result } = renderListDialogs();

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedProduct).toBeNull();
    expect(result.current.statusItem).toBeNull();
    expect(result.current.movementMode).toBe("entry");
    expect(result.current.getRowTrigger()).toBeNull();
  });

  it("opens the create dialog without selecting a product", () => {
    const { result } = renderListDialogs();

    act(() => result.current.openCreateDialog());

    expect(result.current.openDialog).toBe("create");
    expect(result.current.selectedProduct).toBeNull();
  });

  it.each([
    ["onSelectProduct", "detail"],
    ["onEditProduct", "edit"],
    ["onChangeProductStatus", "status"],
  ] as const)(
    "%s opens the %s dialog for the row and remembers its trigger",
    (action, dialog) => {
      const { result } = renderListDialogs();
      const trigger = document.createElement("button");

      act(() => result.current.tableMeta[action](product, trigger));

      expect(result.current.openDialog).toBe(dialog);
      expect(result.current.selectedProduct).toBe(product);
      expect(result.current.getRowTrigger()).toBe(trigger);
    },
  );

  it.each([
    ["onEntryProduct", "entry"],
    ["onAdjustmentProduct", "adjustment"],
  ] as const)(
    "%s opens the movement dialog in %s mode",
    (action, mode) => {
      const { result } = renderListDialogs();

      act(() =>
        result.current.tableMeta[action](
          product,
          document.createElement("button"),
        ),
      );

      expect(result.current.openDialog).toBe("movement");
      expect(result.current.movementMode).toBe(mode);
    },
  );

  it("describes the selected product for the status dialog", () => {
    const { result } = renderListDialogs();

    act(() =>
      result.current.tableMeta.onChangeProductStatus(
        product,
        document.createElement("button"),
      ),
    );

    expect(result.current.statusItem).toEqual({
      id: "prod-1",
      name: "«Proteína whey»",
      active: true,
    });
  });

  it("closes a dialog but keeps the selected product for its exit animation", () => {
    const { result } = renderListDialogs();
    act(() =>
      result.current.tableMeta.onEditProduct(
        product,
        document.createElement("button"),
      ),
    );

    act(() => result.current.getDialogOpenChangeHandler("edit")(false));

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedProduct).toBe(product);
  });

  it("disables status changes while the list is refreshing", () => {
    const { result, rerender } = renderListDialogs(false);
    expect(result.current.tableMeta.isStatusChangeDisabled).toBe(false);

    rerender({ refreshing: true });

    expect(result.current.tableMeta.isStatusChangeDisabled).toBe(true);
  });

  it("keeps the table meta stable between renders with the same refresh state", () => {
    const { result, rerender } = renderListDialogs(false);
    const firstMeta = result.current.tableMeta;

    rerender({ refreshing: false });

    expect(result.current.tableMeta).toBe(firstMeta);
  });
});
