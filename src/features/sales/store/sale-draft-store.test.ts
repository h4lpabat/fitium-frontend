import { beforeEach, describe, expect, it } from "vitest";

import {
  WEEKLY_PLAN_ID,
  buildCartLine,
  buildPlanEntry,
  buildProductEntry,
} from "../test/sale-cart-fixtures";
import {
  SALE_DRAFT_STORAGE_KEY,
  normalizePersistedSaleLines,
  resetSaleDraft,
  useSaleDraftStore,
} from "./sale-draft-store";

const water = buildProductEntry({ stock: 3 });
const monthlyPlan = buildPlanEntry();
const weeklyPlan = buildPlanEntry({
  id: `plan:${WEEKLY_PLAN_ID}`,
  sourceId: WEEKLY_PLAN_ID,
  name: "Plan Semanal",
});

function getLines() {
  return useSaleDraftStore.getState().lines;
}

beforeEach(() => {
  resetSaleDraft();
  sessionStorage.clear();
});

describe("sale draft store", () => {
  it("adds a plan once and never a second plan", () => {
    const { addEntry } = useSaleDraftStore.getState();

    addEntry(monthlyPlan);
    addEntry(monthlyPlan);
    addEntry(weeklyPlan);

    expect(getLines()).toEqual([buildCartLine(monthlyPlan)]);
  });

  it("keeps product quantities between 1 and the known stock", () => {
    const { addEntry, increaseQuantity, decreaseQuantity } =
      useSaleDraftStore.getState();

    addEntry(water);
    increaseQuantity(water.id);
    increaseQuantity(water.id);
    increaseQuantity(water.id);
    expect(getLines()[0].quantity).toBe(3);

    decreaseQuantity(water.id);
    decreaseQuantity(water.id);
    decreaseQuantity(water.id);
    expect(getLines()[0].quantity).toBe(1);
  });

  it("never adds a sold out product", () => {
    useSaleDraftStore.getState().addEntry(buildProductEntry({ stock: 0 }));

    expect(getLines()).toEqual([]);
  });

  it("replaces every line at once (cart updated with current prices)", () => {
    const { addEntry, replaceLines } = useSaleDraftStore.getState();
    addEntry(water);

    replaceLines([buildCartLine({ ...water, price: 3_500 }, 2)]);

    expect(getLines()).toEqual([buildCartLine({ ...water, price: 3_500 }, 2)]);
  });

  it("persists the draft in sessionStorage", () => {
    useSaleDraftStore.getState().addEntry(water);

    expect(sessionStorage.getItem(SALE_DRAFT_STORAGE_KEY)).toContain(water.sourceId);
  });
});

describe("normalizePersistedSaleLines", () => {
  it("drops corrupted lines, a second plan and fixes quantities", () => {
    const lines = normalizePersistedSaleLines([
      { entry: water, quantity: 2.7 },
      { entry: water, quantity: 1 },
      { entry: { ...water, id: "product:other", sourceId: "other" }, quantity: 99 },
      { entry: monthlyPlan, quantity: 5 },
      { entry: weeklyPlan, quantity: 1 },
      { entry: { name: "sin id" }, quantity: 1 },
      "basura",
    ]);

    expect(lines).toEqual([
      buildCartLine(water, 2),
      buildCartLine({ ...water, id: "product:other", sourceId: "other" }, 3),
      buildCartLine(monthlyPlan, 1),
    ]);
  });

  it("returns an empty cart for anything that is not a list", () => {
    expect(normalizePersistedSaleLines(undefined)).toEqual([]);
    expect(normalizePersistedSaleLines({ lines: [] })).toEqual([]);
  });

  it("gives each new cart its own id, kept while it is edited", () => {
    const { addEntry, increaseQuantity } = useSaleDraftStore.getState();
    expect(useSaleDraftStore.getState().draftId).toBeNull();

    addEntry(water);
    const firstDraftId = useSaleDraftStore.getState().draftId;
    increaseQuantity(water.id);
    expect(firstDraftId).toEqual(expect.any(String));
    expect(useSaleDraftStore.getState().draftId).toBe(firstDraftId);

    resetSaleDraft();
    useSaleDraftStore.getState().addEntry(water);
    expect(useSaleDraftStore.getState().draftId).not.toBe(firstDraftId);
  });
});
